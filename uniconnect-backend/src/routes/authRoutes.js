const express = require("express");
const { 
  register, 
  verifyEmail, 
  login, 
  forgotPassword, 
  resetPassword,
  resendVerification 
} = require("../controllers/authController");
const { body, validationResult } = require("express-validator");

const router = express.Router();

// Validation middleware
const validateRegistration = [
  body("name").notEmpty().trim().withMessage("Name is required"),
  body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("idNumber").notEmpty().trim().withMessage("ID Number is required"),
  body("contactInfo").notEmpty().trim().withMessage("Contact information is required"),
];

const validateLogin = [
  body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

// Routes
router.post("/register", validateRegistration, (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      errors: errors.array() 
    });
  }
  next();
}, register);

router.post("/login", validateLogin, (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      errors: errors.array() 
    });
  }
  next();
}, login);

router.get("/verify/:token", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Health check endpoint
router.get("/health", (req, res) => {
  res.json({ 
    success: true, 
    message: "Auth API is running",
    timestamp: new Date().toISOString()
  });
});

module.exports = router;