import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { detectLanguageFromText, buildSameLanguageSystemPrompt } from './src/utils/languageDetect.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));


const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws-xai' });

const DEFAULT_AGENT_ID = process.env.XAI_AGENT_ID || 'agent_hqm1pHqkbVkCk2dJ';
const SYSTEM_GROQ_KEY_1 = process.env.GROQ_API_KEY_1 || (process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.split(',')[0].trim() : '');
const SYSTEM_GROQ_KEY_2 = process.env.GROQ_API_KEY_2 || (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.includes(',') ? process.env.GROQ_API_KEY.split(',')[1].trim() : '');
const SYSTEM_SARVAM_KEY = process.env.SARVAM_API_KEY || '';
const SYSTEM_GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const SYSTEM_HF_KEY = process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN || '';

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    agentId: DEFAULT_AGENT_ID,
    hasApiKey: Boolean(process.env.XAI_API_KEY || SYSTEM_GROQ_KEY_1)
  });
});

// Live Jharkhand Mandi Prices Proxy (data.gov.in Agmarknet API)
app.get('/api/mandi-prices', async (req, res) => {
  const apiKey = process.env.DATA_GOV_API_KEY || '';
  if (!apiKey) {
    return res.json({ success: false, isLive: false, records: [] });
  }

  try {
    const resourceId = '9ef84268-d588-465a-a308-a864a43d0070';
    const district = req.query.district ? `&filters[district]=${encodeURIComponent(String(req.query.district))}` : '';
    const url =
      `https://api.data.gov.in/resource/${resourceId}?api-key=${encodeURIComponent(apiKey)}` +
      `&format=json&limit=12&filters[state]=Jharkhand${district}`;
    const apiRes = await fetch(url);
    if (!apiRes.ok) {
      return res.json({ success: false, isLive: false, records: [] });
    }
    const data = await apiRes.json();
    const records = Array.isArray(data.records)
      ? data.records.map((r) => ({
          crop: r.commodity || 'Crop',
          hi: r.variety || r.grade || 'Local',
          unit: '₹ / Quintal',
          price: Number(r.modal_price || r.max_price || r.min_price || 0),
          change: r.min_price && r.max_price ? `₹${r.min_price}-${r.max_price}` : 'Live',
          trend: 'flat',
          mandi: `${r.market || ''}${r.district ? ` (${r.district})` : ''}`.trim() || 'Jharkhand',
        })).filter((r) => r.price > 0)
      : [];

    return res.json({ success: true, isLive: records.length > 0, records });
  } catch (err) {
    console.warn('[Mandi API] Failed to fetch live rates:', err.message);
    return res.json({ success: false, isLive: false, records: [] });
  }
});

app.post(['/api/grok-chat', '/api/groq-chat'], async (req, res) => {
  const { question, language, detectedLanguage, apiKey, apiKey2, model, history } = req.body;
  
  // Available Groq API keys for failover
  const primaryKey = apiKey || SYSTEM_GROQ_KEY_1;
  const secondaryKey = apiKey2 || SYSTEM_GROQ_KEY_2;
  const groqKeys = [primaryKey, secondaryKey].filter(Boolean);

  const groqModel = model || process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';

  // Auto-detect exact question language so AI always responds ONLY in that language
  const resolvedLang = (detectedLanguage && detectedLanguage.code)
    ? detectedLanguage
    : detectLanguageFromText(question, language || 'en');

  const systemPrompt = buildSameLanguageSystemPrompt(resolvedLang);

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

  let lastError = null;

  for (let i = 0; i < groqKeys.length; i++) {
    const currentKey = groqKeys[i];
    try {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentKey}`
        },
        body: JSON.stringify({
          model: groqModel,
          messages: messages,
          temperature: 0.7,
          max_tokens: 350
        })
      });

      if (groqRes.ok) {
        const data = await groqRes.json();
        const answer = data.choices?.[0]?.message?.content;
        if (answer) {
          return res.json({ success: true, answer: answer.trim(), source: 'groq-qwen-ai', keyIndex: i + 1 });
        }
      }

      const errData = await groqRes.json().catch(() => ({}));
      lastError = errData.error?.message || `Groq API returned HTTP ${groqRes.status}`;
      console.warn(`[Groq AI Key ${i + 1} Warning]: ${lastError}`);

      // If rate limited (429) or quota exceeded, try next key immediately
      if (groqRes.status === 429 || groqRes.status === 401) {
        continue;
      }
    } catch (err) {
      console.error(`[Groq AI Key ${i + 1} Exception]:`, err);
      lastError = err.message;
    }
  }

  return res.status(500).json({ success: false, error: lastError || 'Groq API Error across available keys' });
});

// Santhali Speech-to-Text Proxy Endpoint with Automatic Multi-Model Failover
// Supported models in cascade order:
// 1. thunderboltc/whisper-small-santali-sanlish
// 2. ai4bharat/indicconformer_stt_sat_hybrid_ctc_rnnt_large
const SANTHALI_MODELS = [
  'thunderboltc/whisper-small-santali-sanlish',
  'ai4bharat/indicconformer_stt_sat_hybrid_ctc_rnnt_large'
];

app.post('/api/stt-santhali', async (req, res) => {
  const { audioBase64, mimeType, model, apiKey } = req.body;
  const hfKey = apiKey || SYSTEM_HF_KEY;

  if (!audioBase64) {
    return res.status(400).json({ success: false, error: 'audioBase64 is required' });
  }

  if (!hfKey) {
    return res.status(401).json({
      success: false,
      needApiKey: true,
      error: 'Hugging Face API Key (HF_TOKEN) is not configured. Please enter your Hugging Face API key in Voice Settings.'
    });
  }

  // Determine model cascade queue
  let modelQueue = [...SANTHALI_MODELS];
  if (model && model !== 'auto' && SANTHALI_MODELS.includes(model)) {
    modelQueue = [model, ...SANTHALI_MODELS.filter(m => m !== model)];
  }

  const audioBuffer = Buffer.from(audioBase64, 'base64');
  let lastError = null;
  let modelLoadingTime = null;

  for (let i = 0; i < modelQueue.length; i++) {
    const currentModel = modelQueue[i];
    try {
      const hfUrl = `https://api-inference.huggingface.co/models/${currentModel}`;
      const hfRes = await fetch(hfUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfKey}`,
          'Content-Type': mimeType || 'audio/webm'
        },
        body: audioBuffer
      });

      const data = await hfRes.json();

      if (hfRes.ok) {
        const transcript = Array.isArray(data) ? data[0]?.text : data?.text;
        if (transcript !== undefined && transcript !== null && transcript.trim() !== '') {
          return res.json({
            success: true,
            text: transcript,
            model: currentModel,
            fallbackUsed: i > 0
          });
        }
      }

      if (data && data.error) {
        if (data.estimated_time) {
          modelLoadingTime = data.estimated_time;
          console.warn(`[Santhali STT] Model ${currentModel} is loading (Est: ${data.estimated_time}s). Automatically switching to alternate model...`);
          continue; // Instantly attempt alternate model!
        }
        lastError = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        console.warn(`[Santhali STT] Model ${currentModel} error:`, lastError);
      }
    } catch (err) {
      console.error(`[Santhali STT] Model ${currentModel} exception:`, err);
      lastError = err.message;
    }
  }

  // If models are loading or unavailable
  if (modelLoadingTime) {
    return res.status(503).json({
      success: false,
      error: `Santhali AI models are warming up on Hugging Face. Est time: ${Math.round(modelLoadingTime)}s. Please retry in a few seconds.`,
      estimatedTime: modelLoadingTime
    });
  }

  return res.status(500).json({
    success: false,
    error: lastError || 'Santhali STT models unavailable. Please try again.'
  });
});


// Sarvam AI Translate Proxy Endpoint
app.post('/api/sarvam-translate', async (req, res) => {
  const { input, sourceLanguageCode, targetLanguageCode, speakerGender, mode, apiKey } = req.body;
  const key = apiKey || SYSTEM_SARVAM_KEY;

  if (!input || !input.trim()) {
    return res.status(400).json({ success: false, error: 'Input text is required' });
  }

  try {
    const sarvamRes = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        input: input.trim(),
        source_language_code: sourceLanguageCode || 'en-IN',
        target_language_code: targetLanguageCode || 'hi-IN',
        speaker_gender: speakerGender || 'Female',
        mode: mode || 'formal',
        model: 'mayura:v1'
      })
    });

    const data = await sarvamRes.json();
    if (sarvamRes.ok && data.translated_text) {
      return res.json({
        success: true,
        translatedText: data.translated_text,
        sourceLanguageCode: data.source_language_code,
        targetLanguageCode: targetLanguageCode || 'hi-IN'
      });
    }

    return res.status(sarvamRes.status).json({
      success: false,
      error: data.error?.message || data.message || 'Sarvam Translation API error'
    });
  } catch (err) {
    console.error('[Sarvam Proxy] Translation Error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Sarvam AI Text-to-Speech (Indian Accent Voice) Proxy Endpoint
app.post('/api/sarvam-tts', async (req, res) => {
  const { input, targetLanguageCode, speaker, pace, loudness, pitch, apiKey } = req.body;
  const key = apiKey || SYSTEM_SARVAM_KEY;

  if (!input || !input.trim()) {
    return res.status(400).json({ success: false, error: 'Input text is required for TTS' });
  }

  const langCode = targetLanguageCode || 'hi-IN';
  
  // Default Indian Accent Speakers by language for bulbul:v3
  let defaultSpeaker = speaker;
  if (!defaultSpeaker) {
    if (langCode === 'hi-IN') defaultSpeaker = 'ritu';
    else if (langCode === 'en-IN') defaultSpeaker = 'simran';
    else if (langCode.startsWith('bn')) defaultSpeaker = 'roopa_bn_conversational';
    else if (langCode.startsWith('mr')) defaultSpeaker = 'rupali';
    else if (langCode.startsWith('ta')) defaultSpeaker = 'vijay';
    else if (langCode.startsWith('te')) defaultSpeaker = 'kavitha';
    else defaultSpeaker = 'simran';
  }

  try {
    const sarvamRes = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: [input.trim().slice(0, 500)], // Limit single turn chunk length
        target_language_code: langCode,
        speaker: defaultSpeaker,
        pitch: pitch !== undefined ? pitch : 0,
        pace: pace !== undefined ? pace : 1.0,
        loudness: loudness !== undefined ? loudness : 1.5,
        speech_sample_rate: 16000,
        enable_preprocessing: true,
        model: 'bulbul:v3'
      })
    });

    const data = await sarvamRes.json();
    if (sarvamRes.ok && data.audios && data.audios[0]) {
      return res.json({
        success: true,
        audioBase64: data.audios[0],
        mimeType: 'audio/wav',
        speaker: defaultSpeaker,
        language: langCode
      });
    }

    return res.status(sarvamRes.status).json({
      success: false,
      error: data.error?.message || data.message || 'Sarvam TTS API error'
    });
  } catch (err) {
    console.error('[Sarvam Proxy] TTS Error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// AI Crop Leaf Computer Vision & OCR Analysis Endpoint (Gemini 3.5 Flash / 3.1 Flash Lite / Vision Models)
app.post('/api/crop-analyze', async (req, res) => {
  const { imageSrc, apiKey, model: reqModel } = req.body;

  if (!imageSrc) {
    return res.status(400).json({ success: false, error: 'imageSrc is required' });
  }

  const geminiKey = apiKey?.startsWith('AQ.') || apiKey?.startsWith('AIza') ? apiKey : (process.env.GEMINI_API_KEY || SYSTEM_GEMINI_KEY);

  // 1. Primary: Google Gemini Multimodal Vision & OCR Engine
  if (geminiKey) {
    try {
      let mimeType = 'image/jpeg';
      let base64Data = '';

      if (imageSrc.startsWith('data:')) {
        mimeType = imageSrc.split(';')[0].split(':')[1] || 'image/jpeg';
        base64Data = imageSrc.split('base64,')[1] || '';
      } else if (imageSrc.startsWith('http://') || imageSrc.startsWith('https://')) {
        try {
          const imgFetch = await fetch(imageSrc);
          if (imgFetch.ok) {
            const arrayBuffer = await imgFetch.arrayBuffer();
            base64Data = Buffer.from(arrayBuffer).toString('base64');
            mimeType = imgFetch.headers.get('content-type') || 'image/jpeg';
          }
        } catch (fetchErr) {
          console.warn('[Crop Vision Server] Remote image fetch error:', fetchErr);
        }
      }

      if (!base64Data) {
        return res.status(400).json({ success: false, error: 'Invalid image data or failed to load image' });
      }

      const visionOcrPrompt = 'You are an advanced Agricultural Computer Vision & OCR Diagnostic AI for farmers in Jharkhand, India. Analyze this image with high precision. Check for plant diseases, fungal blight, leaf spots, insect pests, caterpillars, stem borers, or deficiencies. Also perform full OCR text extraction if the image contains printed/handwritten text on pesticide bottles, fertilizer packaging, seed packets, or soil test reports. Respond ONLY with valid JSON with keys: diseaseId (string), name (string), crop (string), category (string: "crop_disease" | "pest_damage" | "fertilizer_ocr" | "pesticide_ocr" | "soil_health_ocr" | "healthy_crop"), localNames (object with hi, sat, en strings), confidence (number 80-99), severity (string: "High Risk" | "Moderate Risk" | "Low Risk" | "Optimal"), severityLevel (number 1-3), detectedText (string of OCR extracted label text if present, or null), symptoms (object with hi, sat, en strings), actions (object with hi, sat, en arrays of 3 action strings with dosages/steps), weatherAlert (object with hi, sat, en strings).';

      const candidateModels = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];

      for (const modelName of candidateModels) {
        try {
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`;
          const geminiRes = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: visionOcrPrompt },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: base64Data
                      }
                    }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 1000,
                responseMimeType: 'application/json'
              }
            })
          });

          if (geminiRes.ok) {
            const data = await geminiRes.json();
            const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const cleaned = textContent.replace(/```json/g, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(cleaned);
            if (parsed && parsed.name) {
              return res.json({ success: true, analysis: parsed, provider: modelName });
            }
          } else {
            const errBody = await geminiRes.json().catch(() => ({}));
            console.warn(`[Gemini Vision Server] ${modelName} HTTP ${geminiRes.status}:`, errBody);
          }
        } catch (modelErr) {
          console.warn(`[Gemini Vision Server] ${modelName} Exception:`, modelErr);
        }
      }
    } catch (err) {
      console.warn('[Gemini Vision Exception]:', err);
    }
  }

  // 2. Secondary Fallback: Groq Cloud API
  const effectiveKey = apiKey || SYSTEM_GROQ_KEY_1;
  if (!effectiveKey) {
    return res.json({ success: false, error: 'No Vision API key configured' });
  }

  try {
    let endpoint = 'https://api.groq.com/openai/v1/chat/completions';
    let chosenModel = reqModel || process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';

    if (effectiveKey.startsWith('xai-')) {
      endpoint = 'https://api.x.ai/v1/chat/completions';
      chosenModel = 'grok-2-vision-latest';
    } else if (effectiveKey.startsWith('sk-')) {
      endpoint = 'https://api.openai.com/v1/chat/completions';
      chosenModel = 'gpt-4o-mini';
    }

    let attempts = 0;
    let visionRes;
    while (attempts < 2) {
      attempts++;
      visionRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${effectiveKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: chosenModel,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: 'Analyze this crop photo for pests, insects, or leaf diseases. Respond ONLY in valid JSON with keys: diseaseId (string), name (string), crop (string), localNames (object with hi, sat, en strings), confidence (number 0-100), severity (string), severityLevel (number 1-3), symptoms (object with hi, sat, en strings), actions (object with hi, sat, en arrays of 3 action step strings), weatherAlert (object with hi, sat, en strings).'
                },
                {
                  type: 'image_url',
                  image_url: { url: imageSrc }
                }
              ]
            }
          ],
          temperature: 0.1,
          max_tokens: 250
        })
      });

      if (visionRes.status === 429 && attempts < 2) {
        console.warn('[Crop Vision Server] HTTP 429 Rate Limit, waiting 2.5s before retry...');
        await new Promise(r => setTimeout(r, 2500));
        continue;
      }
      break;
    }

    if (visionRes.ok) {
      const data = await visionRes.json();
      const content = data.choices?.[0]?.message?.content || '';
      const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return res.json({ success: true, analysis: parsed, provider: chosenModel });
    } else {
      const errData = await visionRes.json().catch(() => ({}));
      console.warn('[Crop Vision Server] Provider returned HTTP', visionRes.status, errData);
      const errMsg = visionRes.status === 429
        ? 'AI rate limit reached. Retrying shortly, please tap Retry Analysis in a few seconds.'
        : errData.error?.message || 'Vision API error';
      return res.status(visionRes.status).json({ success: false, error: errMsg });
    }
  } catch (err) {
    console.error('[Crop Vision Server] Vision API exception:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});



wss.on('connection', (clientWs, req) => {
  console.log('[xAI Voice Proxy] Client connected via WebSocket');

  // Extract query parameters if client passes explicit key or agent_id override
  const urlParams = new URLSearchParams((req.url || '').split('?')[1] || '');
  const DEFAULT_KEY = process.env.XAI_API_KEY || '';
  const apiKey = urlParams.get('apiKey') || DEFAULT_KEY;
  const agentId = urlParams.get('agentId') || DEFAULT_AGENT_ID;

  if (!apiKey) {
    console.warn('[xAI Voice Proxy] Warning: No XAI_API_KEY configured');
    clientWs.send(JSON.stringify({
      type: 'error',
      message: 'XAI_API_KEY is not set in environment or client settings.'
    }));
  }

  const xaiUrl = `wss://api.x.ai/v1/realtime?agent_id=${agentId}`;
  console.log(`[xAI Voice Proxy] Connecting to xAI Realtime endpoint: ${xaiUrl}`);

  let xaiWs;
  try {
    xaiWs = new WebSocket(xaiUrl, {
      headers: {
        Authorization: `Bearer ${apiKey}`
      }
    });
  } catch (err) {
    console.error('[xAI Voice Proxy] Error instantiating WebSocket connection to xAI:', err);
    clientWs.send(JSON.stringify({ type: 'error', message: err.message }));
    clientWs.close();
    return;
  }

  xaiWs.on('open', () => {
    console.log('[xAI Voice Proxy] Connected to xAI Realtime API');
    clientWs.send(JSON.stringify({ type: 'xai.connected', agentId }));
  });

  xaiWs.on('unexpected-response', (req, res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      console.error(`[xAI Voice Proxy] xAI returned HTTP ${res.statusCode}:`, body);
      try {
        const parsed = JSON.parse(body);
        const msg = parsed.error || parsed.message || `xAI HTTP ${res.statusCode}: ${res.statusMessage}`;
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ type: 'error', message: msg }));
        }
      } catch (e) {
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ type: 'error', message: `xAI HTTP ${res.statusCode}` }));
        }
      }
    });
  });

  xaiWs.on('message', (raw) => {
    try {
      const message = raw.toString();
      // Forward to browser client
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(message);
      }
    } catch (e) {
      console.error('[xAI Voice Proxy] Error forwarding xAI message:', e);
    }
  });

  xaiWs.on('error', (err) => {
    console.error('[xAI Voice Proxy] xAI WebSocket error:', err.message || err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ type: 'error', message: err.message || 'xAI connection error' }));
    }
  });

  xaiWs.on('close', (code, reason) => {
    console.log(`[xAI Voice Proxy] xAI connection closed: ${code} ${reason}`);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ type: 'xai.disconnected', code, reason: reason.toString() }));
      clientWs.close();
    }
  });

  // Relay client messages to xAI
  clientWs.on('message', (data) => {
    try {
      if (xaiWs && xaiWs.readyState === WebSocket.OPEN) {
        xaiWs.send(data.toString());
      } else {
        console.warn('[xAI Voice Proxy] Cannot relay message; xAI socket is not OPEN.');
      }
    } catch (err) {
      console.error('[xAI Voice Proxy] Error forwarding client message:', err);
    }
  });

  clientWs.on('close', () => {
    console.log('[xAI Voice Proxy] Client disconnected');
    if (xaiWs && xaiWs.readyState === WebSocket.OPEN) {
      xaiWs.close();
    }
  });
});

// Optional Kurukh (`kru`) Voice-First routes — strictly gated behind ENABLE_KURUKH=true (default false)
if (String(process.env.ENABLE_KURUKH || '').toLowerCase() === 'true') {
  const { KurukhASRProvider } = await import('./services/kurukh/asrProvider.js');
  const { answerKurukhQuery } = await import('./services/kurukh/translateBridge.js');
  const { KurukhTTSProvider } = await import('./services/kurukh/ttsProvider.js');

  app.post('/api/kurukh-stt', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
      if (!audioBase64) return res.status(400).json({ success: false, error: 'audioBase64 is required.' });
      const result = await new KurukhASRProvider().transcribe(Buffer.from(audioBase64, 'base64'), mimeType);
      return res.status(result.success ? 200 : 502).json(result);
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/kurukh-chat', async (req, res) => {
    try {
      const { question, history = [] } = req.body || {};
      if (!question || !String(question).trim()) {
        return res.status(400).json({ success: false, error: 'Question is required.' });
      }
      const result = await answerKurukhQuery(question, history);
      return res.status(200).json({ success: true, language: 'kru', ...result });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/kurukh-tts', async (req, res) => {
    try {
      const { text, input } = req.body || {};
      const rawText = text || input || '';
      if (!rawText || !String(rawText).trim()) {
        return res.status(400).json({ success: false, error: 'Text is required for Kurukh TTS.' });
      }
      const { audioBuffer, contentType, provider: usedProvider } =
        await new KurukhTTSProvider().synthesize(rawText);
      res.setHeader('Content-Type', contentType || 'audio/wav');
      res.setHeader('X-Kurukh-TTS-Provider', usedProvider);
      return res.status(200).send(audioBuffer);
    } catch (err) {
      return res.status(502).json({ success: false, error: err.message });
    }
  });

  console.log('[ADISETU Server] Kurukh (`kru`) routes enabled.');
}

// Serve frontend build from dist folder for production deployment (Render)
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
}

// Fallback all non-API GET requests to index.html for React SPA client routing
app.use((req, res, next) => {
  if (req.method !== 'GET') {
    return next();
  }
  if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
    return next();
  }
  const indexPath = path.join(__dirname, 'dist', 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return res.status(200).send('ADISETU Agricultural AI Web Service is running.');
});

const PORT = process.env.PORT || 3001;
const HOST = '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`[ADISETU Server] Listening on http://${HOST}:${PORT}`);
  console.log(`[ADISETU Server] WebSocket proxy endpoint: ws://${HOST}:${PORT}/ws-xai`);
});
