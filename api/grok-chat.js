import { detectLanguageFromText, buildSameLanguageSystemPrompt } from '../src/utils/languageDetect.js';

async function tryGeminiFallback(systemPrompt, history, question, geminiKey) {
  if (!geminiKey) return null;

  const historyText = history
    .map((m) => `${m.role === 'user' ? 'Farmer' : 'Advisor'}: ${m.content}`)
    .join('\n');

  const prompt = [
    systemPrompt,
    historyText ? `Previous conversation:\n${historyText}` : '',
    `Farmer question: ${question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  for (const modelName of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest']) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 350 },
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await r.json().catch(() => ({}));
      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (r.ok && answer) {
        return { answer, source: `gemini-fallback:${modelName}` };
      }
    } catch {
      // Try next Gemini model
    }
  }
  return null;
}

export default async function handler(req, res) {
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

    const groqKeys = [...new Set([apiKey, apiKey2, envKey1, envKey2].filter((k) => k && String(k).trim()))];
    const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

    if (groqKeys.length === 0 && !geminiKey) {
      return res.status(500).json({
        success: false,
        error: 'No AI API key (GROQ_API_KEY or GEMINI_API_KEY) is configured on the server.',
      });
    }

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

    // Automatic multi-model failover across Groq models so hitting one model's RPD never breaks the app
    const preferredModel = model || process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
    const groqModels = [...new Set([preferredModel, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'])];

    let lastError = null;
    for (const currentKey of groqKeys) {
      for (const groqModel of groqModels) {
        try {
          const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${currentKey}`,
            },
            body: JSON.stringify({
              model: groqModel,
              messages,
              temperature: 0.6,
              max_tokens: 400,
            }),
            signal: AbortSignal.timeout(15000),
          });

          const data = await groqRes.json().catch(() => ({}));
          const content = data.choices?.[0]?.message?.content?.trim();
          if (groqRes.ok && content) {
            return res.status(200).json({
              success: true,
              answer: content,
              source: `vercel-groq:${groqModel}`,
              language: resolvedLang.code,
            });
          }

          lastError = data.error?.message || `Groq HTTP ${groqRes.status} (${groqModel})`;
          console.warn(`[grok-chat] ${groqModel} failed:`, lastError);
          if (groqRes.status === 401) break; // Invalid key, move to next key
        } catch (err) {
          lastError = err.message;
        }
      }
    }

    // Final failover: Gemini when all Groq models are rate-limited or unavailable
    const geminiResult = await tryGeminiFallback(systemPrompt, formattedHistory, String(question).trim(), geminiKey);
    if (geminiResult) {
      return res.status(200).json({
        success: true,
        answer: geminiResult.answer,
        source: geminiResult.source,
        language: resolvedLang.code,
      });
    }

    return res.status(502).json({
      success: false,
      error: lastError || 'Unable to generate farming advice right now. Please try again in a few minutes.',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Server error while answering question.',
    });
  }
}
