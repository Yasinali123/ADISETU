/**
 * Kurukh (`kru`) Voice-First feature configuration.
 * All Kurukh routes and UI options are strictly gated behind ENABLE_KURUKH=true (default false).
 */

export function isKurukhEnabled() {
  return String(process.env.ENABLE_KURUKH || '').toLowerCase() === 'true';
}

export function getKurukhConfig() {
  return {
    enabled: isKurukhEnabled(),
    asrProvider: (process.env.KURUKH_ASR_PROVIDER || 'hf_api').toLowerCase(), // 'hf_api' | 'shunya' | 'custom_url'
    translateProvider: (process.env.KURUKH_TRANSLATE_PROVIDER || 'llm').toLowerCase(), // 'llm' | 'hf_api'
    ttsProvider: (process.env.KURUKH_TTS_PROVIDER || 'hf_api').toLowerCase(), // 'hf_api' | 'local_cpu'
    hfToken: process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN || '',
    hfAsrModel: process.env.KURUKH_HF_ASR_MODEL || 'facebook/mms-1b-all',
    hfTranslateModel: process.env.KURUKH_HF_TRANSLATE_MODEL || 'ankitklakra/hindi-to-kurukh',
    hfTtsModel: process.env.KURUKH_HF_TTS_MODEL || 'facebook/mms-tts-kru',
    shunyaApiUrl: process.env.SHUNYA_API_URL || 'https://api.shunyalabs.ai/v1/asr',
    shunyaApiKey: process.env.SHUNYA_API_KEY || '',
    customAsrUrl: process.env.KURUKH_ASR_CUSTOM_URL || '',
    customAsrTimeoutMs: Number(process.env.KURUKH_ASR_TIMEOUT_MS || 20000),
    groqKey:
      process.env.GROQ_API_KEY_1 ||
      (process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.split(',')[0].trim() : ''),
    groqModel: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
    pythonBin: process.env.PYTHON_BIN || 'python',
  };
}

