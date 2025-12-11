const PDFDocument = require("pdfkit");

function renderPdfBuffer(title, jsonReport) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 40
      });

      const chunks = [];
      doc.on("data", c => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));

      // =========================================
      //  COVER PAGE
      // =========================================
      doc.fontSize(32)
        .fillColor("#111")
        .text(title, { align: "center" })
        .moveDown(2);

      // User info (if present)
      if (jsonReport.meta) {
        doc.fontSize(18).fillColor("#444").text("Prepared For:", { align: "center" });
        doc.moveDown(0.5);

        if (jsonReport.meta.name) {
          doc.fontSize(22)
            .fillColor("#000")
            .text(jsonReport.meta.name, { align: "center" })
            .moveDown(1);
        }

        doc.fontSize(12).fillColor("#333");

        if (jsonReport.meta.dob) doc.text(`Date of Birth: ${jsonReport.meta.dob}`, { align: "center" });
        if (jsonReport.meta.time) doc.text(`Time of Birth: ${jsonReport.meta.time}`, { align: "center" });
        if (jsonReport.meta.lat && jsonReport.meta.lon)
          doc.text(`Location: ${jsonReport.meta.lat}, ${jsonReport.meta.lon}`, { align: "center" });

        doc.moveDown(2);
      }

      // Generation timestamp
      doc.fontSize(12)
        .fillColor("#666")
        .text(`Generated on: ${new Date().toDateString()}`, { align: "center" })
        .moveDown(5);

      // Page Break
      doc.addPage();

      // =========================================
      // SECTION HANDLERS
      // =========================================

      function sectionHeader(text) {
        doc.addPage();
        doc.fontSize(22)
          .fillColor("#222")
          .text(text, { underline: true });
        doc.moveDown(0.8);
      }

      function renderObject(obj, indent = 0) {
        Object.keys(obj).forEach(key => {
          const val = obj[key];

          doc.fontSize(14)
            .fillColor("#333")
            .text(`${" ".repeat(indent)}• ${key}:`);

          if (typeof val === "string") {
            doc.fontSize(11)
              .fillColor("#000")
              .text(`${" ".repeat(indent + 4)}${val}`)
              .moveDown(0.5);
          } else if (Array.isArray(val)) {
            val.forEach(item => {
              doc.fontSize(11)
                .text(`${" ".repeat(indent + 6)}- ${typeof item === "object" ? JSON.stringify(item) : item}`);
            });
            doc.moveDown();
          } else if (typeof val === "object") {
            renderObject(val, indent + 4);
          }
        });
      }

      // Sections to print
      const sections = [
        { key: "meta", label: "Meta Information" },
        { key: "positions", label: "Planetary Positions" },
        { key: "ascendant", label: "Ascendant" },
        { key: "interpretation", label: "Interpretation" },
        { key: "breakdown", label: "Breakdown" },
        { key: "spread", label: "Tarot Spread" },
        { key: "summary", label: "Summary" },
        { key: "analysis", label: "Analysis" },
        { key: "finalNotes", label: "Final Notes" }
      ];

      sections.forEach(sec => {
        if (jsonReport[sec.key]) {
          sectionHeader(sec.label);
          renderObject(jsonReport[sec.key]);
        }
      });

      // Final Raw JSON (debug)
      sectionHeader("Raw Report (Debug Section)");
      doc.fontSize(8)
        .fillColor("#000")
        .text(JSON.stringify(jsonReport, null, 2));

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { renderPdfBuffer };
