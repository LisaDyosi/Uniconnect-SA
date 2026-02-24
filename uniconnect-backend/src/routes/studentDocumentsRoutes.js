const express = require("express");
const router = express.Router();
const authenticateToken = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

const {
  getMyDocuments,
  uploadMyDocument,
} = require("../controllers/studentDocumentsController");

router.use(authenticateToken);

router.get("/me", getMyDocuments);
router.post("/me/upload", upload.single("file"), uploadMyDocument);

module.exports = router;
