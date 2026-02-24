const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const studentController = require("../controllers/studentController");

// ✅ NEW: Combined profile endpoint (shows everything at once)
router.get("/complete-profile", authenticateToken, studentController.getCompleteProfile);

// Individual endpoints (keep for compatibility)
router.get("/profile", authenticateToken, studentController.getProfile);
router.put("/profile", authenticateToken, studentController.updateProfile);

router.get("/profile/extra", authenticateToken, studentController.getExtraProfile);
router.put("/profile/extra", authenticateToken, studentController.upsertExtraProfile);

router.get("/profile/documents", authenticateToken, studentController.getDocuments);
router.post(
  "/profile/documents",
  authenticateToken,
  upload.single("file"),
  studentController.uploadStudentDocument
);

module.exports = router;