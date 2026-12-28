import { detectLanguageFromText, buildSameLanguageSystemPrompt } from '../src/utils/languageDetect.js';

export default async function handler(req, res) {
  // CORS headers for safe browser access
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { question, language, detectedLanguage, apiKey, apiKey2, model, history } = body;

    if (!question || !String(question).trim()) {
      return res.status(400).json({ success: false, error: 'Question is required' });
    }

    const envKey1 =
      process.env.GROQ_API_KEY_1 ||
      (process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.split(',')[0].trim() : '');
    const envKey2 =
      process.env.GROQ_API_KEY_2 ||
      (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.includes(',')
        ? process.env.GROQ_API_KEY.split(',')[1].trim()
        : '');

    const groqKeys = [apiKey, apiKey2, envKey1, envKey2].filter((k) => k && String(k).trim());
    if (groqKeys.length === 0) {
      return res.status(500).json({
        success: false,
        error: 'GROQ_API_KEY is not configured in Vercel Environment Variables.',
      });
    }

    const groqModel = model || process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';

    const resolvedLang =
      detectedLanguage && detectedLanguage.code
        ? detectedLanguage
        : detectLanguageFromText(question, language || 'en');

    const systemPrompt = buildSameLanguageSystemPrompt(resolvedLang);

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((item) => ({
            role: item.role === 'user' ? 'user' : 'assistant',
            content: String(item.content || ''),
          }))
          .filter((m) => m.content.trim())
      : [];

    const messages = [
      { role: 'system', content: systemPrompt },
      ...formattedHistory,
      { role: 'user', content: String(question).trim() },
    ];

    let lastError = null;
    for (let i = 0; i < groqKeys.length; i++) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKeys[i]}`,
          },
          body: JSON.stringify({
            model: groqModel,
            messages,
            temperature: 0.7,
            max_tokens: 350,
          }),
        });

        const data = await groqRes.json().catch(() => ({}));
        if (groqRes.ok && data.choices?.[0]?.message?.content) {
          return res.status(200).json({
            success: true,
            answer: data.choices[0].message.content.trim(),
            source: 'vercel-groq',
            language: resolvedLang.code,
          });
        }

        lastError = data.error?.message || `Groq HTTP ${groqRes.status}`;
        if (groqRes.status === 429 || groqRes.status === 401) {
          continue;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    return res.status(500).json({
      success: false,
      error: lastError || 'Unable to generate farming advice right now.',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Server error while answering question.',
    });
  }
}
