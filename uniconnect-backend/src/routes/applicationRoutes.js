const express = require("express");
const {
  createApplication, 
  getApplicationsByStudent, 
  getAllApplications, 
//   createPaymentIntent, 
//   uploadProof
} = require("../controllers/applicationController");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/isAdmin");
const upload = require("../middleware/upload");
const applicationController = require("../controllers/applicationController");

// FIX: Add authenticateToken to student routes
router.post("/", authenticateToken, createApplication); // Added authenticateToken
router.get("/student/:id", authenticateToken, getApplicationsByStudent); // Added authenticateToken
router.get("/", authenticateToken, isAdmin, getAllApplications); // Added isAdmin for admin only
router.get("/my", authenticateToken, applicationController.getMyApplications);
router.get("/:id", authenticateToken, applicationController.getApplicationById);
router.post(
  "/:applicationId/proof-of-payment",
  authenticateToken,
  upload.single("file"),
  applicationController.uploadProofOfPayment
);

// router.post(
//   "/applications/:applicationId/proof-of-payment",
//   authMiddleware,
//   upload.single("file"),
//   applicationController.uploadProofOfPayment
// );

// router.post("/pay", authenticateToken, createPaymentIntent);
// router.put("/:applicationId/proof", authenticateToken, upload.single("proof"), uploadProof);

module.exports = router;