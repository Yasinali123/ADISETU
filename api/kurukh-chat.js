import { isKurukhEnabled } from '../services/kurukh/config.js';
import { answerKurukhQuery } from '../services/kurukh/translateBridge.js';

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
    const { question, history = [] } = body;

    if (!question || !String(question).trim()) {
      return res.status(400).json({ success: false, error: 'Question is required.' });
    }

    const result = await answerKurukhQuery(question, history);
    return res.status(200).json({
      success: true,
      language: 'kru',
      ...result,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Kurukh advisory error.',
    });
  }
}

