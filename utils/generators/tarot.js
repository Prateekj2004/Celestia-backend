// utils/generators/tarot.js
// Robust tarot reading generator
// - Uses tarot_variations.json (preferred) and tarot_spreads.json (optional)
// - Defaults: supports both user-chosen spread or auto 3-card spread
// - Upright/Reversed: random 50/50 by default
// - Exports: generateTarot(input) -> Promise<reading>

const fs = require('fs');
const path = require('path');

const VARIATIONS_FILE = path.join(__dirname, '..', '..', 'data', 'tarot_variations.json');
const SPREADS_FILE = path.join(__dirname, '..', '..', 'data', 'tarot_spreads.json');

function safeReadJSON(filePath) {
  try {
    const txt = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(txt);
  } catch (e) {
    return null;
  }
}

// Load variations if available (prefer this)
const VARIATIONS = safeReadJSON(VARIATIONS_FILE);
const SPREADS_JSON = safeReadJSON(SPREADS_FILE);

// Build canonical deck list (78) from variations file if present, else fallback to classic minor/major listing
function buildDeckFromVariations() {
  if (!VARIATIONS) return null;
  // VARIATIONS may contain `variations` object keyed by card name (like "0 The Fool") or `cards` map
  const deck = new Set();
  if (VARIATIONS.variations && typeof VARIATIONS.variations === 'object') {
    Object.keys(VARIATIONS.variations).forEach(k => deck.add(k));
  }
  if (VARIATIONS.cards && typeof VARIATIONS.cards === 'object') {
    Object.keys(VARIATIONS.cards).forEach(k => deck.add(k));
  }
  if (deck.size === 0) return null;
  return Array.from(deck);
}

const BUILT_DECK = buildDeckFromVariations() || [
  // Minimal fallback (major arcana 22) — will still work if full deck unavailable
  '0 The Fool','I The Magician','II The High Priestess','III The Empress','IV The Emperor','V The Hierophant','VI The Lovers','VII The Chariot','VIII Strength','IX The Hermit','X Wheel of Fortune','XI Justice','XII The Hanged Man','XIII Death','XIV Temperance','XV The Devil','XVI The Tower','XVII The Star','XVIII The Moon','XIX The Sun','XX Judgement','XXI The World'
];

// Default spreads if tarot_spreads.json missing
const DEFAULT_SPREADS = {
  "three_card": {
    name: "Three Card (Past, Present, Future)",
    positions: ["Past","Present","Future"],
    description: "Simple and classic three-card spread: Past → Present → Future." 
  },
  "love_three": {
    name: "Love 3-Card (You, Partner, Outcome)",
    positions: ["You","Partner","Outcome"],
    description: "Focused on relationship dynamics." 
  },
  "career_three": {
    name: "Career 3-Card (Situation, Challenge, Advice)",
    positions: ["Situation","Challenge","Advice"],
    description: "Quick career snapshot." 
  },
  "celtic_cross": {
    name: "Celtic Cross (10 cards)",
    positions: ["Present","Challenge","Past","Future","Conscious Goal","Subconscious","Advice","External Influences","Hopes/Fears","Outcome"],
    description: "Traditional 10-card Celtic Cross spread." 
  }
};

const SPREADS = SPREADS_JSON && typeof SPREADS_JSON === 'object' ? Object.assign({}, DEFAULT_SPREADS, SPREADS_JSON) : DEFAULT_SPREADS;

function pickRandom(arr) { return arr[Math.floor(Math.random()*arr.length)]; }

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i=a.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}

function renderMeaningFromVariations(cardName, upright=true) {
  // Prefer VARIATIONS.variations if exists
  if (VARIATIONS) {
    // Variations object may use card names exactly as keys
    const varObj = VARIATIONS.variations || {};
    const keyExact = Object.keys(varObj).find(k => k.toLowerCase() === cardName.toLowerCase());
    if (keyExact) {
      const list = varObj[keyExact];
      if (Array.isArray(list) && list.length>0) return pickRandom(list);
    }
    // fallback: look into VARIATIONS.cards upright_base/reversed_base
    if (VARIATIONS.cards && VARIATIONS.cards[cardName]) {
      const cardData = VARIATIONS.cards[cardName];
      const base = upright ? (cardData.upright_base||cardData.base) : (cardData.reversed_base||cardData.base);
      if (base) return base;
    }
  }
  // final fallback: generic sentence
  return upright ? `${cardName}: a positive/active influence.` : `${cardName} (reversed): blocked or internalized energy.`;
}

function buildCardObject(cardName, chosenOrientation, variationId=null, rawText=null, position=null) {
  return {
    card: cardName,
    orientation: chosenOrientation, // 'upright' or 'reversed'
    variationId: variationId || null,
    meaning: rawText || renderMeaningFromVariations(cardName, chosenOrientation === 'upright'),
    position: position || null
  };
}

async function generateTarot(input = {}) {
  // input options:
  // - spreadName (string) optional
  // - numCards (number) optional (will be capped to spread length)
  // - uprightBias (0..1) optional (probability of upright; default 0.5)
  // - allowReversed boolean default true
  // - shuffleDeck boolean default true
  // - seedDeck array optional to override deck
  // - tone string optional (not used directly here; variations should cover tone)

  const spreadName = input.spreadName || null;
  const allowReversed = typeof input.allowReversed === 'boolean' ? input.allowReversed : true;
  const uprightBias = typeof input.uprightBias === 'number' ? Math.max(0, Math.min(1, input.uprightBias)) : 0.5;
  const shuffleDeck = typeof input.shuffleDeck === 'boolean' ? input.shuffleDeck : true;

  // Determine spread
  let chosenSpreadKey = spreadName && SPREADS[spreadName] ? spreadName : null;
  if (!chosenSpreadKey) {
    // if user provided a valid spreadName that's not found, try case-insensitive match
    if (spreadName) {
      const match = Object.keys(SPREADS).find(k => k.toLowerCase() === spreadName.toLowerCase());
      if (match) chosenSpreadKey = match;
    }
  }
  if (!chosenSpreadKey) {
    // default to three_card
    chosenSpreadKey = 'three_card';
  }
  const spreadDef = SPREADS[chosenSpreadKey];
  const positions = (Array.isArray(spreadDef.positions) && spreadDef.positions.length > 0) ? spreadDef.positions.slice() : [];

  // determine number of cards
  let num = typeof input.numCards === 'number' && input.numCards>0 ? Math.floor(input.numCards) : positions.length || 3;
  if (positions.length>0) num = Math.min(num, positions.length);
  if (num <= 0) num = Math.min(3, positions.length || 3);

  // build deck
  const deckSource = Array.isArray(input.seedDeck) && input.seedDeck.length>0 ? input.seedDeck.slice() : BUILT_DECK.slice();
  const deck = shuffleDeck ? shuffleArray(deckSource) : deckSource.slice();

  // draw without replacement
  const drawn = deck.slice(0, num);

  const cards = [];
  for (let i=0;i<drawn.length;i++) {
    const cardName = drawn[i];
    // decide orientation
    const isUpright = allowReversed ? (Math.random() < uprightBias) : true;
    const orientation = isUpright ? 'upright' : 'reversed';

    // attempt to fetch a variation id & text from VARIATIONS.variations
    let variationId = null;
    let text = null;
    if (VARIATIONS && VARIATIONS.variations) {
      const keyExact = Object.keys(VARIATIONS.variations).find(k => k.toLowerCase() === cardName.toLowerCase());
      const list = keyExact ? VARIATIONS.variations[keyExact] : null;
      if (Array.isArray(list) && list.length>0) {
        // choose one; include id as index if available
        const choiceIndex = Math.floor(Math.random()*list.length);
        text = list[choiceIndex];
        variationId = `${cardName.replace(/\s+/g,'_')}_${choiceIndex}`;
      }
    }
    if (!text) {
      // fallback to cards map or generic
      text = renderMeaningFromVariations(cardName, isUpright);
    }
    const pos = positions[i] || null;
    cards.push(buildCardObject(cardName, orientation, variationId, text, pos));
  }

  const reading = {
    title: spreadDef.name || 'Tarot Reading',
    spreadKey: chosenSpreadKey,
    spreadDescription: spreadDef.description || null,
    generatedAt: new Date().toISOString(),
    deckSize: BUILT_DECK.length,
    cards
  };

  return reading;
}

module.exports = { generateTarot, BUILT_DECK, SPREADS, VARIATIONS };
