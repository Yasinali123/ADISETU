/**
 * Kurukh (`kru`) TTS Provider with mandatory Devanagari text normalization.
 * Supports:
 *   - hf_api (default): calls Hugging Face Inference API for facebook/mms-tts-kru
 *   - local_cpu: runs lazy-loaded Python CPU helper (services/kurukh/mms_tts_cpu.py)
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { getKurukhConfig } from './config.js';
import { normalize_kurukh_for_tts } from './ttsNormalizer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lightweight in-memory LRU-like cache for repeated short TTS prompts
const ttsCache = new Map();
const MAX_CACHE_ITEMS = 25;

async function synthesizeViaHfApi(normalizedText, cfg) {
  if (!cfg.hfToken) {
    throw new Error('HUGGINGFACE_API_KEY / HF_TOKEN is not configured for Kurukh TTS.');
  }

  // Updated from retired api-inference.huggingface.co to router.huggingface.co
  const url = `https://router.huggingface.co/hf-inference/models/${cfg.hfTtsModel}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.hfToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ inputs: normalizedText }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HF TTS HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const contentType = res.headers.get('content-type') || 'audio/flac';
  const audioBuffer = Buffer.from(await res.arrayBuffer());
  return { audioBuffer, contentType, provider: 'hf_api' };
}

async function synthesizeViaLocalCpu(normalizedText, cfg) {
  const scriptPath = path.join(__dirname, 'mms_tts_cpu.py');

  return new Promise((resolve, reject) => {
    const proc = spawn(cfg.pythonBin || 'python', [scriptPath, normalizedText], {
      windowsHide: true,
    });

    const stdoutChunks = [];
    const stderrChunks = [];

    proc.stdout.on('data', (chunk) => stdoutChunks.push(chunk));
    proc.stderr.on('data', (chunk) => stderrChunks.push(chunk));
    proc.on('error', (err) => reject(new Error(`local_cpu python failed: ${err.message}`)));
    proc.on('close', (code) => {
      if (code === 0 && stdoutChunks.length > 0) {
        const audioBuffer = Buffer.concat(stdoutChunks);
        resolve({ audioBuffer, contentType: 'audio/wav', provider: 'local_cpu' });
      } else {
        const errMsg = Buffer.concat(stderrChunks).toString('utf8').trim();
        reject(new Error(`local_cpu TTS exit ${code}: ${errMsg || 'unknown error'}`));
      }
    });
  });
}

export class KurukhTTSProvider {
  constructor(overrides = {}) {
    this.config = { ...getKurukhConfig(), ...overrides };
  }

  async synthesize(rawText) {
    if (!this.config.enabled) {
      throw new Error('Kurukh feature flag (ENABLE_KURUKH) is disabled.');
    }

    const normalizedText = normalize_kurukh_for_tts(rawText);
    if (!normalizedText) {
      throw new Error('Text contained no speakable Devanagari characters after normalization.');
    }

    const cacheKey = `${this.config.ttsProvider}:${normalizedText}`;
    if (ttsCache.has(cacheKey)) {
      return { ...ttsCache.get(cacheKey), normalizedText, cached: true };
    }

    let result;
    if (this.config.ttsProvider === 'local_cpu') {
      try {
        result = await synthesizeViaLocalCpu(normalizedText, this.config);
      } catch (err) {
        console.warn('[KurukhTTS:local_cpu] Falling back to hf_api:', err.message);
        result = await synthesizeViaHfApi(normalizedText, this.config);
      }
    } else {
      result = await synthesizeViaHfApi(normalizedText, this.config);
    }

    if (ttsCache.size >= MAX_CACHE_ITEMS) {
      const firstKey = ttsCache.keys().next().value;
      ttsCache.delete(firstKey);
    }
    ttsCache.set(cacheKey, result);

    return { ...result, normalizedText, cached: false };
  }
}

