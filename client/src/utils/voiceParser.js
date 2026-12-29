/**
 * voiceParser.js — Parses Marathi / Hindi / English speech transcripts
 * for the wholesale billing context.
 *
 * Pattern: [item name / alias] + [number] [optional unit]
 * Commands: cancel last | remove [item] | clear bill
 */

const NUMBER_WORDS = {
  shunya: 0, ek: 1, don: 2, dha: 2, tin: 3, char: 4, pach: 5,
  saha: 6, sat: 7, aath: 8, nau: 9, das: 10, akra: 11, bara: 12,
  tera: 13, choda: 14, pandhra: 15, sola: 16, satra: 17, athra: 18,
  unis: 19, vis: 20, ees: 20, tees: 30, chalees: 40, pann: 50, panas: 50,
  saath: 60, sattar: 70, assi: 80, nabbe: 90, shambhar: 100, sau: 100,
  do: 2, teen: 3, paanch: 5, chhe: 6, chha: 6, saat: 7,
  gyara: 11, pandrah: 15, satrah: 17, atharah: 18, unnis: 19, bees: 20,
  chalis: 40, pachas: 50,
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1000,
  half: 0.5, adha: 0.5, ardha: 0.5, aadhi: 0.5, paav: 0.25, quarter: 0.25,
  savva: 1.25, dhed: 1.5, aadhai: 1.5,
  '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9, '०': 0,
  'एक': 1, 'दोन': 2, 'तीन': 3, 'चार': 4, 'पाच': 5, 'सहा': 6, 'सात': 7, 'आठ': 8, 'नऊ': 9, 'दहा': 10,
  'अकरा': 11, 'बारा': 12, 'तेरा': 13, 'चौदा': 14, 'पंधरा': 15, 'सोळा': 16, 'सतरा': 17, 'अठरा': 18, 'एकोणीस': 19, 'वीस': 20,
  'तीस': 30, 'चाळीस': 40, 'पन्नास': 50, 'साठ': 60, 'सत्तर': 70, 'ऐंशी': 80, 'नव्वद': 90, 'शंभर': 100,
  'शून्य': 0, 'अर्धा': 0.5, 'पाव': 0.25, 'सव्वा': 1.25, 'दीड': 1.5, 'अडीच': 2.5,
  'दो': 2, 'पांच': 5, 'छह': 6, 'ग्यारह': 11, 'पंद्रह': 15, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20,
  'चालीस': 40, 'पचास': 50, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100,
  'आधा': 0.5, 'डेढ़': 1.5, 'ढाई': 2.5,
};

const UNIT_MAP = {
  kg: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg', keje: 'kg', keja: 'kg',
  gram: 'gram', grams: 'gram', graam: 'gram', gm: 'gram', g: 'gram',
  litre: 'litre', liter: 'litre', litres: 'litre', liters: 'litre', ltr: 'litre', lt: 'litre', litr: 'litre',
  dozen: 'dozen', duz: 'dozen', darjan: 'dozen', darja: 'dozen',
  piece: 'piece', pieces: 'piece', pis: 'piece', nag: 'piece', pc: 'piece', pcs: 'piece',
  box: 'box', boxes: 'box', peti: 'box', dabba: 'box',
  packet: 'packet', packets: 'packet', pakit: 'packet', pack: 'packet',
  bag: 'bag', bora: 'bag', bore: 'bag',
  tin: 'tin', tins: 'tin',
  'किलो': 'kg', 'ग्रॅम': 'gram', 'ग्राम': 'gram', 'लिटर': 'litre', 'डझन': 'dozen',
  'नग': 'piece', 'पेटी': 'box', 'पाकीट': 'packet', 'पोतं': 'bag', 'डबा': 'tin', 'बॅग': 'bag',
};

const COMMANDS = [
  {
    re: /^(cancel last|remove last|cancel last item|remove last item|mageel kaadh|shevatchya vastu kaadh|last cancel|magil baad kar|pichli hatao|last item hatao|मागचा रद्द कर|मागचा काढ|शेवटचा रद्द कर|आखिरी हटाओ|लास्ट कॅन्सल)$/i,
    type: 'remove_last',
  },
  {
    re: /^(clear bill|bill clear|navi bill|reset bill|sab hatao|bill reset|poori list hatao|saf kar|बिल क्लिअर|बिल साफ करा|संपूर्ण बिल रद्द करा|पूरा बिल हटाओ)$/i,
    type: 'clear_bill',
  },
  {
    re: /^(?:remove|kaadh|delete|hatao|baad kar|काढ|हटाओ|रद्द कर|डिलीट)\s+(.+)$/i,
    type: 'remove_item',
    group: 1,
  },
];

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function similarity(a, b) {
  if (a === b) return 1;
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

export function findMatches(name, items, threshold = 0.45) {
  const q = name.toLowerCase().trim();
  const map = new Map();

  for (const item of items) {
    let best = { score: 0, alias: item.canonical_name };
    const cn = item.canonical_name.toLowerCase();

    if (cn.includes(q) || q.includes(cn)) {
      const s = Math.max(similarity(q, cn), 0.7);
      if (s > best.score) best = { score: s, alias: item.canonical_name };
    } else {
      const s = similarity(q, cn);
      if (s > best.score) best = { score: s, alias: item.canonical_name };
    }

    for (const alias of item.aliases || []) {
      const a = alias.toLowerCase();
      let s;
      if (a === q) s = 1.0;
      else if (a.startsWith(q) || q.startsWith(a)) s = Math.max(similarity(q, a), 0.75);
      else if (a.includes(q) || q.includes(a)) s = Math.max(similarity(q, a), 0.65);
      else s = similarity(q, a);
      if (s > best.score) best = { score: s, alias };
    }

    if (best.score >= threshold) {
      map.set(item.item_id, { item, score: best.score, matchedAlias: best.alias });
    }
  }

  return [...map.values()].sort((a, b) => b.score - a.score);
}

function parseNumber(word) {
  const n = parseFloat(word);
  if (!isNaN(n)) return n;
  return NUMBER_WORDS[word.toLowerCase().trim()] ?? null;
}

export function convertToBase(qty, unit, item) {
  if (!unit || unit === item.base_unit) return qty;
  const conv = item.unit_conversions || {};
  if (conv[unit] !== undefined) return qty * Number(conv[unit]);
  if (unit === 'gram' && item.base_unit === 'kg') return qty / 1000;
  if (unit === 'kg' && item.base_unit === 'gram') return qty * 1000;
  if (unit === 'litre' && item.base_unit === 'litre') return qty;
  return qty;
}

export function parseTranscript(text, items) {
  const normalized = text.toLowerCase().trim().replace(/\s+/g, ' ');

  for (const cmd of COMMANDS) {
    const m = normalized.match(cmd.re);
    if (m) {
      return {
        type: cmd.type,
        targetName: cmd.group ? m[cmd.group].trim() : null,
        raw: text,
      };
    }
  }

  const tokens = normalized.split(' ');
  let qty = null;
  let qtyIdx = -1;

  for (let i = 0; i < tokens.length; i++) {
    const num = parseNumber(tokens[i]);
    if (num !== null) {
      qty = num;
      qtyIdx = i;
      break;
    }
    const numUnitMatch = tokens[i].match(/^(\d+(?:\.\d+)?)([a-zA-Z\u0900-\u097F]+)$/);
    if (numUnitMatch) {
      qty = parseFloat(numUnitMatch[1]);
      const maybeUnit = UNIT_MAP[numUnitMatch[2].toLowerCase()];
      if (maybeUnit) {
        tokens.splice(i, 1, numUnitMatch[1], numUnitMatch[2]);
      }
      qtyIdx = i;
      break;
    }
  }

  let unit = null;
  const nameTokens = [];

  for (let i = 0; i < tokens.length; i++) {
    if (i === qtyIdx) continue;
    if (qtyIdx !== -1 && i === qtyIdx + 1 && UNIT_MAP[tokens[i]]) {
      unit = UNIT_MAP[tokens[i]];
      continue;
    }
    if (!UNIT_MAP[tokens[i]]) {
      nameTokens.push(tokens[i]);
    } else if (!unit) {
      unit = UNIT_MAP[tokens[i]];
    }
  }

  const itemQuery = nameTokens.join(' ').trim();
  if (!itemQuery) {
    return { type: 'unrecognized', raw: text, reason: 'No item name detected' };
  }

  const matches = findMatches(itemQuery, items);
  if (matches.length === 0) {
    return { type: 'unmatched', raw: text, itemQuery, qty: qty || 1, unit };
  }

  const top = matches[0];
  const second = matches[1];
  const ambiguous = second && top.score < 0.88 && top.score - second.score < 0.12;

  return {
    type: ambiguous ? 'ambiguous' : 'add',
    raw: text,
    itemQuery,
    qty: qty ?? 1,
    unit,
    bestMatch: top,
    candidates: matches.slice(0, 3),
  };
}
