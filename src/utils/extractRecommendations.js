/**
 * Extracts recommended medicines, fungicides, pesticides, organic sprays,
 * and fertilizers mentioned in AdiSetu AI Advisory or Crop Scanner output.
 * Also provides clean downloadable (.txt) and WhatsApp-shareable formatters.
 */

const INPUT_CATALOG = [
  // Fertilizers & Nutrients
  { key: 'urea', category: 'fertilizer', name: 'Urea (यूरिया)', patterns: [/\burea\b/i, /यूरिया/i] },
  { key: 'dap', category: 'fertilizer', name: 'DAP (डीएपी)', patterns: [/\bdap\b/i, /डीएपी/i, /डाइअमोनियम/i] },
  { key: 'npk', category: 'fertilizer', name: 'NPK Fertilizer (एनपीके)', patterns: [/\bnpk\b/i, /एनपीके/i] },
  { key: 'mop', category: 'fertilizer', name: 'Potash / MOP (पोटाश)', patterns: [/\bpotash\b/i, /\bmop\b/i, /पोटाश/i] },
  { key: 'ssp', category: 'fertilizer', name: 'SSP (सिंगल सुपर फॉस्फेट)', patterns: [/\bssp\b/i, /सिंगल सुपर फॉस्फेट/i] },
  { key: 'zinc', category: 'fertilizer', name: 'Zinc Sulphate (ज़िंक सल्फेट)', patterns: [/\bzinc\s*(?:sulphate|sulfate)?\b/i, /ज़िंक/i, /जिंक/i] },
  { key: 'boron', category: 'fertilizer', name: 'Boron (बोरॉन)', patterns: [/\bboron\b/i, /बोरॉन/i] },
  { key: 'vermicompost', category: 'fertilizer', name: 'Vermicompost (वर्मीकम्पोस्ट)', patterns: [/\bvermicompost\b/i, /वर्मीकम्पोस्ट/i, /केंचुआ खाद/i] },
  { key: 'compost', category: 'fertilizer', name: 'Organic Compost / FYM (जैविक खाद)', patterns: [/\bcompost\b/i, /\bfym\b/i, /जैविक खाद/i, /गोबर खाद/i] },
  { key: 'azotobacter', category: 'fertilizer', name: 'Azotobacter Bio-fertilizer', patterns: [/\bazotobacter\b/i, /एज़ोटोबैक्टर/i, /एजोटोबैक्टर/i] },
  { key: 'rhizobium', category: 'fertilizer', name: 'Rhizobium Bio-fertilizer', patterns: [/\brhizobium\b/i, /राइजोबियम/i] },
  { key: 'lime', category: 'fertilizer', name: 'Agricultural Lime (चूना)', patterns: [/\blime\b/i, /चूना/i] },

  // Medicines, Fungicides, Pesticides & Organic Sprays
  { key: 'neem_oil', category: 'medicine', name: 'Neem Oil (नीम तेल)', patterns: [/\bneem\s*oil\b/i, /नीम\s*तेल/i, /नीम\s*का\s*तेल/i, /ᱱᱤᱢ\s*ᱥᱩᱱᱩᱢ/i] },
  { key: 'nske', category: 'medicine', name: 'Neem Seed Kernel Extract / Neem Cake', patterns: [/\bnske\b/i, /neem\s*cake/i, /नीम\s*खली/i, /नीम\s*की\s*खली/i] },
  { key: 'copper_oxychloride', category: 'medicine', name: 'Copper Oxychloride (कॉपर ऑक्सीक्लोराइड)', patterns: [/copper\s*oxychloride/i, /कॉपर\s*ऑक्सीक्लोराइड/i] },
  { key: 'mancozeb', category: 'medicine', name: 'Mancozeb (मैन्कोजेब)', patterns: [/\bmancozeb\b/i, /मैन्कोजेब/i, /मैनकोजेब/i] },
  { key: 'carbendazim', category: 'medicine', name: 'Carbendazim (कार्बेन्डाजिम)', patterns: [/\bcarbendazim\b/i, /कार्बेन्डाजिम/i] },
  { key: 'hexaconazole', category: 'medicine', name: 'Hexaconazole 5% EC', patterns: [/\bhexaconazole\b/i, /हेक्साकोनाज़ोल/i, /हेक्साकोनाजोल/i] },
  { key: 'propiconazole', category: 'medicine', name: 'Propiconazole', patterns: [/\bpropiconazole\b/i, /प्रोपीकोनाजोल/i] },
  { key: 'validamycin', category: 'medicine', name: 'Validamycin 3% L', patterns: [/\bvalidamycin\b/i, /वैलिडामायसिन/i] },
  { key: 'trichoderma', category: 'medicine', name: 'Trichoderma viride (ट्राइकोडर्मा)', patterns: [/\btrichoderma\b/i, /ट्राइकोडर्मा/i] },
  { key: 'pseudomonas', category: 'medicine', name: 'Pseudomonas fluorescens', patterns: [/\bpseudomonas\b/i, /स्यूडोमोनास/i] },
  { key: 'imidacloprid', category: 'medicine', name: 'Imidacloprid (इमिडाक्लोप्रिड)', patterns: [/\bimidacloprid\b/i, /इमिडाक्लोप्रिड/i] },
  { key: 'emamectin', category: 'medicine', name: 'Emamectin Benzoate 5% SG', patterns: [/emamectin/i, /इमामेक्टिन/i] },
  { key: 'chlorpyrifos', category: 'medicine', name: 'Chlorpyrifos', patterns: [/chlorpyrifos/i, /क्लोरपायरीफॉस/i] },
  { key: 'spinosad', category: 'medicine', name: 'Spinosad', patterns: [/\bspinosad\b/i, /स्पिनोसेड/i] },
  { key: 'chlorantraniliprole', category: 'medicine', name: 'Chlorantraniliprole (Coragen)', patterns: [/chlorantraniliprole/i, /\bcoragen\b/i, /कोराजन/i] },
  { key: 'bordeaux', category: 'medicine', name: 'Bordeaux Mixture (बोर्डो मिश्रण)', patterns: [/bordeaux/i, /बोर्डो/i] },
  { key: 'fungicide', category: 'medicine', name: 'Fungicide Spray (फफूंदनाशक)', patterns: [/\bfungicide\b/i, /फफूंदनाशक/i, /फंगीसाइड/i] },
  { key: 'insecticide', category: 'medicine', name: 'Insecticide / Pesticide (कीटनाशक)', patterns: [/\binsecticide\b/i, /\bpesticide\b/i, /कीटनाशक/i] },
];

/**
 * Extracts structured recommended medicines & fertilizers from AI text.
 */
export function extractRecommendations(text = '') {
  const input = String(text || '').trim();
  if (!input) return [];

  const found = [];
  const seen = new Set();

  for (const item of INPUT_CATALOG) {
    if (seen.has(item.key)) continue;
    const matched = item.patterns.some((re) => re.test(input));
    if (matched) {
      // Skip generic fallback if a specific fungicide/insecticide is already found
      if (item.key === 'fungicide' && found.some((f) => ['copper_oxychloride', 'mancozeb', 'carbendazim', 'hexaconazole', 'propiconazole', 'validamycin', 'trichoderma'].includes(f.key))) {
        continue;
      }
      if (item.key === 'insecticide' && found.some((f) => ['neem_oil', 'nske', 'imidacloprid', 'emamectin', 'chlorpyrifos', 'spinosad', 'chlorantraniliprole'].includes(f.key))) {
        continue;
      }
      seen.add(item.key);
      // Try to extract short dosage hint near mention (e.g., "5 ml/L", "25 kg")
      const dosageMatch = input.match(/\b(\d+(?:\.\d+)?\s*(?:ml|g|gm|kg|ग्राम|मिलीलीटर|किग्रा|लीटर)(?:\s*\/\s*(?:L|liter|litre|acre|लीटर|एकड़))?)/i);
      found.push({
        key: item.key,
        name: item.name,
        category: item.category,
        dosageHint: dosageMatch ? dosageMatch[1] : '',
        note: input.slice(0, 180) + (input.length > 180 ? '...' : ''),
      });
    }
  }

  return found;
}

/**
 * Downloads a clean, printable shopping/reference list (.txt) for the farmer.
 */
export function downloadAdviceList(items = [], meta = {}) {
  if (!Array.isArray(items) || items.length === 0) return;

  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const location = meta.location || 'Jharkhand';
  const crop = meta.crop || 'Farm Crop';

  const meds = items.filter((i) => i.category === 'medicine');
  const ferts = items.filter((i) => i.category === 'fertilizer');

  const lines = [
    '================================================',
    'ADISETU — Recommended Medicines & Fertilizers',
    '================================================',
    `Date     : ${dateStr}`,
    `Location : ${location}`,
    `Crop     : ${crop}`,
    '',
  ];

  if (meds.length > 0) {
    lines.push('--- MEDICINES / SPRAYS / FUNGICIDES ---');
    meds.forEach((m, idx) => {
      lines.push(`${idx + 1}. ${m.name}${m.dosageHint ? ` (Ref dose: ${m.dosageHint})` : ''}`);
      if (m.note) lines.push(`   Note: ${m.note}`);
    });
    lines.push('');
  }

  if (ferts.length > 0) {
    lines.push('--- FERTILIZERS / NUTRIENTS ---');
    ferts.forEach((f, idx) => {
      lines.push(`${idx + 1}. ${f.name}${f.dosageHint ? ` (Ref dose: ${f.dosageHint})` : ''}`);
      if (f.note) lines.push(`   Note: ${f.note}`);
    });
    lines.push('');
  }

  lines.push('------------------------------------------------');
  lines.push('Always verify dosage with your local Krishi');
  lines.push('Vigyan Kendra (KVK) helpline: 1800-180-1551');
  lines.push('================================================');

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `adisetu-medicine-fertilizer-list-${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Formats list for sharing via WhatsApp.
 */
export function buildWhatsAppListText(items = [], meta = {}) {
  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.category === 'medicine' ? '[Medicine]' : '[Fertilizer]'} ${item.name}${
        item.dosageHint ? ` — ${item.dosageHint}` : ''
      }`
  );
  return `🌾 ADISETU Medicine & Fertilizer List (${meta.location || 'Jharkhand'})\n${lines.join(
    '\n'
  )}\n\nKVK Helpline: 1800-180-1551`;
}
