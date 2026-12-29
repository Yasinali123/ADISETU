/**
 * Kurukh (`kru`) Agricultural Glossary + Translation Bridge.
 * Uses agri_glossary.json to ground the existing Groq agricultural LLM
 * and replies in simple Kurukh (Devanagari script only).
 * Controlled by KURUKH_TRANSLATE_PROVIDER: 'llm' (default) | 'hf_api'.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getKurukhConfig } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedGlossary = null;

export function loadAgriGlossary() {
  if (cachedGlossary) return cachedGlossary;
  const glossaryPath = path.join(__dirname, 'agri_glossary.json');
  const raw = fs.readFileSync(glossaryPath, 'utf8');
  cachedGlossary = JSON.parse(raw);
  return cachedGlossary;
}

export function buildGlossaryPromptSnippet(limit = 30) {
  const glossary = loadAgriGlossary();
  const terms = (glossary.terms || []).slice(0, limit);
  return terms.map((t) => `${t.en}=${t.hi}=${t.kru}`).join(', ');
}

async function callGroqChat(messages, cfg, maxTokens = 350) {
  if (!cfg.groqKey) {
    throw new Error('GROQ_API_KEY is not configured for Kurukh agricultural advisor.');
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.groqKey}`,
    },
    body: JSON.stringify({
      model: cfg.groqModel,
      messages,
      temperature: 0.5,
      max_tokens: maxTokens,
    }),
    signal: AbortSignal.timeout(20000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.choices?.[0]?.message?.content) {
    throw new Error(data.error?.message || `Groq HTTP ${res.status}`);
  }
  return data.choices[0].message.content.trim();
}

async function translateHindiToKurukhViaHf(hindiText, cfg) {
  if (!cfg.hfToken) {
    throw new Error('HUGGINGFACE_API_KEY / HF_TOKEN is required for hf_api Kurukh translation.');
  }

  const url = `https://api-inference.huggingface.co/models/${cfg.hfTranslateModel}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.hfToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ inputs: hindiText }),
    signal: AbortSignal.timeout(20000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HF Translate HTTP ${res.status}`);
  }

  const translated = Array.isArray(data)
    ? data[0]?.translation_text || data[0]?.generated_text
    : data?.translation_text || data?.generated_text;

  return String(translated || hindiText).trim();
}

export async function answerKurukhQuery(question, history = [], overrides = {}) {
  const cfg = { ...getKurukhConfig(), ...overrides };
  if (!cfg.enabled) {
    throw new Error('Kurukh feature flag (ENABLE_KURUKH) is disabled.');
  }

  const glossarySnippet = buildGlossaryPromptSnippet(40);
  const formattedHistory = Array.isArray(history)
    ? history
      .slice(-6)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: String(m.content || ''),
      }))
      .filter((m) => m.content.trim())
    : [];

  // Step 1: Generate accurate Hindi agricultural advice using the glossary context
  const hindiSystemPrompt =
    'आप आदिसेतु हैं, झारखंड के किसानों के कृषि सलाहकार। नीचे दिए गए कुड़ुख़-हिंदी-अंग्रेजी कृषि शब्दकोश को ध्यान में रखकर किसान के सवाल का सटीक और व्यावहारिक उत्तर केवल 2-3 सरल हिंदी वाक्यों में दें। ' +
    'संख्याएं सामान्य अंकों (0-9) में लिखें। ' +
    `शब्दकोश: ${glossarySnippet}`;

  const hindiAnswer = await callGroqChat(
    [
      { role: 'system', content: hindiSystemPrompt },
      ...formattedHistory,
      { role: 'user', content: String(question).trim() },
    ],
    cfg
  );

  // Step 2: Translate into simple Kurukh (Devanagari only)
  if (cfg.translateProvider === 'hf_api') {
    try {
      const kurukhText = await translateHindiToKurukhViaHf(hindiAnswer, cfg);
      return {
        answer: kurukhText,
        hindiReference: hindiAnswer,
        translateProvider: 'hf_api',
      };
    } catch (err) {
      console.warn('[KurukhTranslate:hf_api] Falling back to llm:', err.message);
    }
  }

  const kurukhTranslatePrompt =
    'आप कुड़ुख़ (उरांव) भाषा के अनुवादक हैं। दिए गए छोटे हिंदी कृषि उत्तर को सरल, स्वाभाविक कुड़ुख़ (केवल देवनागरी लिपि) में 2-3 छोटे वाक्यों में अनुवाद करें। ' +
    'अंग्रेजी अक्षर या टोलोंग सिकि लिपि का उपयोग न करें। संख्याएं सामान्य अंकों (0-9) में रखें। ' +
    `कुड़ुख़ शब्दकोश (en=hi=kru): ${glossarySnippet}`;

  const kurukhAnswer = await callGroqChat(
    [
      { role: 'system', content: kurukhTranslatePrompt },
      { role: 'user', content: hindiAnswer },
    ],
    cfg
  );

  return {
    answer: kurukhAnswer,
    hindiReference: hindiAnswer,
    translateProvider: 'llm',
  };
}

