const db = require("../config/db");

// -----------------------------
// Normalization (English-only mapping)
// -----------------------------
const normalizeRequirementSubject = (s) => {
  // Requirements coming from MinRequirements (DB)
  // You said you only use "Mathematics" and "English" there.
  return String(s || "").trim().toLowerCase();
};

const normalizeStudentSubject = (s) => {
  // Student results coming from dropdown
  const x = String(s || "").trim().toLowerCase();

  // ✅ English-only mapping
  if (x === "english home language") return "english";
  if (x === "english first additional language") return "english";

  // Mathematics stays the same
  if (x === "mathematics") return "mathematics";

  // anything else stays as-is
  return x;
};

// -----------------------------
// Helper: parse requirement string like "Math:60, English:50"
// -----------------------------
const parseRequirements = (minReqText) => {
  if (!minReqText) return [];

  return String(minReqText)
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean)
    .map((pair) => {
      const [subjectRaw, minMarkRaw] = pair.split(":").map((x) => (x ? x.trim() : ""));
      const markNum = Number(minMarkRaw);

      return {
        subject: subjectRaw,
        minMark: Number.isFinite(markNum) ? markNum : null,
      };
    })
    .filter((x) => x.subject && x.minMark !== null);
};

// -----------------------------
// Controllers
// -----------------------------
exports.getUniversities = async (req, res) => {
  try {
    const [universities] = await db.query(
      `SELECT UniversityID, Name, Location, ContactInfo, ApplicationDeadline, RequiresApplicationFee, ApplicationFeeAmount
       FROM university
       ORDER BY Name ASC`
    );

    return res.json({ success: true, universities });
  } catch (err) {
    console.error("getUniversities error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getCoursesByUniversity = async (req, res) => {
  try {
    const { universityId } = req.params;

    const [courses] = await db.query(
      `SELECT CourseID, UniversityID, Name, Faculty, MinRequirements
       FROM course
       WHERE UniversityID = ?
       ORDER BY Name ASC`,
      [universityId]
    );

    return res.json({ success: true, courses });
  } catch (err) {
    console.error("getCoursesByUniversity error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getEligibleCourses = async (req, res) => {
  try {
    const userId = req.user.id; // must match authMiddleware (you use req.user.id)

    // Student results
    const [results] = await db.query(
      "SELECT Subject, Mark FROM result WHERE UserID = ?",
      [userId]
    );

    // If no results, return empty list (frontend will prompt to add results)
    if (!results || results.length === 0) {
      return res.json({ success: true, courses: [] });
    }

    // All courses + university info for UI
    const [courses] = await db.query(
      `SELECT 
          c.CourseID,
          c.Name AS CourseName,
          c.UniversityID,
          c.Faculty,
          c.MinRequirements,
          u.Name AS UniversityName,
          u.ApplicationDeadline,
          u.RequiresApplicationFee,
          u.ApplicationFeeAmount
       FROM course c
       JOIN university u ON c.UniversityID = u.UniversityID`
    );

    // Build lookup once (normalized subject -> mark)
    const studentMap = new Map();
    for (const r of results) {
      const key = normalizeStudentSubject(r.Subject);
      const value = Number(r.Mark);
      studentMap.set(key, value);
    }

    const eligibleCourses = courses.filter((course) => {
      const reqs = parseRequirements(course.MinRequirements);

      // If no requirements, consider eligible
      if (reqs.length === 0) return true;

      return reqs.every((reqItem) => {
        const requiredKey = normalizeRequirementSubject(reqItem.subject);
        const studentMark = studentMap.get(requiredKey);

        if (studentMark === undefined || Number.isNaN(studentMark)) return false;
        return studentMark >= reqItem.minMark;
      });
    });

    return res.json({ success: true, courses: eligibleCourses });
  } catch (err) {
    console.error("getEligibleCourses error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
