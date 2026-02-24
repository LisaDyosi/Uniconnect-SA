const express = require("express");
const router = express.Router();
const authenticateToken = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/isAdmin");

const {
  getAllApplications,
  getApplicationById,
  updateApplicationStatus,
  addAdminNotes,
  bulkUpdateApplications,
  getApplicationStats,
  getApplicationLogs,
  exportApplications,
  getApplicationDocuments // ✅ NEW
} = require("../controllers/adminApplicationsController");

router.use(authenticateToken);
router.use(isAdmin);

router.get("/", getAllApplications);

// ✅ NEW: must be BEFORE "/:id" routes are okay, but this one is explicit so it's safe
router.get("/:id/documents", getApplicationDocuments);

router.get("/:id", getApplicationById);
router.put("/:id/status", updateApplicationStatus);
router.post("/:id/notes", addAdminNotes);
router.put("/bulk/status", bulkUpdateApplications);
router.get("/stats/overview", getApplicationStats);
router.get("/:id/logs", getApplicationLogs);
router.get("/export/data", exportApplications);

module.exports = router;
