/**
 * Pluggable Kurukh (`kru`) ASR Provider (CPU-Only safe).
 * Controlled by KURUKH_ASR_PROVIDER env var:
 *   - hf_api (default): calls Hugging Face Inference API for facebook/mms-1b-all (kru adapter)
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

  const url = `https://api-inference.huggingface.co/models/${cfg.hfAsrModel}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.hfToken}`,
      'Content-Type': 'audio/wav',
    },
    body: wavBuffer,
    signal: AbortSignal.timeout(25000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Hugging Face ASR HTTP ${res.status}`);
  }

  const text = (Array.isArray(data) ? data[0]?.text : data?.text) || '';
  return { text: String(text).trim(), provider: 'hf_api', model: cfg.hfAsrModel };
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

    const wavBuffer = await normalizeAudioTo16kMonoWav(rawAudioBuffer, mimeType);
    const provider = this.config.asrProvider;

    try {
      let result;
      if (provider === 'shunya') {
        result = await transcribeViaShunya(wavBuffer, this.config);
      } else if (provider === 'custom_url') {
        result = await transcribeViaCustomUrl(wavBuffer, this.config);
      } else {
        result = await transcribeViaHfApi(wavBuffer, this.config);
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

