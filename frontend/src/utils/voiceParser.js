/**
 * voiceParser.js — Parses Marathi / Hindi / English speech transcripts
 * for the wholesale billing context.
 *
 * Pattern: [item name / alias] + [number] [optional unit]
 * Commands: cancel last | remove [item] | clear bill
 */

// ── Number words ─────────────────────────────────────────────────────────────
const NUMBER_WORDS = {
  // Marathi
  'shunya':0,'ek':1,'don':2,'dha':2,'tin':3,'char':4,'pach':5,
  'saha':6,'sat':7,'aath':8,'nau':9,'das':10,'akra':11,'bara':12,
  'tera':13,'choda':14,'pandhra':15,'sola':16,'satra':17,'athra':18,
  'unis':19,'vis':20,'ees':20,'tees':30,'chalees':40,'pann':50,'panas':50,
  'saath':60,'sattar':70,'assi':80,'nabbe':90,'shambhar':100,'sau':100,
  // Hindi variants
  'do':2,'teen':3,'paanch':5,'chhe':6,'chha':6,'saat':7,
  'gyara':11,'pandrah':15,'satrah':17,'atharah':18,'unnis':19,'bees':20,
  'tees':30,'chalis':40,'pachas':50,'saath':60,'nabbe':90,
  // English
  'zero':0,'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,
  'seven':7,'eight':8,'nine':9,'ten':10,'eleven':11,'twelve':12,
  'thirteen':13,'fourteen':14,'fifteen':15,'sixteen':16,'seventeen':17,
  'eighteen':18,'nineteen':19,'twenty':20,'thirty':30,'forty':40,
  'fifty':50,'sixty':60,'seventy':70,'eighty':80,'ninety':90,
  'hundred':100,'thousand':1000,
  // Fractions / halves
  'half':0.5,'adha':0.5,'ardha':0.5,'aadhi':0.5,'paav':0.25,'quarter':0.25,
  'savva':1.25,'dhed':1.5,'aadhai':1.5,
  // Devanagari numerals and words
  '१':1, '२':2, '३':3, '४':4, '५':5, '६':6, '७':7, '८':8, '९':9, '०':0,
  'एक':1, 'दोन':2, 'तीन':3, 'चार':4, 'पाच':5, 'सहा':6, 'सात':7, 'आठ':8, 'नऊ':9, 'दहा':10,
  'अकरा':11, 'बारा':12, 'तेरा':13, 'चौदा':14, 'पंधरा':15, 'सोळा':16, 'सतरा':17, 'अठरा':18, 'एकोणीस':19, 'वीस':20,
  'तीस':30, 'चाळीस':40, 'पन्नास':50, 'साठ':60, 'सत्तर':70, 'ऐंशी':80, 'नव्वद':90, 'शंभर':100,
  'शून्य':0,
  'अर्धा':0.5, 'पाव':0.25, 'सव्वा':1.25, 'दीड':1.5, 'अडीच':2.5,
  // Hindi devanagari words
  'दो':2, 'पांच':5, 'छह':6, 'ग्यारह':11, 'पंद्रह':15, 'सत्रह':17, 'अठारह':18, 'उन्नीस':19, 'बीस':20,
  'चालीस':40, 'पचास':50, 'अस्सी':80, 'नब्बे':90, 'सौ':100,
  'आधा':0.5, 'डेढ़':1.5, 'ढाई':2.5
}

// ── Unit map ──────────────────────────────────────────────────────────────────
const UNIT_MAP = {
  'kg':      'kg', 'kilo':   'kg', 'kilos':   'kg', 'kilogram':'kg',
  'kilograms':'kg','keje':   'kg', 'keja':    'kg',
  'gram':    'gram','grams': 'gram','graam':  'gram','gm':'gram','g':'gram',
  'litre':   'litre','liter':'litre','litres':'litre','liters':'litre',
  'ltr':     'litre','lt':   'litre','litr':  'litre',
  'dozen':   'dozen','duz':  'dozen','darjan':'dozen','darja':'dozen',
  'piece':   'piece','pieces':'piece','pis':  'piece','nag':'piece',
  'pc':      'piece','pcs':  'piece',
  'box':     'box',  'boxes':'box',  'peti':  'box',  'dabba':'box',
  'packet':  'packet','packets':'packet','pakit':'packet','pack':'packet',
  'bag':     'bag',  'bora': 'bag',  'bore':  'bag',
  'tin':     'tin',  'tins': 'tin',
  // Devanagari units
  'किलो': 'kg', 'ग्रॅम': 'gram', 'ग्राम': 'gram', 'लिटर': 'litre', 'डझन': 'dozen', 
  'नग': 'piece', 'पेटी': 'box', 'पाकीट': 'packet', 'पोतं': 'bag', 'डबा': 'tin', 'बॅग': 'bag'
}

// ── Command patterns (Marathi + Hindi + English) ──────────────────────────────
const COMMANDS = [
  {
    re: /^(cancel last|remove last|cancel last item|remove last item|mageel kaadh|shevatchya vastu kaadh|last cancel|magil baad kar|pichli hatao|last item hatao|मागचा रद्द कर|मागचा काढ|शेवटचा रद्द कर|आखिरी हटाओ|लास्ट कॅन्सल)$/i,
    type: 'remove_last'
  },
  {
    re: /^(clear bill|bill clear|navi bill|reset bill|sab hatao|bill reset|poori list hatao|saf kar|बिल क्लिअर|बिल साफ करा|संपूर्ण बिल रद्द करा|पूरा बिल हटाओ)$/i,
    type: 'clear_bill'
  },
  {
    re: /^(?:remove|kaadh|delete|hatao|baad kar|काढ|हटाओ|रद्द कर|डिलीट)\s+(.+)$/i,
    type: 'remove_item', group: 1
  },
]

// ── Levenshtein similarity ────────────────────────────────────────────────────
function levenshtein(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0)
  )
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])
  return dp[m][n]
}

function similarity(a, b) {
  if (a === b) return 1
  const max = Math.max(a.length, b.length)
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max
}

// ── Best item match ───────────────────────────────────────────────────────────
function findMatches(name, items, threshold = 0.45) {
  const q   = name.toLowerCase().trim()
  const map = new Map()

  for (const item of items) {
    let best = { score: 0, alias: item.canonical_name }

    // Check if q is contained in canonical name or alias (substring boost)
    const cn = item.canonical_name.toLowerCase()
    if (cn.includes(q) || q.includes(cn)) {
      const s = Math.max(similarity(q, cn), 0.7)
      if (s > best.score) best = { score: s, alias: item.canonical_name }
    } else {
      const s = similarity(q, cn)
      if (s > best.score) best = { score: s, alias: item.canonical_name }
    }

    for (const alias of (item.aliases || [])) {
      const a = alias.toLowerCase()
      let s
      if (a === q)           s = 1.0
      else if (a.startsWith(q) || q.startsWith(a)) s = Math.max(similarity(q, a), 0.75)
      else if (a.includes(q) || q.includes(a))      s = Math.max(similarity(q, a), 0.65)
      else                                           s = similarity(q, a)
      if (s > best.score) best = { score: s, alias }
    }

    if (best.score >= threshold) {
      map.set(item.item_id, { item, score: best.score, matchedAlias: best.alias })
    }
  }

  return [...map.values()].sort((a, b) => b.score - a.score)
}

// ── Number parser ─────────────────────────────────────────────────────────────
function parseNumber(word) {
  const n = parseFloat(word)
  if (!isNaN(n)) return n
  const lower = word.toLowerCase().trim()
  return NUMBER_WORDS[lower] ?? null
}

// ── Unit conversion ───────────────────────────────────────────────────────────
function convertToBase(qty, unit, item) {
  if (!unit || unit === item.base_unit) return qty
  const conv = item.unit_conversions || {}
  if (conv[unit] !== undefined) return qty * conv[unit]
  // Standard fallbacks
  if (unit === 'gram'  && item.base_unit === 'kg')    return qty / 1000
  if (unit === 'kg'    && item.base_unit === 'gram')   return qty * 1000
  if (unit === 'litre' && item.base_unit === 'litre')  return qty
  return qty  // unknown unit — treat as base
}

// ── Main parser ───────────────────────────────────────────────────────────────
export function parseTranscript(text, items) {
  const normalized = text.toLowerCase().trim().replace(/\s+/g, ' ')

  // 1. Command check
  for (const cmd of COMMANDS) {
    const m = normalized.match(cmd.re)
    if (!m) continue
    if (cmd.type === 'remove_item') {
      const itemName  = m[cmd.group]
      const candidates = findMatches(itemName, items, 0.45)
      if (candidates.length > 0)
        return { type: 'command', command: 'remove_item', item: candidates[0].item, text: normalized }
    }
    return { type: 'command', command: cmd.type, text: normalized }
  }

  // 2. Parse item + qty + optional unit
  const words = normalized.split(' ')
  if (words.length < 2) return { type: 'discard', text: normalized, reason: 'too_short' }

  // Scan for numeric token (right to left, so last number wins)
  let qtyIdx  = -1
  let unitIdx = -1

  for (let i = words.length - 1; i >= 0; i--) {
    if (parseNumber(words[i]) !== null) { qtyIdx = i; break }
  }
  if (qtyIdx === -1) return { type: 'discard', text: normalized, reason: 'no_number' }

  // Unit immediately after qty index?
  if (qtyIdx + 1 < words.length && UNIT_MAP[words[qtyIdx + 1]]) {
    unitIdx = qtyIdx + 1
  }
  // Or unit immediately before qty?
  else if (qtyIdx > 0 && UNIT_MAP[words[qtyIdx - 1]]) {
    unitIdx = qtyIdx - 1
  }

  // Item words = everything before the first of (qtyIdx, unitIdx)
  const itemEnd  = unitIdx !== -1 ? Math.min(qtyIdx, unitIdx) : qtyIdx
  const itemWords = words.slice(0, itemEnd)
  if (itemWords.length === 0) return { type: 'discard', text: normalized, reason: 'no_item_name' }

  const parsedQty  = parseNumber(words[qtyIdx])
  const parsedUnit = unitIdx !== -1 ? UNIT_MAP[words[unitIdx]] : null
  const itemName   = itemWords.join(' ')

  // 3. Match item
  const candidates = findMatches(itemName, items, 0.45)
  if (candidates.length === 0)
    return { type: 'discard', text: normalized, reason: 'no_match', itemName }

  const top    = candidates[0]
  const second = candidates[1]
  const isAmbiguous = second && (top.score - second.score < 0.12)

  if (isAmbiguous) {
    return {
      type: 'ambiguous',
      candidates: candidates.slice(0, 3),
      qty: parsedQty,
      unit: parsedUnit,
      text: normalized,
      itemName,
    }
  }

  // Clear winner
  const item        = top.item
  const unit        = parsedUnit || item.base_unit
  const qtyInBase   = convertToBase(parsedQty, unit, item)

  return {
    type: 'match',
    item,
    qty: parsedQty,
    unit,
    qty_in_base_units: qtyInBase,
    rate: item.unit_rate,
    line_total: qtyInBase * item.unit_rate,
    text: normalized,
    matched_alias: top.matchedAlias,
    confidence: top.score,
  }
}
