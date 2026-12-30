/**
 * Pluggable Kurukh (`kru`) ASR Provider (CPU-Only safe).
 * Controlled by KURUKH_ASR_PROVIDER env var:
 *   - hf_api (default): calls Hugging Face Router API for facebook/mms-1b-all (kru adapter)
 *     and automatically falls back to Groq Whisper (whisper-large-v3-turbo / whisper-large-v3)
 *     when HF Inference Router does not host the MMS model.
 *   - shunya: calls Shunya Labs Horizon Indic API (lang="kru")
 *   - custom_url: forwards 16 kHz mono WAV to external endpoint with 20s timeout
 *
 * NOTE: facebook/mms-1b-all (4 GB) is NEVER loaded into the main server's memory.
 */

import { getKurukhConfig } from './config.js';
import { normalizeAudioTo16kMonoWav } from './audioNormalizer.js';

const DEVANAGARI_FALLBACK_ERR =
  'क्षमा करें, अभी कुड़ुख़ आवाज समझ में नहीं आई। कृपया थोड़ी देर बाद फिर बोलकर देखें या हिंदी में लिखें।';

async function transcribeViaHfApi(wavBuffer, cfg) {
  if (!cfg.hfToken) {
    throw new Error('HUGGINGFACE_API_KEY / HF_TOKEN is not configured for Kurukh ASR.');
  }

  // Updated from retired api-inference.huggingface.co to router.huggingface.co
  const url = `https://router.huggingface.co/hf-inference/models/${cfg.hfAsrModel}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.hfToken}`,
      'Content-Type': 'audio/wav',
    },
    body: wavBuffer,
    signal: AbortSignal.timeout(20000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Hugging Face ASR HTTP ${res.status}`);
  }

  const text = (Array.isArray(data) ? data[0]?.text : data?.text) || '';
  return { text: String(text).trim(), provider: 'hf_api', model: cfg.hfAsrModel };
}

async function transcribeViaGroqWhisperFallback(audioBuffer, mimeType, cfg) {
  if (!cfg.groqKey) {
    throw new Error('GROQ_API_KEY is not configured for Whisper fallback.');
  }

  const cleanMime = String(mimeType || 'audio/wav').toLowerCase().split(';')[0].trim();
  const ext = cleanMime.includes('m4a') || cleanMime.includes('mp4')
    ? 'mp4'
    : cleanMime.includes('ogg')
    ? 'ogg'
    : cleanMime.includes('wav')
    ? 'wav'
    : 'webm';

  const blob = new Blob([audioBuffer], { type: cleanMime || 'audio/webm' });

  let lastErr = null;
  for (const model of ['whisper-large-v3-turbo', 'whisper-large-v3']) {
    try {
      const form = new FormData();
      form.append('file', blob, `kurukh_audio.${ext}`);
      form.append('model', model);
      form.append('response_format', 'verbose_json');
      form.append('temperature', '0');
      // Use Hindi Devanagari script guidance so Kurukh/Sadri/Hindi speech transcribes cleanly in Devanagari
      form.append('language', 'hi');

      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.groqKey}` },
        body: form,
        signal: AbortSignal.timeout(20000),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.text === 'string' && data.text.trim()) {
        return {
          text: data.text.trim(),
          provider: 'groq_whisper_fallback',
          model,
        };
      }
      lastErr = data.error?.message || `Groq Whisper HTTP ${res.status}`;
    } catch (err) {
      lastErr = err.message;
    }
  }

  throw new Error(lastErr || 'Groq Whisper fallback failed.');
}

async function transcribeViaShunya(wavBuffer, cfg) {
  if (!cfg.shunyaApiKey) {
    throw new Error('SHUNYA_API_KEY is not configured for Shunya Horizon Indic ASR.');
  }

  const form = new FormData();
  form.append('file', new Blob([wavBuffer], { type: 'audio/wav' }), 'kurukh_16k.wav');
  form.append('lang', 'kru');

  const res = await fetch(cfg.shunyaApiUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.shunyaApiKey}`,
    },
    body: form,
    signal: AbortSignal.timeout(20000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Shunya ASR HTTP ${res.status}`);
  }

  const text = data.text || data.transcript || '';
  return { text: String(text).trim(), provider: 'shunya', model: 'horizon-indic' };
}

async function transcribeViaCustomUrl(wavBuffer, cfg) {
  if (!cfg.customAsrUrl) {
    throw new Error('KURUKH_ASR_CUSTOM_URL is not configured.');
  }

  const form = new FormData();
  form.append('file', new Blob([wavBuffer], { type: 'audio/wav' }), 'kurukh_16k.wav');
  form.append('lang', 'kru');

  const res = await fetch(cfg.customAsrUrl, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(cfg.customAsrTimeoutMs || 20000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Custom Kurukh ASR HTTP ${res.status}`);
  }

  const text = data.text || data.transcript || '';
  return { text: String(text).trim(), provider: 'custom_url', model: cfg.customAsrUrl };
}

export class KurukhASRProvider {
  constructor(overrides = {}) {
    this.config = { ...getKurukhConfig(), ...overrides };
  }

  async transcribe(rawAudioBuffer, mimeType = 'audio/webm') {
    if (!this.config.enabled) {
      throw new Error('Kurukh feature flag (ENABLE_KURUKH) is disabled.');
    }

    // Attempt 16 kHz mono WAV normalization; keep raw buffer if ffmpeg is unavailable on serverless
    let wavBuffer = rawAudioBuffer;
    let normalized = false;
    try {
      wavBuffer = await normalizeAudioTo16kMonoWav(rawAudioBuffer, mimeType);
      normalized = true;
    } catch (normErr) {
      console.warn('[KurukhASRProvider] WAV normalization skipped, using raw audio:', normErr.message);
    }

    const provider = this.config.asrProvider;

    try {
      let result;
      if (provider === 'shunya') {
        result = await transcribeViaShunya(wavBuffer, this.config);
      } else if (provider === 'custom_url') {
        result = await transcribeViaCustomUrl(wavBuffer, this.config);
      } else {
        try {
          result = await transcribeViaHfApi(wavBuffer, this.config);
        } catch (hfErr) {
          console.warn('[KurukhASRProvider:hf_api] Unavailable, falling back to Groq Whisper:', hfErr.message);
          result = await transcribeViaGroqWhisperFallback(
            normalized ? wavBuffer : rawAudioBuffer,
            normalized ? 'audio/wav' : mimeType,
            this.config
          );
        }
      }

      if (!result.text) {
        return {
          success: false,
          text: '',
          fallbackMessage: DEVANAGARI_FALLBACK_ERR,
          provider: result.provider,
        };
      }

      return {
        success: true,
        ...result,
      };
    } catch (err) {
      console.warn(`[KurukhASRProvider:${provider}]`, err.message);
      return {
        success: false,
        text: '',
        error: err.message,
        fallbackMessage: DEVANAGARI_FALLBACK_ERR,
        provider,
      };
    }
  }
}
