const express = require("express");
const { createPaymentIntent } = require("../controllers/paymentController");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/create-payment-intent", authenticateToken, createPaymentIntent);

module.exports = router;
