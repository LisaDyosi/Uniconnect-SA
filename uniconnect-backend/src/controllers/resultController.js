const db = require("../config/db");

// GET /api/results
exports.getResults = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT ResultID, UserID, Subject, Mark, DocumentPath, CreatedDate
       FROM result
       WHERE UserID = ?
       ORDER BY CreatedDate DESC`,
      [userId]
    );

    // Always return success with array (even if empty)
    return res.json({ success: true, results: rows });
  } catch (err) {
    console.error("getResults error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch results" });
  }
};

// POST /api/results
exports.addResult = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subject, mark } = req.body;

    if (!subject || mark === undefined || mark === null) {
      return res.status(400).json({ success: false, message: "Subject and mark are required" });
    }

    const cleanSubject = String(subject).trim();
    const cleanMark = Number(mark);

    if (!cleanSubject) {
      return res.status(400).json({ success: false, message: "Subject is required" });
    }
    if (Number.isNaN(cleanMark) || cleanMark < 0 || cleanMark > 100) {
      return res.status(400).json({ success: false, message: "Mark must be between 0 and 100" });
    }

    // Prevent duplicates (same subject for the same user)
    const [existing] = await db.query(
      `SELECT ResultID FROM result WHERE UserID = ? AND Subject = ? LIMIT 1`,
      [userId, cleanSubject]
    );
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: "That subject is already saved. Delete it first if you want to change it.",
      });
    }

    await db.query(
      `INSERT INTO result (UserID, Subject, Mark, CreatedDate)
       VALUES (?, ?, ?, NOW())`,
      [userId, cleanSubject, cleanMark]
    );

    return res.status(201).json({ success: true, message: "Result saved" });
  } catch (err) {
    console.error("addResult error:", err);
    return res.status(500).json({ success: false, message: "Failed to save result" });
  }
};

// PUT /api/results/:id
exports.updateResult = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { mark } = req.body;

    const cleanMark = Number(mark);
    if (Number.isNaN(cleanMark) || cleanMark < 0 || cleanMark > 100) {
      return res.status(400).json({ success: false, message: "Mark must be between 0 and 100" });
    }

    const [result] = await db.query(
      `UPDATE result SET Mark = ? WHERE ResultID = ? AND UserID = ?`,
      [cleanMark, id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Result not found" });
    }

    return res.json({ success: true, message: "Result updated" });
  } catch (err) {
    console.error("updateResult error:", err);
    return res.status(500).json({ success: false, message: "Failed to update result" });
  }
};

// DELETE /api/results/:id
exports.deleteResult = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const [result] = await db.query(
      `DELETE FROM result WHERE ResultID = ? AND UserID = ?`,
      [id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Result not found" });
    }

    return res.json({ success: true, message: "Result deleted" });
  } catch (err) {
    console.error("deleteResult error:", err);
    return res.status(500).json({ success: false, message: "Failed to delete result" });
  }
};

// POST /api/results/upload
exports.uploadMatricCertificate = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const filePath = req.file.path;

    // Update ALL rows for this student with document path (simple and works for presentation)
    await db.query(
      `UPDATE result SET DocumentPath = ? WHERE UserID = ?`,
      [filePath, userId]
    );

    return res.json({
      success: true,
      message: "Matric certificate uploaded",
      filePath,
    });
  } catch (err) {
    console.error("uploadMatricCertificate error:", err);
    return res.status(500).json({ success: false, message: "Upload failed" });
  }
};