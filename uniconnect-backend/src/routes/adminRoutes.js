// routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const authenticateToken = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/isAdmin");

// Import admin controller
const {
  getDashboardStats,
  getStudents,
  getStudentById,
  updateStudent,
  getUniversities,
  createUniversity,
  updateUniversity,
  deleteUniversity
} = require("../controllers/adminController");

// Import admin applications routes
const adminApplicationsRoutes = require("./adminApplicationsRoutes");

// All admin routes require authentication and admin privileges
router.use(authenticateToken);
router.use(isAdmin);

// Mount applications routes
router.use("/applications", adminApplicationsRoutes);

// // Dashboard routes
// router.get("/dashboard/stats", getDashboardStats);

// Student management routes
router.get("/students", getStudents);
router.get("/students/:id", getStudentById);
router.put("/students/:id", updateStudent);

// University management routes
router.get("/universities", getUniversities);
router.post("/universities", createUniversity);
router.put("/universities/:id", updateUniversity);
router.delete("/universities/:id", deleteUniversity);

module.exports = router;