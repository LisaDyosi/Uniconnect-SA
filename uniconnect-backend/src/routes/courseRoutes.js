const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const courseController = require("../controllers/courseController");

router.get("/universities", authenticateToken, courseController.getUniversities);
router.get("/universities/:universityId/courses", authenticateToken, courseController.getCoursesByUniversity);
router.get("/eligible-courses", authenticateToken, courseController.getEligibleCourses);

module.exports = router;
