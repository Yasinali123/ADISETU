import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { WebSocketServer, WebSocket } from 'ws'
import { detectLanguageFromText, buildSameLanguageSystemPrompt } from './src/utils/languageDetect.js'

// Custom Vite plugin to handle xAI Realtime WebSocket proxying during dev
function xaiVoiceProxyPlugin() {
  return {
    name: 'vite-plugin-xai-voice-proxy',
    configureServer(server) {
      // Dev middleware for /api/grok-chat so dev mode works seamlessly even without server.js
      server.middlewares.use(async (req, res, next) => {
        if ((req.url === '/api/grok-chat' || req.url === '/api/groq-chat') && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body);
              const env = loadEnv('', process.cwd(), '');
              const groqKey = (data.apiKey && data.apiKey.startsWith('gsk_'))
                ? data.apiKey
                : (env.GROQ_API_KEY_1 || env.GROQ_API_KEY || '');
              if (!groqKey) {
                res.statusCode = 401;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'GROQ_API_KEY is not configured in .env' }));
                return;
              }
              const groqModel = data.model || env.GROQ_MODEL || 'qwen/qwen3.8-27b';
              const resolvedLang = (data.detectedLanguage && data.detectedLanguage.code)
                ? data.detectedLanguage
                : detectLanguageFromText(data.question, data.language || 'en');
              const systemPrompt = buildSameLanguageSystemPrompt(resolvedLang);

              const formattedHistory = Array.isArray(data.history)
                ? data.history.slice(-6).map(item => ({
                    role: item.role === 'user' ? 'user' : 'assistant',
                    content: String(item.content || '')
                  })).filter(m => m.content.trim())
                : [];

              const messages = [
                { role: 'system', content: systemPrompt },
                ...formattedHistory,
                { role: 'user', content: data.question }
              ];

              const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${groqKey}`
                },
                body: JSON.stringify({
                  model: groqModel,
                  messages,
                  temperature: 0.7,
                  max_tokens: 350
                })
              });

              const result = await groqRes.json();
              res.setHeader('Content-Type', 'application/json');
              if (groqRes.ok && result.choices?.[0]?.message?.content) {
                res.end(JSON.stringify({ success: true, answer: result.choices[0].message.content.trim(), source: 'groq-qwen-ai' }));
              } else {
                res.statusCode = groqRes.status || 500;
                res.end(JSON.stringify({ success: false, error: result.error?.message || 'Groq API error' }));
              }
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
          return;
        }

        // Dev middleware for /api/stt (Groq Whisper real speech-to-text)
        if (req.url === '/api/stt' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body || '{}');
              const env = loadEnv('', process.cwd(), '');
              const groqKey = (data.apiKey && data.apiKey.startsWith('gsk_'))
                ? data.apiKey
                : (env.GROQ_API_KEY_1 || env.GROQ_API_KEY || '');
              res.setHeader('Content-Type', 'application/json');
              if (!groqKey) {
                res.statusCode = 401;
                res.end(JSON.stringify({ success: false, error: 'GROQ_API_KEY missing in .env' }));
                return;
              }
              const audioBuffer = Buffer.from(data.audioBase64 || '', 'base64');
              const cleanMime = String(data.mimeType || 'audio/webm').toLowerCase().split(';')[0];
              const ext = cleanMime.includes('mp4') ? 'mp4' : cleanMime.includes('ogg') ? 'ogg' : 'webm';
              const form = new FormData();
              form.append('file', new Blob([audioBuffer], { type: cleanMime }), `recording.${ext}`);
              form.append('model', 'whisper-large-v3-turbo');
              form.append('response_format', 'verbose_json');
              if (data.language === 'hi' || data.language === 'en') {
                form.append('language', data.language);
              }
              const sttRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
                method: 'POST',
                headers: { Authorization: `Bearer ${groqKey}` },
                body: form
              });
              const result = await sttRes.json().catch(() => ({}));
              if (sttRes.ok && typeof result.text === 'string' && result.text.trim()) {
                res.end(JSON.stringify({ success: true, text: result.text.trim(), detectedLanguage: result.language || data.language }));
              } else {
                res.statusCode = sttRes.status || 500;
                res.end(JSON.stringify({ success: false, error: result.error?.message || 'Speech recognition failed' }));
              }
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
          return;
        }

        // Dev middleware for /api/crop-analyze (Gemini 2.5 Flash Vision & OCR Engine)
        if (req.url === '/api/crop-analyze' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body);
              const { imageSrc, apiKey } = data;
              const env = loadEnv('', process.cwd(), '');
              const geminiKey = apiKey?.startsWith('AQ.') || apiKey?.startsWith('AIza') ? apiKey : (env.GEMINI_API_KEY || '');
              if (!geminiKey) {
                res.statusCode = 401;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'GEMINI_API_KEY is not configured in .env' }));
                return;
              }

              let mimeType = 'image/jpeg';
              let base64Data = '';

              if (imageSrc.startsWith('data:')) {
                mimeType = imageSrc.split(';')[0].split(':')[1] || 'image/jpeg';
                base64Data = imageSrc.split('base64,')[1] || '';
              } else if (imageSrc.startsWith('http://') || imageSrc.startsWith('https://')) {
                const imgFetch = await fetch(imageSrc);
                if (imgFetch.ok) {
                  const arrayBuffer = await imgFetch.arrayBuffer();
                  base64Data = Buffer.from(arrayBuffer).toString('base64');
                  mimeType = imgFetch.headers.get('content-type') || 'image/jpeg';
                }
              }

              const visionOcrPrompt = 'You are an advanced Agricultural Computer Vision & OCR Diagnostic AI for farmers in Jharkhand, India. Analyze this image with high precision. Check for plant diseases, fungal blight, leaf spots, insect pests, caterpillars, stem borers, or deficiencies. Also perform full OCR text extraction if the image contains printed/handwritten text on pesticide bottles, fertilizer packaging, seed packets, or soil test reports. Respond ONLY with valid JSON with keys: diseaseId (string), name (string), crop (string), category (string: "crop_disease" | "pest_damage" | "fertilizer_ocr" | "pesticide_ocr" | "soil_health_ocr" | "healthy_crop"), localNames (object with hi, sat, en strings), confidence (number 80-99), severity (string: "High Risk" | "Moderate Risk" | "Low Risk" | "Optimal"), severityLevel (number 1-3), detectedText (string of OCR extracted label text if present, or null), symptoms (object with hi, sat, en strings), actions (object with hi, sat, en arrays of 3 action strings with dosages/steps), weatherAlert (object with hi, sat, en strings).';

              const candidateModels = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest'];
              let finalResult = null;

              for (const modelName of candidateModels) {
                try {
                  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`;
                  const geminiRes = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      contents: [{
                        parts: [
                          { text: visionOcrPrompt },
                          { inline_data: { mime_type: mimeType, data: base64Data } }
                        ]
                      }],
                      generationConfig: {
                        temperature: 0.1,
                        maxOutputTokens: 1000,
                        responseMimeType: 'application/json'
                      }
                    })
                  });

                  if (geminiRes.ok) {
                    const resJson = await geminiRes.json();
                    const text = resJson.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
                    const parsed = JSON.parse(cleaned);
                    if (parsed && parsed.name) {
                      finalResult = parsed;
                      break;
                    }
                  }
                } catch (e) {}
              }

              res.setHeader('Content-Type', 'application/json');
              if (finalResult) {
                res.end(JSON.stringify({ success: true, analysis: finalResult, provider: 'gemini-vision-ocr' }));
              } else {
                res.statusCode = 500;
                res.end(JSON.stringify({ success: false, error: 'Could not analyze image with Vision AI' }));
              }
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
          return;
        }

        next();
      });

      const wss = new WebSocketServer({ noServer: true })

      server.httpServer?.on('upgrade', (request, socket, head) => {
        if (request.url?.startsWith('/ws-xai')) {
          wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request)
          })
        }
      })

      wss.on('connection', (clientWs, req) => {
        const env = loadEnv('', process.cwd(), '')
        const urlParams = new URLSearchParams(req.url?.split('?')[1] || '')
        const DEFAULT_KEY = process.env.XAI_API_KEY || ''
        const apiKey = urlParams.get('apiKey') || env.XAI_API_KEY || process.env.XAI_API_KEY || DEFAULT_KEY
        const agentId = urlParams.get('agentId') || env.XAI_AGENT_ID || 'agent_hqm1pHqkbVkCk2dJ'

        console.log(`[Vite xAI Proxy] Client connected. Agent ID: ${agentId}`)

        const xaiUrl = `wss://api.x.ai/v1/realtime?agent_id=${agentId}`
        let xaiWs

        try {
          xaiWs = new WebSocket(xaiUrl, {
            headers: {
              Authorization: `Bearer ${apiKey}`
            }
          })
        } catch (err) {
          console.error('[Vite xAI Proxy] Connection error:', err)
          clientWs.send(JSON.stringify({ type: 'error', message: err.message }))
          clientWs.close()
          return
        }

        xaiWs.on('open', () => {
          console.log('[Vite xAI Proxy] Connected to xAI Realtime API')
          clientWs.send(JSON.stringify({ type: 'xai.connected', agentId }))
        })

        xaiWs.on('unexpected-response', (req, res) => {
          let body = ''
          res.on('data', chunk => body += chunk)
          res.on('end', () => {
            console.error(`[Vite xAI Proxy] xAI HTTP ${res.statusCode}:`, body)
            try {
              const parsed = JSON.parse(body)
              const msg = parsed.error || parsed.message || `xAI HTTP ${res.statusCode}`
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'error', message: msg }))
              }
            } catch (e) {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'error', message: `xAI HTTP ${res.statusCode}` }))
              }
            }
          })
        })

        xaiWs.on('message', (raw) => {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(raw.toString())
          }
        })

        xaiWs.on('error', (err) => {
          console.error('[Vite xAI Proxy] xAI error:', err.message || err)
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'error', message: err.message || 'xAI WS Error' }))
          }
        })

        xaiWs.on('close', (code, reason) => {
          console.log('[Vite xAI Proxy] xAI connection closed', code)
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'xai.disconnected', code, reason: reason.toString() }))
            clientWs.close()
          }
        })

        clientWs.on('message', (data) => {
          if (xaiWs && xaiWs.readyState === WebSocket.OPEN) {
            xaiWs.send(data.toString())
          }
        })

        clientWs.on('close', () => {
          if (xaiWs && xaiWs.readyState === WebSocket.OPEN) {
            xaiWs.close()
          }
        })
      })
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const groqModel = env.GROQ_MODEL || env.VITE_GROQ_MODEL || 'qwen/qwen3.8-27b';
  const groqVisionModel = env.GROQ_VISION_MODEL || env.VITE_GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';

  return {
    plugins: [react(), xaiVoiceProxyPlugin()],
    define: {
      // Only expose non-secret model names to the client bundle.
      // All API keys stay strictly server-side in .env / hosting env vars.
      'import.meta.env.VITE_GROQ_MODEL': JSON.stringify(groqModel),
      'import.meta.env.VITE_GROQ_VISION_MODEL': JSON.stringify(groqVisionModel),
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/ },
              { name: 'vendor-supabase', test: /[\\/]node_modules[\\/]@supabase[\\/]/ },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true
        }
      }
    }
  }
})
