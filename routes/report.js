const express = require("express");
const router = express.Router();

const { requireAuth, requireAccess } = require("../middleware/authToken");

// NEW upgraded report engines
const { generateNumerology } = require("../utils/generators/numerology");
const { generateKundli } = require("../utils/generators/kundli");
const { generateCompatibility } = require("../utils/generators/compatibility");

// NEW Tarot (full 78-card variations + spreads)
const { generateTarot } = require("../utils/generators/tarot");

// Existing
const { generateMoon } = require("../utils/generators/moon");
const { generateChakra } = require("../utils/generators/chakra");

// PDF renderer
const { renderPdfBuffer } = require("../utils/pdfRenderer");


// ---------------------------------------------------
// NUMEROLOGY
// ---------------------------------------------------
router.post(
  "/numerology",
  requireAuth,
  requireAccess("numerology"),
  async (req, res) => {
    try {
      const { name, dob, targetYear } = req.body;

      if (!name || !dob)
        return res.status(400).json({ ok: false, msg: "Name and DOB required." });

      const report = await generateNumerology({ name, dob, targetYear });
      const pdf = await renderPdfBuffer("Numerology Report", report);

      return res.json({
        ok: true,
        report,
        pdfBase64: pdf.toString("base64")
      });

    } catch (err) {
      console.error("NUMEROLOGY ERROR:", err);
      res.status(500).json({ ok: false, msg: "Server error" });
    }
  }
);


// ---------------------------------------------------
// KUNDLI REPORT
// ---------------------------------------------------
router.post(
  "/kundli",
  requireAuth,
  requireAccess("kundli"),
  async (req, res) => {
    try {
      if (!req.body.dob || !req.body.latitude || !req.body.longitude)
        return res.status(400).json({ ok:false, msg:"DOB + location required" });

      const report = await generateKundli(req.body);
      const pdf = await renderPdfBuffer("Kundli Report", report);

      return res.json({
        ok: true,
        report,
        pdfBase64: pdf.toString("base64")
      });

    } catch (err) {
      console.error("KUNDLI ERROR:", err);
      res.status(500).json({ ok:false, msg:"Server error" });
    }
  }
);


// ---------------------------------------------------
// COMPATIBILITY
// ---------------------------------------------------
router.post(
  "/compatibility",
  requireAuth,
  requireAccess("compatibility"),
  async (req, res) => {
    try {
      const { personA, personB } = req.body;

      if (!personA || !personB)
        return res.status(400).json({ ok:false, msg:"Both person objects required." });

      const report = await generateCompatibility(personA, personB);
      const pdf = await renderPdfBuffer("Compatibility Report", report);

      return res.json({
        ok: true,
        report,
        pdfBase64: pdf.toString("base64")
      });

    } catch (err) {
      console.error("COMPATIBILITY ERROR:", err);
      res.status(500).json({ ok:false, msg:"Server error" });
    }
  }
);


// ---------------------------------------------------
// TAROT
// ---------------------------------------------------
router.post(
  "/tarot",
  requireAuth,
  requireAccess("tarot"),
  async (req, res) => {
    try {
      const report = await generateTarot(req.body);
      const pdf = await renderPdfBuffer("Tarot Reading", report);

      return res.json({
        ok: true,
        report,
        pdfBase64: pdf.toString("base64")
      });

    } catch (err) {
      console.error("TAROT ERROR:", err);
      res.status(500).json({ ok:false, msg:"Server error" });
    }
  }
);


// ---------------------------------------------------
// MOON
// ---------------------------------------------------
router.post(
  "/moon",
  requireAuth,
  requireAccess("moon"),
  async (req, res) => {
    try {
      const report = await generateMoon(req.body);
      const pdf = await renderPdfBuffer("Moon Report", report);

      return res.json({
        ok: true,
        report,
        pdfBase64: pdf.toString("base64")
      });

    } catch (err) {
      console.error("MOON ERROR:", err);
      res.status(500).json({ ok:false, msg:"Server error" });
    }
  }
);


// ---------------------------------------------------
// CHAKRA
// ---------------------------------------------------
router.post(
  "/chakra",
  requireAuth,
  requireAccess("chakra"),
  async (req, res) => {
    try {
      const report = await generateChakra(req.body);
      const pdf = await renderPdfBuffer("Chakra Report", report);

      return res.json({
        ok: true,
        report,
        pdfBase64: pdf.toString("base64")
      });

    } catch (err) {
      console.error("CHAKRA ERROR:", err);
      res.status(500).json({ ok:false, msg:"Server error" });
    }
  }
);


module.exports = router;
