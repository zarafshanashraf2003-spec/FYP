const jwt = require("jsonwebtoken");
const User = require("../models/User");

const demoUserEmailsById = {
  "mock-user-1": "amna.javed@example.com",
  "mock-user-2": "abdul.rehman@example.com",
  "mock-user-3": "fatima.malik@example.com",
  "mock-user-4": "mohsin.riaz@example.com",
  "mock-user-5": "nadia.hassan@example.com",
  "mock-user-6": "tariq.mahmood@example.com",
  "mock-user-7": "ayesha.khan@example.com",
  "mock-user-8": "bilal.siddiqui@example.com",
  "mock-user-9": "doctor@example.com",
  "mock-user-10": "sara.malik@example.com",
  "mock-user-11": "nurse@example.com",
  "mock-user-12": "aliya.nurse@example.com",
  "mock-user-13": "admin@example.com",
};

const buildReqUser = (user) => ({
  userId: user._id,
  email: user.email,
  name: user.name,
  role: user.role,
});

const isStrictObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || ""));

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: "Invalid or expired token" });
    }

    try {
      const userId = decoded.userId;
      const demoEmail = demoUserEmailsById[userId];
      const user = isStrictObjectId(userId)
        ? await User.findById(userId).select("-password")
        : demoEmail
          ? await User.findOne({ email: demoEmail }).select("-password")
          : null;

      if (user) {
        req.user = buildReqUser(user);
        return next();
      }
      // User not found in DB but token is valid — use JWT-encoded values (mock mode)
      if (decoded.role) {
        req.user = { userId: decoded.userId, role: decoded.role };
        return next();
      }
      return res.status(404).json({ message: "User not found" });
    } catch {
      // DB unavailable — fall back to JWT-encoded role
      if (decoded.role) {
        req.user = { userId: decoded.userId, role: decoded.role };
        return next();
      }
      return res.status(500).json({ message: "Server error during authentication" });
    }
  });
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${roles.join(" or ")}`,
      });
    }
    next();
  };
};

const requireAdmin = authorizeRoles("admin");
const requireMedicalStaff = authorizeRoles("doctor", "nurse", "admin");
const requireCaregiverOrHigher = authorizeRoles("caregiver", "doctor", "nurse", "admin");

module.exports = {
  authenticateToken,
  authorizeRoles,
  requireAdmin,
  requireMedicalStaff,
  requireCaregiverOrHigher,
};
