// controllers/adminApplicationsController.js
const db = require("../config/db");
const { sendEmail } = require("../utils/sendEmail");


/**
 * Helper: map rows to a consistent shape for frontend
 */
const normalizeAppRow = (r) => ({
  ApplicationID: r.ApplicationID,
  UserID: r.UserID,
  UniversityID: r.UniversityID,
  CourseID: r.CourseID,
  Status: r.Status,
  CreatedDate: r.CreatedDate,
  UpdatedDate: r.UpdatedDate,
  IsComplete: r.IsComplete,
  PaymentCompleted: r.PaymentCompleted,
  ProofOfPaymentPath: r.ProofOfPaymentPath,
  ProofOfPaymentUploadedAt: r.ProofOfPaymentUploadedAt,
  StudyMode: r.StudyMode,
  StudyPeriod: r.StudyPeriod,
  Campus: r.Campus,

  // joins
  StudentName: r.StudentName,
  StudentEmail: r.StudentEmail,
  IDNumber: r.IDNumber,
  ContactInfo: r.StudentContactInfo,

  UniversityName: r.UniversityName,
  UniversityLocation: r.UniversityLocation,
  UniversityContactInfo: r.UniversityContactInfo,
  ApplicationDeadline: r.ApplicationDeadline,
  RequiresApplicationFee: r.RequiresApplicationFee,
  ApplicationFeeAmount: r.ApplicationFeeAmount,

  CourseName: r.CourseName,
  Faculty: r.Faculty,
  MinRequirements: r.MinRequirements,
});

exports.getAllApplications = async (req, res) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const p = parseInt(page);
    const l = parseInt(limit);
    const offset = (p - 1) * l;

    let query = `
      SELECT
        a.ApplicationID,
        a.UserID,
        a.UniversityID,
        a.CourseID,
        a.Status,
        a.CreatedDate,
        a.UpdatedDate,
        a.IsComplete,
        a.PaymentCompleted,
        a.ProofOfPaymentPath,
        a.ProofOfPaymentUploadedAt,
        a.StudyMode,
        a.StudyPeriod,
        a.Campus,

        s.Name AS StudentName,
        s.Email AS StudentEmail,
        s.IDNumber,
        s.ContactInfo AS StudentContactInfo,

        u.Name AS UniversityName,
        u.Location AS UniversityLocation,
        u.ContactInfo AS UniversityContactInfo,
        u.ApplicationDeadline,
        u.RequiresApplicationFee,
        u.ApplicationFeeAmount,

        c.Name AS CourseName,
        c.Faculty,
        c.MinRequirements

      FROM application a
      JOIN student s ON a.UserID = s.UserID
      JOIN university u ON a.UniversityID = u.UniversityID
      JOIN course c ON a.CourseID = c.CourseID
      WHERE 1=1
    `;

    const params = [];

    if (status) {
      query += ` AND a.Status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (s.Name LIKE ? OR s.Email LIKE ? OR s.IDNumber LIKE ? OR u.Name LIKE ? OR c.Name LIKE ?)`;
      const t = `%${search}%`;
      params.push(t, t, t, t, t);
    }

    query += ` ORDER BY a.CreatedDate DESC LIMIT ? OFFSET ?`;
    params.push(l, offset);

    const [rows] = await db.query(query, params);

    // total count
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM application a
      JOIN student s ON a.UserID = s.UserID
      JOIN university u ON a.UniversityID = u.UniversityID
      JOIN course c ON a.CourseID = c.CourseID
      WHERE 1=1
    `;
    const countParams = [];

    if (status) {
      countQuery += ` AND a.Status = ?`;
      countParams.push(status);
    }

    if (search) {
      countQuery += ` AND (s.Name LIKE ? OR s.Email LIKE ? OR s.IDNumber LIKE ? OR u.Name LIKE ? OR c.Name LIKE ?)`;
      const t = `%${search}%`;
      countParams.push(t, t, t, t, t);
    }

    const [countRows] = await db.query(countQuery, countParams);

    return res.json({
      success: true,
      applications: rows.map(normalizeAppRow),
      pagination: {
        page: p,
        limit: l,
        total: countRows[0]?.total || 0,
        pages: Math.ceil((countRows[0]?.total || 0) / l),
      },
    });
  } catch (error) {
    console.error("Admin getAllApplications error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch applications" });
  }
};

exports.getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `
      SELECT
        a.ApplicationID,
        a.UserID,
        a.UniversityID,
        a.CourseID,
        a.Status,
        a.CreatedDate,
        a.UpdatedDate,
        a.IsComplete,
        a.PaymentCompleted,
        a.ProofOfPaymentPath,
        a.ProofOfPaymentUploadedAt,
        a.StudyMode,
        a.StudyPeriod,
        a.Campus,

        s.Name AS StudentName,
        s.Email AS StudentEmail,
        s.IDNumber,
        s.ContactInfo AS StudentContactInfo,

        u.Name AS UniversityName,
        u.Location AS UniversityLocation,
        u.ContactInfo AS UniversityContactInfo,
        u.ApplicationDeadline,
        u.RequiresApplicationFee,
        u.ApplicationFeeAmount,

        c.Name AS CourseName,
        c.Faculty,
        c.MinRequirements

      FROM application a
      JOIN student s ON a.UserID = s.UserID
      JOIN university u ON a.UniversityID = u.UniversityID
      JOIN course c ON a.CourseID = c.CourseID
      WHERE a.ApplicationID = ?
      LIMIT 1
      `,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: "Application not found" });
    }

    return res.json({ success: true, data: normalizeAppRow(rows[0]) });
  } catch (error) {
    console.error("Admin getApplicationById error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch application" });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["pending", "submitted", "under_review", "accepted", "rejected", "withdrawn"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be one of: " + validStatuses.join(", "),
      });
    }

    const [result] = await db.query(
      `UPDATE application SET Status = ?, UpdatedDate = NOW() WHERE ApplicationID = ?`,
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Application not found" });
    }

    const [updated] = await db.query(
      `
      SELECT a.*, s.Name AS StudentName, s.Email AS StudentEmail, s.IDNumber,
             u.Name AS UniversityName, c.Name AS CourseName, c.Faculty, c.MinRequirements,
             u.Location AS UniversityLocation, u.ContactInfo AS UniversityContactInfo,
             u.ApplicationDeadline, u.RequiresApplicationFee, u.ApplicationFeeAmount,
             s.ContactInfo AS StudentContactInfo
      FROM application a
      JOIN student s ON a.UserID = s.UserID
      JOIN university u ON a.UniversityID = u.UniversityID
      JOIN course c ON a.CourseID = c.CourseID
      WHERE a.ApplicationID = ?
      LIMIT 1
      `,
      [id]
    );

    return res.json({
      success: true,
      message: "Status updated",
      data: updated.length ? normalizeAppRow(updated[0]) : null,
    });
  } catch (error) {
    console.error("Admin updateApplicationStatus error:", error);
    return res.status(500).json({ success: false, message: "Failed to update status" });
  }
};

/**
 * Notes/logs are not in your latest schema, so keep endpoints alive without breaking.
 * You can later add tables if you want.
 */
exports.addAdminNotes = async (req, res) => {
  return res.status(400).json({
    success: false,
    message: "Admin notes are not available because the database does not have a notes column/table.",
  });
};

exports.bulkUpdateApplications = async (req, res) => {
  try {
    const { applicationIds, status } = req.body;

    const validStatuses = ["pending", "submitted", "under_review", "accepted", "rejected", "withdrawn"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be one of: " + validStatuses.join(", "),
      });
    }

    if (!Array.isArray(applicationIds) || applicationIds.length === 0) {
      return res.status(400).json({ success: false, message: "applicationIds must be a non-empty array" });
    }

    const ids = applicationIds.map((x) => parseInt(x)).filter((x) => Number.isFinite(x));
    if (!ids.length) {
      return res.status(400).json({ success: false, message: "No valid application IDs" });
    }

    const placeholders = ids.map(() => "?").join(",");
    const [result] = await db.query(
      `UPDATE application SET Status = ?, UpdatedDate = NOW() WHERE ApplicationID IN (${placeholders})`,
      [status, ...ids]
    );

    return res.json({
      success: true,
      message: `Updated ${result.affectedRows} application(s)`,
    });
  } catch (error) {
    console.error("Admin bulkUpdateApplications error:", error);
    return res.status(500).json({ success: false, message: "Failed to bulk update status" });
  }
};

exports.getApplicationStats = async (req, res) => {
  try {
    // overall
    const [overallRows] = await db.query(`
      SELECT
        COUNT(*) AS totalApplications,
        SUM(Status = 'pending') AS pending,
        SUM(Status = 'submitted') AS submitted,
        SUM(Status = 'under_review') AS under_review,
        SUM(Status = 'accepted') AS accepted,
        SUM(Status = 'rejected') AS rejected,
        SUM(Status = 'withdrawn') AS withdrawn
      FROM application
    `);

    // by university
    const [byUniversity] = await db.query(`
      SELECT
        u.UniversityID,
        u.Name AS UniversityName,
        COUNT(a.ApplicationID) AS totalApplications
      FROM university u
      LEFT JOIN application a ON u.UniversityID = a.UniversityID
      GROUP BY u.UniversityID
      ORDER BY totalApplications DESC
    `);

    // by course
    const [byCourse] = await db.query(`
      SELECT
        c.CourseID,
        c.Name AS CourseName,
        u.Name AS UniversityName,
        COUNT(a.ApplicationID) AS totalApplications
      FROM course c
      JOIN university u ON c.UniversityID = u.UniversityID
      LEFT JOIN application a ON a.CourseID = c.CourseID
      GROUP BY c.CourseID
      ORDER BY totalApplications DESC
      LIMIT 15
    `);

    return res.json({
      success: true,
      data: {
        overall: overallRows[0],
        byUniversity,
        byCourse,
      },
    });
  } catch (error) {
    console.error("Admin getApplicationStats error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch stats" });
  }
};

exports.getApplicationLogs = async (req, res) => {
  // No logs table in your schema -> return empty list (still functional endpoint)
  return res.json({ success: true, data: [], pagination: { total: 0, page: 1, limit: 50, totalPages: 0 } });
};

exports.exportApplications = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        a.ApplicationID,
        s.Name AS StudentName,
        s.Email AS StudentEmail,
        u.Name AS UniversityName,
        c.Name AS CourseName,
        a.Status,
        a.CreatedDate,
        a.UpdatedDate,
        a.PaymentCompleted,
        a.ProofOfPaymentPath
      FROM application a
      JOIN student s ON a.UserID = s.UserID
      JOIN university u ON a.UniversityID = u.UniversityID
      JOIN course c ON a.CourseID = c.CourseID
      ORDER BY a.CreatedDate DESC
    `);

    const headers = [
      "ApplicationID",
      "StudentName",
      "StudentEmail",
      "UniversityName",
      "CourseName",
      "Status",
      "CreatedDate",
      "UpdatedDate",
      "PaymentCompleted",
      "ProofOfPaymentPath",
    ];

    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    const csv = [
      headers.join(","),
      ...rows.map((r) => [
        r.ApplicationID,
        escape(r.StudentName),
        escape(r.StudentEmail),
        escape(r.UniversityName),
        escape(r.CourseName),
        r.Status,
        r.CreatedDate,
        r.UpdatedDate,
        r.PaymentCompleted,
        escape(r.ProofOfPaymentPath),
      ].join(",")),
    ].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=applications_export.csv");
    return res.send(csv);
  } catch (error) {
    console.error("Admin exportApplications error:", error);
    return res.status(500).json({ success: false, message: "Failed to export applications" });
  }
};

// Get application + student documents (Matric, ID, Proof of Address) + application docs
exports.getApplicationDocuments = async (req, res) => {
  try {
    const { id } = req.params;

    // 1) Get the application (we need UserID)
    const [appRows] = await db.query(
      `SELECT ApplicationID, UserID
       FROM application
       WHERE ApplicationID = ?`,
      [id]
    );

    if (appRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    const userId = appRows[0].UserID;

    // 2) Fetch application documents
    const [appDocs] = await db.query(
      `SELECT 
        DocumentID,
        ApplicationID,
        DocumentType,
        DocumentName,
        FilePath,
        FileSize,
        MimeType,
        UploadedAt
      FROM application_documents
      WHERE ApplicationID = ?
      ORDER BY UploadedAt DESC`,
      [id]
    );

    // 3) Fetch student documents (includes MATRIC_CERTIFICATE after your enum update)
    const [studentDocs] = await db.query(
      `SELECT 
        DocumentID,
        UserID,
        DocumentType,
        FilePath,
        UploadedAt
      FROM student_documents
      WHERE UserID = ?
      ORDER BY UploadedAt DESC`,
      [userId]
    );

    // 4) Format into a single normalized list (frontend-friendly)
    const normalized = [];

    // student docs
    studentDocs.forEach((d) => {
      normalized.push({
        source: "student",
        documentId: d.DocumentID,
        ownerId: d.UserID,
        documentType: d.DocumentType, // e.g. MATRIC_CERTIFICATE
        documentName:
          d.DocumentType === "MATRIC_CERTIFICATE"
            ? "Matric Certificate"
            : d.DocumentType === "ID_DOCUMENT"
            ? "ID Document"
            : d.DocumentType === "PROOF_OF_ADDRESS"
            ? "Proof of Address"
            : d.DocumentType,
        filePath: d.FilePath, // stored as filename
        uploadedAt: d.UploadedAt,
      });
    });

    // application docs
    appDocs.forEach((d) => {
      normalized.push({
        source: "application",
        documentId: d.DocumentID,
        applicationId: d.ApplicationID,
        documentType: d.DocumentType, // e.g. "PROOF_OF_PAYMENT" or whatever you store
        documentName: d.DocumentName || d.DocumentType,
        filePath: d.FilePath,
        fileSize: d.FileSize,
        mimeType: d.MimeType,
        uploadedAt: d.UploadedAt,
      });
    });

    return res.json({
      success: true,
      userId,
      applicationId: Number(id),
      documents: normalized,
    });
  } catch (error) {
    console.error("getApplicationDocuments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch application documents",
      error: error.message,
    });
  }
};
