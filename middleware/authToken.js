const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ ok:false, msg:"Missing token" });

  const token = auth.replace("Bearer ", "");
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    req.user = user; // contains features, premiumUntil
    next();
  } catch (err) {
    return res.status(401).json({ ok:false, msg:"Invalid or expired token" });
  }
}

function requireAccess(feature) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ ok:false, msg:"Not authenticated" });

    const now = Date.now();
    const hasPremium = req.user.premiumUntil && req.user.premiumUntil > now;

    const hasFeatureFlag = feature === "any"
      ? true
      : req.user.features && req.user.features[feature];

    if (hasPremium || hasFeatureFlag) return next();

    return res.status(403).json({ ok:false, msg:"Feature locked, buy premium." });
  };
}

module.exports = { requireAuth, requireAccess };
