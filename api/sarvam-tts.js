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
    const { input, targetLanguageCode, speaker, pace, apiKey } = body;

    if (!input || !String(input).trim()) {
      return res.status(400).json({ success: false, error: 'Input text is required for TTS' });
    }

    const key = apiKey || process.env.SARVAM_API_KEY || '';
    if (!key) {
      return res.status(500).json({ success: false, error: 'SARVAM_API_KEY is not configured on server.' });
    }

    const langCode = targetLanguageCode || 'hi-IN';
    const chosenSpeaker = speaker || (langCode === 'hi-IN' ? 'ritu' : 'simran');

    const sarvamRes = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: [String(input).trim().slice(0, 500)],
        target_language_code: langCode,
        speaker: chosenSpeaker,
        pitch: 0,
        pace: pace || 1.0,
        loudness: 1.5,
        speech_sample_rate: 16000,
        enable_preprocessing: true,
        model: 'bulbul:v3',
      }),
    });

    const data = await sarvamRes.json().catch(() => ({}));
    if (sarvamRes.ok && data.audios && data.audios[0]) {
      return res.status(200).json({
        success: true,
        audioBase64: data.audios[0],
        speaker: chosenSpeaker,
      });
    }

    return res.status(sarvamRes.status || 502).json({
      success: false,
      error: data.error?.message || data.message || 'Sarvam TTS error',
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
