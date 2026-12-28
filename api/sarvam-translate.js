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
    const { input, sourceLanguageCode, targetLanguageCode, speakerGender, mode, apiKey } = body;

    if (!input || !String(input).trim()) {
      return res.status(400).json({ success: false, error: 'Input text is required' });
    }

    const key = apiKey || process.env.SARVAM_API_KEY || '';
    if (!key) {
      return res.status(500).json({ success: false, error: 'SARVAM_API_KEY is not configured on server.' });
    }

    const sarvamRes = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: String(input).trim(),
        source_language_code: sourceLanguageCode || 'en-IN',
        target_language_code: targetLanguageCode || 'hi-IN',
        speaker_gender: speakerGender || 'Female',
        mode: mode || 'formal',
        model: 'mayura:v1',
      }),
    });

    const data = await sarvamRes.json().catch(() => ({}));
    if (sarvamRes.ok && data.translated_text) {
      return res.status(200).json({
        success: true,
        translatedText: data.translated_text,
        sourceLanguageCode: data.source_language_code,
        targetLanguageCode: targetLanguageCode || 'hi-IN',
      });
    }

    return res.status(sarvamRes.status || 502).json({
      success: false,
      error: data.error?.message || data.message || 'Sarvam translation error',
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
