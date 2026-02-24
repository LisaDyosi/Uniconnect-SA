const db = require("../config/db");

// GET /api/student-documents/me
exports.getMyDocuments = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT DocumentID, UserID, DocumentType, FilePath, UploadedAt
       FROM student_documents
       WHERE UserID = ?
       ORDER BY UploadedAt DESC`,
      [userId]
    );

    return res.json({ success: true, documents: rows });
  } catch (err) {
    console.error("getMyDocuments error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/student-documents/me/upload
exports.uploadMyDocument = async (req, res) => {
  try {
    const userId = req.user.id;

    const documentType = String(req.body.documentType || "").trim().toUpperCase();
    const allowed = ["ID_DOCUMENT", "PROOF_OF_ADDRESS", "MATRIC_CERTIFICATE"];

    if (!allowed.includes(documentType)) {
      return res.status(400).json({ success: false, message: "Invalid documentType" });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    // ✅ store only filename so downloads are easy: /uploads/<filename>
    const filePath = req.file.filename;

    const [existing] = await db.query(
      "SELECT DocumentID FROM student_documents WHERE UserID = ? AND DocumentType = ?",
      [userId, documentType]
    );

    if (existing.length > 0) {
      await db.query(
        `UPDATE student_documents
         SET FilePath = ?, UploadedAt = NOW()
         WHERE UserID = ? AND DocumentType = ?`,
        [filePath, userId, documentType]
      );
    } else {
      await db.query(
        `INSERT INTO student_documents (UserID, DocumentType, FilePath, UploadedAt)
         VALUES (?, ?, ?, NOW())`,
        [userId, documentType, filePath]
      );
    }

    return res.json({
      success: true,
      message: "Uploaded",
      documentType,
      filePath,
    });
  } catch (err) {
    console.error("uploadMyDocument error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
