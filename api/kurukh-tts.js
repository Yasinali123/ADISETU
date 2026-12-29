import { isKurukhEnabled } from '../services/kurukh/config.js';
import { KurukhTTSProvider } from '../services/kurukh/ttsProvider.js';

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
    const { text, input } = body;
    const rawText = text || input || '';

    if (!rawText || !String(rawText).trim()) {
      return res.status(400).json({ success: false, error: 'Text is required for Kurukh TTS.' });
    }

    const provider = new KurukhTTSProvider();
    const { audioBuffer, contentType, normalizedText, provider: usedProvider, cached } =
      await provider.synthesize(rawText);

    res.setHeader('Content-Type', contentType || 'audio/wav');
    res.setHeader('X-Kurukh-TTS-Provider', usedProvider);
    res.setHeader('X-Kurukh-TTS-Cached', cached ? '1' : '0');
    res.setHeader('X-Kurukh-Normalized-Len', String(normalizedText.length));
    return res.status(200).send(audioBuffer);
  } catch (err) {
    return res.status(502).json({
      success: false,
      error: err.message || 'Kurukh TTS synthesis failed.',
    });
  }
}

