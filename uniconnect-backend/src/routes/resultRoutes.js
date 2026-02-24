const express = require("express");
const router = express.Router();

// CORRECT: authMiddleware exports the function directly
const authenticateToken = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const resultController = require("../controllers/resultController");

// ✅ Routes
router.get("/", authenticateToken, resultController.getResults);
router.post("/", authenticateToken, resultController.addResult);
router.put("/:id", authenticateToken, resultController.updateResult);
router.delete("/:id", authenticateToken, resultController.deleteResult);
router.post(
  "/upload",
  authenticateToken,
  upload.single("file"),
  resultController.uploadMatricCertificate
);

module.exports = router;