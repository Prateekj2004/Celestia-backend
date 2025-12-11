// server.js
require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const paymentRoutes = require("./routes/payment");
const reportRoutes = require("./routes/report");

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: "1mb" }));

app.use("/api/payment", paymentRoutes);
app.use("/api/report", reportRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Stateless backend running on port ${PORT}`));
