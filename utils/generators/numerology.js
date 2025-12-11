// utils/generators/numerology.js
// Advanced Numerology report generator
// Depends on: utils/templates/numerology_lifePath.json (created earlier)
// Usage: const { generateNumerology } = require("./numerology");
//        const report = await generateNumerology({ name:"Prateek Jain", dob:"1990-05-12", targetYear:2025 });

const fs = require("fs");
const path = require("path");
const dayjs = require("dayjs");

const LIFE_PATH_JSON = path.join(__dirname, "..", "templates", "numerology_lifePath.json");

// letter to number mapping (Pythagorean-like custom map used earlier)
const LETTER_MAP = {
  A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,I:9,
  J:1,K:2,L:3,M:4,N:5,O:6,P:7,Q:8,R:9,
  S:1,T:2,U:3,V:4,W:5,X:6,Y:7,Z:8
};

function safeReadLifePath() {
  try {
    if (fs.existsSync(LIFE_PATH_JSON)) {
      const raw = fs.readFileSync(LIFE_PATH_JSON, "utf8");
      return JSON.parse(raw);
    }
  } catch (e) {
    // ignore and fallback
  }
  return null;
}

function sanitizeName(name = "") {
  return (name || "").toUpperCase().replace(/[^A-Z\s]/g, "").trim();
}

// Reduce number but preserve master numbers 11,22,33
function reduceNumber(num) {
  if (num === null || num === undefined) return null;
  let n = Number(num);
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    const s = String(n).split("").reduce((a,b)=>a+Number(b),0);
    n = s;
  }
  return n;
}

// Sum digits helper
function sumDigitsOfNumber(num) {
  return String(num).split("").reduce((a,b)=>a+Number(b),0);
}

// Name number breakdown: total, vowels (soul), consonants (personality)
function nameNumbers(name="") {
  const s = sanitizeName(name);
  let total = 0;
  let lettersCount = 0;
  const vowels = [];
  for (const ch of s) {
    if (ch === " ") continue;
    const v = LETTER_MAP[ch] || 0;
    total += v;
    lettersCount++;
    if ("AEIOU".includes(ch)) vowels.push(ch);
  }
  let vowSum = 0;
  for (const v of vowels) vowSum += LETTER_MAP[v] || 0;
  const consSum = total - vowSum;
  return { total, vowSum, consSum, lettersCount, vowels, rawName: s };
}

// Compute life path from DOB: sum day + month + year digits (common approach)
// Accepts dob string ISO (YYYY-MM-DD) or Date object
function computeLifePathFromDOB(dob) {
  try {
    if (!dob) return null;
    const d = dayjs(dob);
    if (!d.isValid()) return null;
    // Common method: reduce day + month + year as full numbers then reduce
    const day = d.date();
    const month = d.month() + 1; // dayjs month is 0-indexed
    const year = d.year();
    const sum = sumDigitsOfNumber(day) + sumDigitsOfNumber(month) + sumDigitsOfNumber(year);
    return reduceNumber(sum);
  } catch (e) {
    return null;
  }
}

// Pinnacle & Challenge estimation (simple classical method using life path + birth numbers)
// We'll implement a commonly used simplified approach for demo
function computePinnaclesAndChallenges(dob) {
  const d = dayjs(dob);
  if (!d.isValid()) return { pinnacles: [], challenges: [] };

  // Pinnacles often use combinations of month/day/year grouped. We'll create 4 pinnacles:
  // P1 = reduce(day + month), P2 = reduce(month + year), P3 = reduce(day + year), P4 = reduce(day+month+year)
  const day = d.date(), month = d.month()+1, year = d.year();
  const p1 = reduceNumber(sumDigitsOfNumber(day) + sumDigitsOfNumber(month));
  const p2 = reduceNumber(sumDigitsOfNumber(month) + sumDigitsOfNumber(year));
  const p3 = reduceNumber(sumDigitsOfNumber(day) + sumDigitsOfNumber(year));
  const p4 = reduceNumber(sumDigitsOfNumber(day) + sumDigitsOfNumber(month) + sumDigitsOfNumber(year));
  // Challenges (paired with pinnacles) - simple construct: difference between components
  function challengeFor(a,b) {
    if (a == null || b == null) return null;
    const diff = Math.abs((a||0) - (b||0));
    return reduceNumber(diff === 0 ? a : diff);
  }
  const c1 = challengeFor(p1, p2);
  const c2 = challengeFor(p2, p3);
  const c3 = challengeFor(p3, p4);
  const c4 = challengeFor(p4, p1);
  return {
    pinnacles: [p1,p2,p3,p4].map(x=>x||null),
    challenges: [c1,c2,c3,c4].map(x=>x||null)
  };
}

// Personal Year (simple method): reduce (day + month + targetYear) then reduce
function computePersonalYear(dob, targetYear) {
  const d = dayjs(dob);
  if (!d.isValid()) return null;
  const day = d.date();
  const month = d.month() + 1;
  const sum = sumDigitsOfNumber(day) + sumDigitsOfNumber(month) + sumDigitsOfNumber(Number(targetYear));
  return reduceNumber(sum);
}

// Small interpretation helpers (feel free to expand templates externally)
function careerHintsForNumber(num, lifePathJson) {
  const entry = lifePathJson && lifePathJson[String(num)];
  if (entry && entry.career) return entry.career;
  // fallback quick map
  const map = {
    1:["Entrepreneurship","Leadership roles","Startups"],
    2:["Counseling","Diplomacy","Partnerships"],
    3:["Creative fields","Public speaking","Media"],
    4:["Engineering","Accounting","Administration"],
    5:["Travel industry","Sales","Media"],
    6:["Healthcare","Teaching","Counseling"],
    7:["Research","Science","Spirituality"],
    8:["Business","Finance","Law"],
    9:["Arts","Non-profit","Humanitarian work"],
    11:["Spiritual leadership","Inspiration work"],
    22:["Architecture of systems","Large-scale building"],
    33:["Spiritual teacher","Healing work"]
  };
  return map[num] || [];
}

function simpleMoneyAdvice(num) {
  if (!num) return "General financial mindfulness recommended.";
  if ([8].includes(num)) return "Strong money-making potential; focus on practical plans and discipline.";
  if ([1,4].includes(num)) return "Build structures and systems for long-term financial stability.";
  if ([5].includes(num)) return "Opportunities may come via change and networking—guard impulsive spending.";
  return "Balance ambition with patience; financial growth is likely with consistent effort.";
}

function loveHint(num, lifePathJson) {
  const entry = lifePathJson && lifePathJson[String(num)];
  if (entry && entry.love) return entry.love;
  if (!num) return "Focus on self-understanding to improve relationships.";
  if ([2,6,9].includes(num)) return "Relationship-focused energy; prioritize communication and empathy.";
  if ([1,8].includes(num)) return "Independence and leadership matter—seek a partner who supports your vision.";
  return "Cultivate openness and presence in relationship matters.";
}

// Build final detailed report
async function generateNumerology(input={}) {
  // input may contain: name, dob (YYYY-MM-DD), targetYear (for personal year)
  const lifePathJson = safeReadLifePath();
  const name = (input.name || "").trim();
  const dob = input.dob || null;
  const targetYear = input.targetYear || (new Date()).getFullYear();

  // Name analysis
  const nm = nameNumbers(name);
  const destiny = reduceNumber(nm.total || 0);
  const soul = reduceNumber(nm.vowSum || 0);
  const personality = reduceNumber(nm.consSum || 0);

  // Life path
  const lifePath = computeLifePathFromDOB(dob);

  // Pinnacles & challenges
  const { pinnacles, challenges } = computePinnaclesAndChallenges(dob);

  // Personal year
  const personalYear = computePersonalYear(dob, targetYear);

  // Suggested career / love / money
  const careerSuggestions = careerHintsForNumber(lifePath, lifePathJson);
  const loveSuggestion = loveHint(lifePath, lifePathJson);
  const moneyAdvice = simpleMoneyAdvice(lifePath);

  // Strengths/weaknesses from lifePath JSON
  const lifeEntry = lifePathJson && lifePathJson[String(lifePath)];
  const strengths = lifeEntry && lifeEntry.strengths ? lifeEntry.strengths : [];
  const weaknesses = lifeEntry && lifeEntry.weaknesses ? lifeEntry.weaknesses : [];
  const remedies = lifeEntry && lifeEntry.remedies ? lifeEntry.remedies : [];

  // Compose a richer narrative interpretation (small engine)
  function narrativeSection() {
    const lines = [];
    lines.push(`Life Path: ${lifePath || "Unknown"} — ${lifeEntry ? lifeEntry.title : "General"}.`);
    if (lifeEntry && lifeEntry.description) lines.push(lifeEntry.description);
    if (destiny) lines.push(`Destiny number (${destiny}) indicates themes: ${lifePathJson && lifePathJson[String(destiny)] ? (lifePathJson[String(destiny)].title || "") : ""}`);
    if (soul) lines.push(`Soul urge (${soul}) describes your inner yearnings; personality (${personality}) shapes your public expression.`);
    if (personalYear) lines.push(`Personal Year for ${targetYear}: ${personalYear} — focus for this year.`);
    return lines.join(" ");
  }

  // Small list of tactical suggestions
  const tactical = [];
  if (strengths && strengths.length) tactical.push(`Leverage strengths: ${strengths.join(", ")}.`);
  if (weaknesses && weaknesses.length) tactical.push(`Watch for: ${weaknesses.join(", ")}.`);
  if (remedies && remedies.length) tactical.push(`Remedies: ${remedies.join("; ")}.`);

  // Build final report object
  const report = {
    title: "Numerology Report (Detailed)",
    meta: {
      generatedAt: new Date().toISOString(),
      name: name || null,
      dob: dob || null,
      targetYear
    },
    numbers: {
      lifePath,
      destiny,
      soul,
      personality,
      rawNameTotal: nm.total,
      nameLettersCount: nm.lettersCount,
      pinnacles,
      challenges,
      personalYear
    },
    interpretations: {
      lifePathEntry: lifeEntry || null,
      destinyEntry: (lifePathJson && lifePathJson[String(destiny)]) || null,
      soulInterpretation: `Soul Urge (${soul || "N/A"}): core inner drives — ${soul ? "Introspective desires and deep calling." : "Not available."}`,
      personalityInterpretation: `Personality (${personality || "N/A"}): outer persona — ${personality ? "Public expression and first impressions." : "Not available."}`,
      pinnaclesChallenges: {
        pinnacles,
        challenges,
        summary: "Pinnacles show cyclical themes to develop; challenges point to lessons during those periods."
      },
      personalYear: `Personal Year ${personalYear}: Themes for the calendar year ${targetYear}.`
    },
    guidance: {
      career: careerSuggestions,
      love: loveSuggestion,
      money: moneyAdvice,
      strengths,
      weaknesses,
      remedies
    },
    narrative: narrativeSection(),
    tactical,
    note: "This report is an interpretive, systematized output for guidance and self-reflection. For deeply personal or professional guidance consult an experienced numerologist."
  };

  return report;
}

module.exports = { generateNumerology };
