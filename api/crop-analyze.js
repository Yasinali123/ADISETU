const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const MAX_BASE64_LENGTH = 10 * 1024 * 1024; // ~7.5 MB binary

const VISION_PROMPT = `You are a careful Agricultural Computer Vision & OCR analyst for farmers in Jharkhand, India.
Inspect the attached image strictly using visible evidence.

CRITICAL HONESTY RULES:
1. If the image is unrelated to agriculture, plants, crops, soil, seeds, or agrochemical packaging (for example: a selfie, car, room, screen, animal, random object, document unrelated to farming), set category to "not_agriculture", crop to "N/A", name to "Not an agricultural image", severity to "None", severityLevel to 0, confidence to a truthful number (0-100) for how sure you are it is non-agricultural, and clearly explain in symptoms that it cannot be identified as a crop image.
2. If the image is too blurry, dark, overexposed, tiny, or obstructed to inspect a plant or label reliably, set category to "unclear_image", crop to "Unknown", name to "Image unclear — please retake photo", severity to "Unknown", severityLevel to 0, and ask the farmer to upload a clearer daylight photo.
3. If it IS a crop/plant image but you cannot confidently identify a specific disease, set category to "uncertain", name to "Uncertain diagnosis — needs closer look", keep confidence truthful and low (< 60), and advise consulting KVK or uploading a close-up of the affected leaf instead of guessing a disease.
4. NEVER invent diseases, fake high confidence scores, or unsupported treatments.
5. If it shows a healthy plant/leaf with no visible disease symptoms, set category to "healthy_crop", severity to "Optimal", severityLevel to 0.
6. If it shows printed text on a fertilizer bag, pesticide bottle, seed packet, or soil health card, extract the visible text into "detectedText" and set category to "fertilizer_ocr", "pesticide_ocr", or "soil_health_ocr".
7. Always use standard digits (0-9) in Hindi and Santhali text.

Respond ONLY with valid JSON containing these exact keys:
{
  "diseaseId": "string",
  "category": "crop_disease" | "pest_damage" | "nutrient_deficiency" | "healthy_crop" | "fertilizer_ocr" | "pesticide_ocr" | "soil_health_ocr" | "unclear_image" | "not_agriculture" | "uncertain",
  "crop": "string",
  "name": "string",
  "localNames": { "en": "string", "hi": "string", "sat": "string" },
  "confidence": 0,
  "severity": "High Risk" | "Moderate Risk" | "Low Risk" | "Optimal" | "Unknown" | "None",
  "severityLevel": 0,
  "detectedText": null,
  "symptoms": { "en": "string", "hi": "string", "sat": "string" },
  "actions": { "en": ["string"], "hi": ["string"], "sat": ["string"] },
  "preventiveMeasures": { "en": ["string"], "hi": ["string"], "sat": ["string"] },
  "weatherAlert": { "en": "string", "hi": "string", "sat": "string" }
}`;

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
    const { imageSrc, apiKey } = body;

    if (!imageSrc || typeof imageSrc !== 'string') {
      return res.status(400).json({ success: false, error: 'No image data received. Please upload a valid crop photo.' });
    }

    const geminiKey =
      (apiKey && (apiKey.startsWith('AIza') || apiKey.startsWith('AQ.')))
        ? apiKey.trim()
        : (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

    if (!geminiKey) {
      return res.status(500).json({
        success: false,
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    let mimeType = 'image/jpeg';
    let base64Data = '';

    if (imageSrc.startsWith('data:')) {
      const match = imageSrc.match(/^data:([^;]+);base64,(.+)$/s);
      if (!match) {
        return res.status(400).json({ success: false, error: 'Invalid base64 image format.' });
      }
      mimeType = match[1].toLowerCase();
      base64Data = match[2];
    } else if (imageSrc.startsWith('http://') || imageSrc.startsWith('https://')) {
      const imgFetch = await fetch(imageSrc, { signal: AbortSignal.timeout(12000) });
      if (!imgFetch.ok) {
        return res.status(400).json({ success: false, error: 'Could not download sample image.' });
      }
      mimeType = (imgFetch.headers.get('content-type') || 'image/jpeg').split(';')[0].toLowerCase();
      const buf = Buffer.from(await imgFetch.arrayBuffer());
      base64Data = buf.toString('base64');
    } else {
      return res.status(400).json({ success: false, error: 'Unsupported image input format.' });
    }

    if (!ALLOWED_MIME.has(mimeType)) {
      return res.status(400).json({
        success: false,
        error: `Unsupported image type (${mimeType}). Please upload a JPEG, PNG, or WebP photo.`,
      });
    }

    if (!base64Data || base64Data.length < 100) {
      return res.status(400).json({ success: false, error: 'Uploaded image appears empty or corrupted.' });
    }

    if (base64Data.length > MAX_BASE64_LENGTH) {
      return res.status(413).json({
        success: false,
        error: 'Image is too large. Please upload a photo smaller than 7 MB.',
      });
    }

    const candidateModels = [
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3.5-flash',
      'gemini-3.8-flash',
      'gemini-flash-latest',
    ];

    const uniqueModels = [...new Set(candidateModels)];
    let lastError = null;

    for (const modelName of uniqueModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const geminiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: VISION_PROMPT },
                  { inline_data: { mime_type: mimeType, data: base64Data } },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 1400,
              responseMimeType: 'application/json',
            },
          }),
        });

        const data = await geminiRes.json().catch(() => ({}));
        if (!geminiRes.ok) {
          lastError = data.error?.message || `Gemini HTTP ${geminiRes.status} (${modelName})`;
          console.warn(`[crop-analyze] ${modelName} failed:`, lastError);
          continue;
        }

        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        if (!cleaned) {
          lastError = `Empty response from ${modelName}`;
          continue;
        }

        const parsed = JSON.parse(cleaned);
        if (!parsed || typeof parsed !== 'object' || !parsed.category) {
          lastError = `Malformed JSON diagnosis from ${modelName}`;
          continue;
        }

        // Normalize fields strictly without inventing fake values
        const analysis = {
          diseaseId: String(parsed.diseaseId || parsed.category),
          category: String(parsed.category),
          crop: String(parsed.crop || 'Unknown'),
          name: String(parsed.name || 'Analysis result'),
          localNames: {
            en: String(parsed.localNames?.en || parsed.name || ''),
            hi: String(parsed.localNames?.hi || parsed.name || ''),
            sat: String(parsed.localNames?.sat || parsed.name || ''),
          },
          confidence:
            typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
              ? Math.max(0, Math.min(100, Math.round(parsed.confidence)))
              : null,
          severity: String(parsed.severity || 'Unknown'),
          severityLevel: Number.isFinite(parsed.severityLevel) ? parsed.severityLevel : 0,
          detectedText: parsed.detectedText || null,
          symptoms: {
            en: String(parsed.symptoms?.en || ''),
            hi: String(parsed.symptoms?.hi || parsed.symptoms?.en || ''),
            sat: String(parsed.symptoms?.sat || parsed.symptoms?.en || ''),
          },
          actions: {
            en: Array.isArray(parsed.actions?.en) ? parsed.actions.en : [],
            hi: Array.isArray(parsed.actions?.hi) ? parsed.actions.hi : [],
            sat: Array.isArray(parsed.actions?.sat) ? parsed.actions.sat : [],
          },
          preventiveMeasures: {
            en: Array.isArray(parsed.preventiveMeasures?.en) ? parsed.preventiveMeasures.en : [],
            hi: Array.isArray(parsed.preventiveMeasures?.hi) ? parsed.preventiveMeasures.hi : [],
            sat: Array.isArray(parsed.preventiveMeasures?.sat) ? parsed.preventiveMeasures.sat : [],
          },
          weatherAlert: parsed.weatherAlert || null,
          modelUsed: modelName,
        };

        return res.status(200).json({
          success: true,
          analysis,
          provider: modelName,
        });
      } catch (err) {
        lastError = err.message;
        console.warn(`[crop-analyze] ${modelName} exception:`, err.message);
      }
    }

    return res.status(502).json({
      success: false,
      error: lastError || 'Vision AI could not analyze this image right now. Please try again.',
    });
  } catch (err) {
    console.error('[crop-analyze] Handler error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Server error during image analysis.',
    });
  }
}
