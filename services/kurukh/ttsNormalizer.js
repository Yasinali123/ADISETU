/**
 * Strict Kurukh TTS text normalizer for facebook/mms-tts-kru.
 * mms-tts-kru only supports ~63 Devanagari tokens and silently drops:
 *   - Arabic digits (0-9) and Devanagari digits (०-९)
 *   - Latin letters / English acronyms & units (kg, ml, NPK, DAP, etc.)
 *   - Danda (।) and most punctuation symbols
 */

const DEVANAGARI_DIGITS_MAP = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const ONES_WORDS = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सतासी', 'अठासी', 'नवासी',
  'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
];

function numberToDevanagariWords(rawNum) {
  const numStr = String(rawNum).replace(/[^0-9]/g, '');
  if (!numStr) return '';

  // Keep phone-like/long digit sequences spoken digit by digit
  if (numStr.length > 6) {
    return numStr.split('').map((d) => ONES_WORDS[Number(d)]).join(' ');
  }

  let n = parseInt(numStr, 10);
  if (Number.isNaN(n)) return '';
  if (n < 100) return ONES_WORDS[n];

  const parts = [];
  if (n >= 100000) {
    const lakh = Math.floor(n / 100000);
    parts.push(numberToDevanagariWords(lakh), 'लाख');
    n %= 100000;
  }
  if (n >= 1000) {
    const thousand = Math.floor(n / 1000);
    parts.push(numberToDevanagariWords(thousand), 'हजार');
    n %= 1000;
  }
  if (n >= 100) {
    const hundred = Math.floor(n / 100);
    parts.push(ONES_WORDS[hundred], 'सौ');
    n %= 100;
  }
  if (n > 0) {
    parts.push(ONES_WORDS[n]);
  }
  return parts.join(' ');
}

const ACRONYM_AND_UNIT_REPLACEMENTS = [
  // Common farming acronyms (uppercase/word-boundary)
  [/\bNPK\b/gi, 'एन पी के'],
  [/\bDAP\b/gi, 'डी ए पी'],
  [/\bMOP\b/gi, 'एम ओ पी'],
  [/\bSSP\b/gi, 'एस एस पी'],
  [/\bKVK\b/gi, 'के वी के'],
  [/\bPM[\s-]?KISAN\b/gi, 'पी एम किसान'],
  [/\bKCC\b/gi, 'के सी सी'],
  [/\bAI\b/gi, 'ए आई'],
  [/\bPH\b/gi, 'पी एच'],
  [/\bEC\b/gi, 'ई सी'],
  [/\bSG\b/gi, 'एस जी'],
  [/\bEC\b/gi, 'ई सी'],
  [/\bWP\b/gi, 'डब्ल्यू पी'],

  // Units (order longest first)
  [/\bml\s*\/\s*l\b/gi, 'मिलीलीटर प्रति लीटर'],
  [/\bgm?\s*\/\s*l\b/gi, 'ग्राम प्रति लीटर'],
  [/\bkg\s*\/\s*acre\b/gi, 'किलो प्रति एकड़'],
  [/\bkg\s*\/\s*ha\b/gi, 'किलो प्रति हेक्टेयर'],
  [/\bkm\s*\/\s*h\b/gi, 'किलोमीटर प्रति घंटा'],
  [/\bml\b/gi, 'मिलीलीटर'],
  [/\bliter?s?\b|\blitre?s?\b|\bL\b/g, 'लीटर'],
  [/\bkg\b/gi, 'किलो'],
  [/\bgm\b|\bgrams?\b|\bg\b/gi, 'ग्राम'],
  [/\bmm\b/gi, 'मिलीमीटर'],
  [/\bcm\b/gi, 'सेंटीमीटर'],
  [/\b°?\s*C\b/g, 'डिग्री सेल्सियस'],
  [/%/g, ' प्रतिशत '],
  [/₹/g, ' रुपये '],
];

/**
 * Sanitizes any Kurukh/mixed agricultural text into clean Devanagari tokens
 * compatible with facebook/mms-tts-kru.
 */
export function normalize_kurukh_for_tts(inputText = '') {
  if (!inputText) return '';

  let text = String(inputText);

  // 1. Normalize Devanagari digits to ASCII digits first for uniform conversion
  text = text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS_MAP[ch] ?? ch);

  // 2. Replace hyphens/slashes inside ratio patterns like "20-20-0" with spaces
  text = text.replace(/(\d+)\s*[-–—/]\s*(?=\d)/g, '$1 ');

  // 3. Expand acronyms and units into spoken Devanagari
  for (const [pattern, replacement] of ACRONYM_AND_UNIT_REPLACEMENTS) {
    text = text.replace(pattern, ` ${replacement} `);
  }

  // 4. Convert decimal numbers (e.g. 6.2 -> छह दशमलव दो)
  text = text.replace(/(\d+)\.(\d+)/g, (_m, intPart, decPart) => {
    const intWords = numberToDevanagariWords(intPart);
    const decWords = decPart.split('').map((d) => ONES_WORDS[Number(d)]).join(' ');
    return ` ${intWords} दशमलव ${decWords} `;
  });

  // 5. Convert remaining integers to spoken Devanagari words
  text = text.replace(/\d+/g, (match) => ` ${numberToDevanagariWords(match)} `);

  // 6. Replace Devanagari danda (।, ॥) and sentence punctuation with pauses (space)
  text = text.replace(/[।॥.,;:!?()[\]{}"'“”‘’/\\|_*#@~`^+=<>–—-]/g, ' ');

  // 7. Strip any remaining Latin/non-Devanagari symbols (keep Devanagari block U+0900-U+0963, U+0966-U+097F excluding danda U+0964/U+0965)
  text = text.replace(/[^\u0900-\u0963\u0970-\u097F\s]/g, ' ');

  // 8. Collapse whitespace
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

