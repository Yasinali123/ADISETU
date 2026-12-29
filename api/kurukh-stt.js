import { isKurukhEnabled } from '../services/kurukh/config.js';
import { KurukhASRProvider } from '../services/kurukh/asrProvider.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (!isKurukhEnabled()) {
    return res.status(404).json({ success: false, error: 'Kurukh feature is disabled (ENABLE_KURUKH=false).' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { audioBase64, mimeType = 'audio/webm' } = body;

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ success: false, error: 'audioBase64 is required.' });
    }

    const audioBuffer = Buffer.from(audioBase64, 'base64');
    const provider = new KurukhASRProvider();
    const result = await provider.transcribe(audioBuffer, mimeType);

    if (!result.success) {
      return res.status(502).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message,
      fallbackMessage: 'क्षमा करें, अभी कुड़ुख़ आवाज समझ में नहीं आई। कृपया फिर से बोलकर देखें।',
    });
  }
}

