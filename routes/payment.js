const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const router = express.Router();

const razor = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// STEP 1: CREATE ORDER (NO AUTH REQUIRED)
router.post("/create-order", async (req, res) => {
  try {
    const { amountPaise } = req.body;

    const order = await razor.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `rcpt_${Date.now()}`
    });

    return res.json({ ok: true, order });

  } catch (error) {
    console.log(error);
    res.status(500).json({ ok:false, msg:"Server error" });
  }
});

// STEP 2: VERIFY PAYMENT (NO AUTH)
router.post("/verify", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const verifySig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (verifySig !== razorpay_signature)
      return res.status(400).json({ ok:false, msg:"Invalid signature" });

    // Unlock ALL premium features for 30 days
    const features = {
      numerology: true,
      kundli: true,
      tarot: true,
      compatibility: true,
      moon: true,
      chakra: true
    };

    const premiumUntil = Date.now() + 30 * 24 * 60 * 60 * 1000;

    const token = jwt.sign(
      {
        id: "guest_" + Date.now(),
        features,
        premiumUntil
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    return res.json({
      ok: true,
      msg: "Payment verified",
      token,
      features,
      premiumUntil
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ ok:false, msg:"Server error" });
  }
});

module.exports = router;
