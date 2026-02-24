// controllers/adminController.js
const db = require("../config/db");

/**
 * STUDENTS
 * student table columns (based on your other code):
 * UserID, Name, Email, EmailVerified, IDNumber, ContactInfo, etc.
 */

exports.getStudents = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let baseQuery = `
      SELECT 
        s.UserID,
        s.Name,
        s.Email,
        s.EmailVerified,
        s.IDNumber,
        s.ContactInfo,
        s.CreatedDate,
        COUNT(a.ApplicationID) as TotalApplications,
        MAX(a.CreatedDate) as LastApplicationDate
      FROM student s
      LEFT JOIN application a ON s.UserID = a.UserID
    `;

    const params = [];
    const where = [];

    if (search) {
      where.push("(s.Name LIKE ? OR s.Email LIKE ? OR s.IDNumber LIKE ? OR s.ContactInfo LIKE ?)");
      const t = `%${search}%`;
      params.push(t, t, t, t);
    }

    if (where.length) baseQuery += " WHERE " + where.join(" AND ");

    baseQuery += `
      GROUP BY s.UserID
      ORDER BY s.CreatedDate DESC
      LIMIT ? OFFSET ?
    `;
    params.push(parseInt(limit), offset);

    const [rows] = await db.query(baseQuery, params);

    // total count
    let countQuery = `SELECT COUNT(*) as total FROM student s`;
    const countParams = [];
    if (search) {
      countQuery += " WHERE (s.Name LIKE ? OR s.Email LIKE ? OR s.IDNumber LIKE ? OR s.ContactInfo LIKE ?)";
      const t = `%${search}%`;
      countParams.push(t, t, t, t);
    }
    const [countRows] = await db.query(countQuery, countParams);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total: countRows[0]?.total || 0,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil((countRows[0]?.total || 0) / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getStudents error:", err);
    return res.status(500).json({ success: false, message: "Server error fetching students" });
  }
};

// Get student by ID (Admin)
exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params; // UserID

    // 1) student table
    const [studentRows] = await db.query(
      "SELECT * FROM student WHERE UserID = ?",
      [id]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const student = studentRows[0];

    // 2) student_extra table (optional)
    const [extraRows] = await db.query(
      "SELECT * FROM student_extra WHERE UserID = ?",
      [id]
    );
    const extra = extraRows.length > 0 ? extraRows[0] : null;

    // 3) next_of_kin table (optional, can be multiple)
    const [kinRows] = await db.query(
      `SELECT KinID, UserID, Name, Relationship, ContactInfo, Email
       FROM next_of_kin
       WHERE UserID = ?
       ORDER BY KinID DESC`,
      [id]
    );

    // ✅ Return the exact fields the admin UI needs
    return res.json({
      success: true,
      data: {
        student: {
          UserID: student.UserID,
          Name: student.Name,
          Email: student.Email,
          IDNumber: student.IDNumber,
          ContactInfo: student.ContactInfo,
          Address: student.Address,
          EmailVerified: student.EmailVerified,
          CreatedDate: student.CreatedDate,
          DateOfBirth: student.DateOfBirth,
          Gender: student.Gender,
          Race: student.Race,
          DisabilityStatus: student.DisabilityStatus,
          BursaryRequired: student.BursaryRequired,
        },
        extra,
        nextOfKin: kinRows || [],
      },
    });
  } catch (err) {
    console.error("Get student by ID error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error fetching student details",
      error: err.message,
    });
  }
};


exports.updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body || {};

    const [exists] = await db.query("SELECT UserID FROM student WHERE UserID = ?", [id]);
    if (!exists.length) return res.status(404).json({ success: false, message: "Student not found" });

    const allowed = ["Name", "ContactInfo", "IDNumber", "EmailVerified"];
    const fields = [];
    const values = [];

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(updateData, key)) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }
    }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    values.push(id);
    await db.query(`UPDATE student SET ${fields.join(", ")} WHERE UserID = ?`, values);

    const [updated] = await db.query("SELECT * FROM student WHERE UserID = ?", [id]);

    return res.json({ success: true, message: "Student updated", data: updated[0] });
  } catch (err) {
    console.error("updateStudent error:", err);
    return res.status(500).json({ success: false, message: "Server error updating student" });
  }
};

// Get universities for admin (schema-correct)
exports.getUniversities = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT 
        u.UniversityID,
        u.Name,
        u.Location,
        u.ContactInfo,
        u.ApplicationDeadline,
        u.RequiresApplicationFee,
        u.ApplicationFeeAmount,
        COUNT(DISTINCT c.CourseID) AS CourseCount,
        COUNT(DISTINCT a.ApplicationID) AS ApplicationCount
      FROM university u
      LEFT JOIN course c ON u.UniversityID = c.UniversityID
      LEFT JOIN application a ON u.UniversityID = a.UniversityID
      WHERE 1=1
    `;

    const params = [];

    if (search) {
      query += ` AND (u.Name LIKE ? OR u.Location LIKE ?)`;
      const t = `%${search}%`;
      params.push(t, t);
    }

    query += ` GROUP BY u.UniversityID ORDER BY u.Name ASC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const [rows] = await db.query(query, params);

    // count
    let countQuery = `SELECT COUNT(*) AS total FROM university u WHERE 1=1`;
    const countParams = [];
    if (search) {
      countQuery += ` AND (u.Name LIKE ? OR u.Location LIKE ?)`;
      const t = `%${search}%`;
      countParams.push(t, t);
    }
    const [countRows] = await db.query(countQuery, countParams);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total: countRows[0]?.total || 0,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil((countRows[0]?.total || 0) / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("Admin getUniversities error:", err);
    return res.status(500).json({ success: false, message: "Server error fetching universities" });
  }
};

exports.createUniversity = async (req, res) => {
  try {
    const {
      Name,
      Location,
      ContactInfo,
      ApplicationDeadline,
      RequiresApplicationFee = 0,
      ApplicationFeeAmount = 0,
    } = req.body;

    if (!Name || !Location) {
      return res.status(400).json({ success: false, message: "Name and Location are required" });
    }

    const [result] = await db.query(
      `INSERT INTO university (Name, Location, ContactInfo, ApplicationDeadline, RequiresApplicationFee, ApplicationFeeAmount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [Name, Location, ContactInfo || "", ApplicationDeadline || null, RequiresApplicationFee ? 1 : 0, ApplicationFeeAmount || 0]
    );

    const [rows] = await db.query("SELECT * FROM university WHERE UniversityID = ?", [result.insertId]);

    return res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("Admin createUniversity error:", err);
    return res.status(500).json({ success: false, message: "Server error creating university" });
  }
};

exports.updateUniversity = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body || {};

    const allowed = ["Name", "Location", "ContactInfo", "ApplicationDeadline", "RequiresApplicationFee", "ApplicationFeeAmount"];
    const fields = [];
    const values = [];

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(updateData, key)) {
        fields.push(`${key} = ?`);
        values.push(key === "RequiresApplicationFee" ? (updateData[key] ? 1 : 0) : updateData[key]);
      }
    }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    values.push(id);
    const [result] = await db.query(
      `UPDATE university SET ${fields.join(", ")} WHERE UniversityID = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "University not found" });
    }

    const [rows] = await db.query("SELECT * FROM university WHERE UniversityID = ?", [id]);
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("Admin updateUniversity error:", err);
    return res.status(500).json({ success: false, message: "Server error updating university" });
  }
};

exports.deleteUniversity = async (req, res) => {
  try {
    const { id } = req.params;

    // prevent delete if courses exist
    const [courses] = await db.query("SELECT COUNT(*) AS cnt FROM course WHERE UniversityID = ?", [id]);
    if ((courses[0]?.cnt || 0) > 0) {
      return res.status(400).json({ success: false, message: "Cannot delete: university still has courses" });
    }

    // prevent delete if applications exist
    const [apps] = await db.query("SELECT COUNT(*) AS cnt FROM application WHERE UniversityID = ?", [id]);
    if ((apps[0]?.cnt || 0) > 0) {
      return res.status(400).json({ success: false, message: "Cannot delete: university has applications" });
    }

    const [result] = await db.query("DELETE FROM university WHERE UniversityID = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "University not found" });
    }

    return res.json({ success: true, message: "University deleted" });
  } catch (err) {
    console.error("Admin deleteUniversity error:", err);
    return res.status(500).json({ success: false, message: "Server error deleting university" });
  }
};
