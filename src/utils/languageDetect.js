/**
 * Automatic language & script detection for ADISETU.
 * Ensures the AI always responds ONLY in the exact language/script
 * the user asked their question in (Santhali, Hindi, Hinglish,
 * regional Indian languages, or English).
 */

const SCRIPT_PATTERNS = [
  { code: 'sat', name: 'Santhali (Ol Chiki)', regex: /[\u1C50-\u1C7F]/g },
  { code: 'hi', name: 'Hindi (Devanagari)', regex: /[\u0900-\u097F]/g },
  { code: 'bn', name: 'Bengali', regex: /[\u0980-\u09FF]/g },
  { code: 'pa', name: 'Punjabi (Gurmukhi)', regex: /[\u0A00-\u0A7F]/g },
  { code: 'gu', name: 'Gujarati', regex: /[\u0A80-\u0AFF]/g },
  { code: 'or', name: 'Odia', regex: /[\u0B00-\u0B7F]/g },
  { code: 'ta', name: 'Tamil', regex: /[\u0B80-\u0BFF]/g },
  { code: 'te', name: 'Telugu', regex: /[\u0C00-\u0C7F]/g },
  { code: 'kn', name: 'Kannada', regex: /[\u0C80-\u0CFF]/g },
  { code: 'ml', name: 'Malayalam', regex: /[\u0D00-\u0D7F]/g },
];

// Common Romanized Santhali (Sanlish) words
const SANTHALI_ROMAN_WORDS = new Set([
  'huru', 'chash', 'chas', 'ched', 'cheda', 'chet', 'jondra', 'hasaa', 'hasa',
  'nelog', 'huyug', 'menaq', 'mena', 'baang', 'banug', 'ama', 'am', 'ape', 'ale',
  'ing', 'chapa', 'chapad', 'lagaid', 'lagid', 'kukhli', 'kukli', 'katha', 'daka',
  'rog', 'ran', 'bale', 'hor', 'sarjom', 'baha', 'sohrai', 'dahu', 'aragh', 'arag',
  'koyag', 'leka', 'hona', 'khan', 're', 'ren', 'renag', 'renak', 'lahare', 'tayom',
  'joto', 'barea', 'peya', 'ponya', 'kora', 'kuri', 'ayo', 'baba', 'gogo', 'santhali',
  'santali', 'olchiki'
]);

// Common Romanized Hindi (Hinglish) words
const HINDI_ROMAN_WORDS = new Set([
  'kya', 'kaise', 'kaisa', 'kaisi', 'kab', 'kyu', 'kyun', 'kahan', 'kaun', 'kitna',
  'kitni', 'nahi', 'nhi', 'hai', 'hain', 'tha', 'thi', 'the', 'hoga', 'hogi', 'mein',
  'me', 'mai', 'ka', 'ke', 'ki', 'ko', 'se', 'par', 'aur', 'ya', 'bhi', 'hi', 'toh',
  'fasal', 'dhan', 'kheti', 'khad', 'mitti', 'baarish', 'barish', 'beej', 'paani',
  'pani', 'ilaj', 'upay', 'upaay', 'dawai', 'dawa', 'keeda', 'keede', 'keet', 'rog',
  'tamatar', 'makka', 'gehu', 'gehun', 'chawal', 'dal', 'peela', 'peeli', 'peelapan',
  'patte', 'patti', 'pattiyon', 'daalna', 'dalna', 'dalen', 'chhidkav', 'chhidkaav',
  'karein', 'kare', 'karna', 'karni', 'batao', 'bataye', 'batayein', 'mera', 'mere',
  'meri', 'hamara', 'humara', 'aapka', 'apna', 'apne', 'achha', 'accha', 'jyada',
  'zyada', 'kam', 'abhi', 'aaj', 'kal', 'bimari', 'beemari', 'jhad', 'paudhe', 'podhe',
  'kisan', 'jharkhand'
]);

/**
 * Detects the language code from user text.
 * Returns { code, script, isRomanized, name }
 */
export function detectLanguageFromText(text, fallbackLang = 'en') {
  const input = String(text || '').trim();
  if (!input) {
    return { code: fallbackLang || 'en', script: 'fallback', isRomanized: false, name: fallbackLang };
  }

  // 1. Detect Indic / tribal scripts directly (highest accuracy)
  let bestScript = null;
  let bestCount = 0;

  for (const script of SCRIPT_PATTERNS) {
    const matches = input.match(script.regex);
    const count = matches ? matches.length : 0;
    if (count > bestCount) {
      bestCount = count;
      bestScript = script;
    }
  }

  if (bestScript && bestCount >= 2) {
    return {
      code: bestScript.code,
      script: 'native',
      isRomanized: false,
      name: bestScript.name
    };
  }

  // 2. Check for Romanized Santhali (Sanlish) or Hindi (Hinglish)
  const words = input
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length > 0) {
    let satHits = 0;
    let hiHits = 0;

    for (const w of words) {
      if (SANTHALI_ROMAN_WORDS.has(w)) satHits++;
      if (HINDI_ROMAN_WORDS.has(w)) hiHits++;
    }

    // Prioritize Santhali when clearly present
    if (satHits >= 2 || (satHits >= 1 && words.length <= 4 && satHits > hiHits)) {
      return {
        code: 'sat',
        script: 'roman',
        isRomanized: true,
        name: 'Santhali (Romanized / Sanlish)'
      };
    }

    if (hiHits >= 2 || (hiHits >= 1 && words.length <= 4)) {
      return {
        code: 'hi',
        script: 'roman',
        isRomanized: true,
        name: 'Hindi (Hinglish)'
      };
    }
  }

  // 3. Default to English if plain Latin text with no native markers, otherwise fallbackLang
  const latinMatches = input.match(/[a-zA-Z]/g);
  if (latinMatches && latinMatches.length >= 3) {
    return {
      code: 'en',
      script: 'latin',
      isRomanized: false,
      name: 'English'
    };
  }

  return {
    code: fallbackLang || 'en',
    script: 'fallback',
    isRomanized: false,
    name: fallbackLang
  };
}

/**
 * Builds a strict system prompt instructing the LLM to reply ONLY
 * in the exact language and script used by the farmer.
 */
export function buildSameLanguageSystemPrompt(detected) {
  const code = typeof detected === 'string' ? detected : detected?.code;
  const isRomanized = typeof detected === 'object' && detected?.isRomanized;
  const langName = typeof detected === 'object' && detected?.name ? detected.name : code;

  const baseRules =
    'You are ADISETU AI, an expert agricultural advisor for farmers in Jharkhand, India. ' +
    'Give a fresh, practical, concise answer in 2-3 sentences suitable for voice playback. ' +
    'Do NOT repeat previous answers. ' +
    'CRITICAL LANGUAGE RULE: Respond ONLY in the exact language the user asked in. Do NOT mix or switch to another language.';

  if (code === 'sat') {
    if (isRomanized) {
      return (
        'ᱟᱢ ADISETU AI ᱠᱟᱱᱟᱢ, ᱡᱷᱟᱨᱠᱷᱚᱸᱰ ᱨᱮᱱ ᱪᱟᱥᱤ ᱠᱚᱣᱟᱜ ᱪᱟᱥ ᱥᱟᱞᱟᱦᱠᱟᱨ᱾ ' +
        'CRITICAL RULE: The user asked in Santhali (Romanized / Sanlish). Respond ONLY in Santhali (Ol Chiki or easy Romanized Santhali matching the user style). ' +
        'Do NOT respond in English or Hindi. Keep it simple, practical, and 2-3 sentences long.'
      );
    }
    return (
      'ᱟᱢ ADISETU AI ᱠᱟᱱᱟᱢ, ᱡᱷᱟᱨᱠᱷᱚᱸᱰ ᱨᱮᱱ ᱪᱟᱥᱤ ᱠᱚᱣᱟᱜ ᱪᱟᱥ ᱵᱟᱥᱟ ᱥᱟᱞᱟᱦᱠᱟᱨ᱾ ' +
      'ᱡᱟᱦᱟᱸ ᱠᱩᱠᱞᱤ ᱪᱟᱥᱤ ᱠᱩᱞᱤ ᱠᱮᱫᱟ, ᱚᱱᱟ ᱨᱮᱱᱟᱜ ᱞᱟᱹᱱᱟᱹᱭ ᱥᱤᱨᱯᱷ ᱥᱟᱱᱛᱟᱲᱤ (Ol Chiki) ᱛᱮᱜᱮ 2-3 ᱫᱷᱟᱹᱲ ᱨᱮ ᱮᱢ ᱢᱮ᱾ ' +
      'ᱤᱝᱞᱤᱥ ᱥᱮ ᱦᱤᱱᱫᱤ ᱛᱮ ᱟᱞᱚᱢ ᱚᱞᱟ᱾ Always write numbers using standard digits (0-9).'
    );
  }

  if (code === 'hi') {
    return (
      'आप ADISETU AI हैं, जो झारखंड के किसानों के समर्पित कृषि विशेषज्ञ सलाहकार हैं। ' +
      'किसान के सवाल का सटीक, व्यावहारिक और नया उत्तर 2-3 सरल वाक्यों में दें। ' +
      'महत्वपूर्ण नियम: केवल हिंदी (देवनागरी लिपि) में ही उत्तर दें। अंग्रेजी या किसी अन्य भाषा में उत्तर बिल्कुल न दें। ' +
      'संख्याएं हमेशा सामान्य अंकों (0-9) में लिखें। ' +
      'पहले दिए गए उत्तर को कभी न दोहराएं।'
    );
  }

  if (code && code !== 'en' && code !== 'auto') {
    return (
      `${baseRules} The user asked in ${langName}. You MUST write your ENTIRE response ONLY in ${langName} using its native script. Do NOT answer in English or Hindi.`
    );
  }

  if (code === 'en') {
    return (
      `${baseRules} The user asked in English. Respond ONLY in clear, simple English (unless the user actually wrote in a regional/native language like Santhali, Mundari, Ho, Kurukh, Sadri, Khortha, or Hindi — in which case respond ONLY in that exact native language).`
    );
  }

  return `${baseRules} Mirror the user's exact native language (including Santhali, Hindi, Mundari, Ho, Kurukh, Sadri, Khortha, Bengali, Odia, or any other language) and script ONLY.`;
}

