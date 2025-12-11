// utils/generators/compatibility.js
const { generateNumerology } = require("./numerology");
const { generateKundli } = require("./kundli");

async function generateCompatibility(a, b) {
  const numA = await generateNumerology(a);
  const numB = await generateNumerology(b);
  const kundA = await generateKundli(a);
  const kundB = await generateKundli(b);

  let score = 50;
  if (numA.numbers && numB.numbers && numA.numbers.lifePath === numB.numbers.lifePath) score += 10;
  if (kundA.positions && kundB.positions && kundA.positions.sun && kundB.positions.sun && kundA.positions.sun.sign === kundB.positions.sun.sign) score += 10;
  if (kundA.positions && kundB.positions && kundA.positions.moon && kundB.positions.moon && kundA.positions.moon.sign === kundB.positions.moon.sign) score += 10;

  if (score > 100) score = 100;

  return {
    title: "Compatibility Report",
    meta: { generatedAt: new Date().toISOString() },
    breakdown: { numerology: { a: numA.numbers, b: numB.numbers }, kundli: { a: kundA.positions, b: kundB.positions } },
    score,
    interpretation: score >= 75 ? "Very compatible" : score >= 55 ? "Moderately compatible" : "Low compatibility"
  };
}

module.exports = { generateCompatibility };
