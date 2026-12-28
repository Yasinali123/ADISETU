/**
 * Real Server-Side Speech-to-Text Endpoint (/api/stt)
 * Powered by Groq Whisper (whisper-large-v3-turbo / whisper-large-v3)
 * Works reliably on Android, iOS, Desktop Chrome, Firefox, and Safari
 * via real MediaRecorder audio capture.
 */

const MIME_TO_EXT = {
  'audio/webm': 'webm',
  'audio/webm;codecs=opus': 'webm',
  'audio/ogg': 'ogg',
  'audio/ogg;codecs=opus': 'ogg',
  'audio/mp4': 'mp4',
  'audio/m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { audioBase64, mimeType = 'audio/webm', language = 'auto', apiKey } = body;

    if (!audioBase64 || typeof audioBase64 !== 'string' || audioBase64.length < 100) {
      return res.status(400).json({
        success: false,
        error: 'No audio was captured. Please hold/tap the mic and speak clearly.',
      });
    }

    const groqKey =
      (apiKey && apiKey.startsWith('gsk_'))
        ? apiKey
        : (process.env.GROQ_API_KEY_1 ||
            (process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.split(',')[0].trim() : ''));

    if (!groqKey) {
      return res.status(500).json({
        success: false,
        error: 'GROQ_API_KEY is not configured on the server.',
      });
    }

    const cleanMime = String(mimeType).toLowerCase().split(';')[0].trim();
    const ext = MIME_TO_EXT[String(mimeType).toLowerCase()] || MIME_TO_EXT[cleanMime] || 'webm';
    const audioBuffer = Buffer.from(audioBase64, 'base64');

    if (audioBuffer.length < 500) {
      return res.status(400).json({
        success: false,
        error: 'Recording was too short. Please speak for at least 1 second.',
      });
    }

    if (audioBuffer.length > 6 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        error: 'Audio recording is too large. Please keep questions under 30 seconds.',
      });
    }

    const blob = new Blob([audioBuffer], { type: cleanMime || 'audio/webm' });

    const models = ['whisper-large-v3-turbo', 'whisper-large-v3'];
    let lastError = null;

    for (const model of models) {
      try {
        const form = new FormData();
        form.append('file', blob, `recording.${ext}`);
        form.append('model', model);
        form.append('response_format', 'verbose_json');
        form.append('temperature', '0');

        // Pass language hint for Hindi/English; leave auto for Santhali/unknown
        if (language === 'hi') {
          form.append('language', 'hi');
        } else if (language === 'en') {
          form.append('language', 'en');
        }

        const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${groqKey}` },
          body: form,
          signal: AbortSignal.timeout(20000),
        });

        const data = await groqRes.json().catch(() => ({}));
        if (groqRes.ok && typeof data.text === 'string') {
          const text = data.text.trim();
          if (!text) {
            return res.status(200).json({
              success: false,
              error: 'No speech was detected in the recording. Please speak closer to the mic.',
            });
          }
          return res.status(200).json({
            success: true,
            text,
            detectedLanguage: data.language || language,
            model,
          });
        }

        lastError = data.error?.message || `Whisper HTTP ${groqRes.status}`;
        console.warn(`[stt] ${model} failed:`, lastError);
      } catch (err) {
        lastError = err.message;
        console.warn(`[stt] ${model} exception:`, err.message);
      }
    }

    return res.status(502).json({
      success: false,
      error: lastError || 'Speech recognition failed. Please try again.',
    });
  } catch (err) {
    console.error('[stt] Handler error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Server error during speech transcription.',
    });
  }
}
