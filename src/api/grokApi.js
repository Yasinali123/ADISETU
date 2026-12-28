import { detectLanguageFromText, buildSameLanguageSystemPrompt } from '../utils/languageDetect.js';

export { detectLanguageFromText };

/**
 * Groq AI Agricultural REST API Client & Live Reasoning Engine
 * Powered by Groq qwen/qwen3.8-27b Model with Dual Key Failover
 * Automatically detects the user's question language (Santhali, Hindi, Hinglish,
 * regional Indian languages, or English) and responds ONLY in that language.
 */

const DEFAULT_GROQ_KEY_1 = (typeof import.meta !== 'undefined' && (import.meta.env?.VITE_GROQ_API_KEY_1 || import.meta.env?.VITE_GROQ_API_KEY)) || '';
const DEFAULT_GROQ_KEY_2 = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GROQ_API_KEY_2) || '';
const DEFAULT_MODEL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GROQ_MODEL) || 'qwen/qwen3.8-27b';

export const askGrokAI = async (question, language = 'hi', customApiKey = '', history = []) => {
  const storedGroqKey = typeof localStorage !== 'undefined' ? localStorage.getItem('groq_api_key') : null;
  const storedGroqKey2 = typeof localStorage !== 'undefined' ? localStorage.getItem('groq_api_key_2') : null;
  const storedModel = typeof localStorage !== 'undefined' ? localStorage.getItem('groq_model') : null;

  let apiKey = customApiKey || storedGroqKey || DEFAULT_GROQ_KEY_1;
  let apiKey2 = storedGroqKey2 || DEFAULT_GROQ_KEY_2;
  const model = storedModel || DEFAULT_MODEL;

  const detectedLang = detectLanguageFromText(question, language);
  const effectiveLang = detectedLang.code;

  // 1. Try Backend Groq API Proxy Endpoint (/api/grok-chat) in browser environment
  if (typeof window !== 'undefined') {
    try {
      const response = await fetch('/api/grok-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question,
          language: effectiveLang,
          detectedLanguage: detectedLang,
          apiKey,
          apiKey2,
          model,
          history
        })
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (response.ok && data.answer) {
          return data.answer;
        }
        if (data && data.error && response.status !== 404) {
          console.warn('[Groq AI] Backend returned error, falling back to direct API:', data.error);
        }
      }
    } catch (err) {
      console.warn('[Groq AI] Backend API call failed, attempting direct Groq API:', err);
    }
  }

  // 2. Direct Groq Cloud API Call (only if user manually entered a key in Settings)
  const clientKeys = [apiKey, apiKey2, DEFAULT_GROQ_KEY_1].filter(k => k && k.startsWith('gsk_'));
  if (clientKeys.length === 0) {
    return detectedLang.code === 'hi'
      ? 'अभी उत्तर नहीं मिल पाया। कृपया Vercel में GROQ_API_KEY सेट करें या थोड़ी देर बाद पुनः प्रयास करें।'
      : detectedLang.code === 'sat'
      ? 'ᱱᱤᱛᱚᱜ ᱞᱟᱹᱱᱟᱹᱭ ᱵᱟᱝ ᱧᱟᱢ ᱞᱮᱱᱟ᱾ ᱫᱟᱭᱟ ᱠᱟᱛᱮ ᱛᱟᱭᱚᱢ ᱛᱮ ᱟᱨᱦᱚᱸ ᱠᱩᱞᱤ ᱢᱮ᱾'
      : 'Unable to reach the farm advisor right now. Please ensure GROQ_API_KEY is set on the server or try again shortly.';
  }

  const systemPrompt = buildSameLanguageSystemPrompt(detectedLang);

  // Format multi-turn conversation messages
  const formattedHistory = Array.isArray(history)
    ? history.slice(-6).map(item => ({
        role: item.role === 'user' ? 'user' : 'assistant',
        content: String(item.content || '')
      })).filter(m => m.content.trim())
    : [];

  const messages = [
    { role: 'system', content: systemPrompt },
    ...formattedHistory,
    { role: 'user', content: question }
  ];

  for (let key of clientKeys) {
    try {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          temperature: 0.7,
          max_tokens: 350
        })
      });

      const data = await groqRes.json();
      if (groqRes.ok && data.choices?.[0]?.message?.content) {
        return data.choices[0].message.content.trim();
      }
      if (groqRes.status === 429 || groqRes.status === 401) {
        continue;
      }
      if (data.error && data.error.message) {
        return `[AI Error]: ${data.error.message}`;
      }
    } catch (err) {
      console.error('[Groq AI Direct Error]:', err);
    }
  }

  return 'Could not process query with AI model. Please try again.';
};
