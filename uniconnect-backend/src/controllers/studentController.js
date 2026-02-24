const db = require("../config/db");

console.log("✅ studentController.js is loading...");

// Get student profile (registration details + next_of_kin + student_extra) - COMBINED
exports.getCompleteProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all data in parallel
    const [studentRows, kinRows, extraRows, docRows] = await Promise.all([
      db.query(
        `SELECT 
          UserID, Name, Email, IDNumber, ContactInfo, 
          DateOfBirth, Gender, DisabilityStatus, Race, 
          BursaryRequired, Address, CreatedDate, EmailVerified
         FROM student WHERE UserID = ?`,
        [userId]
      ),
      db.query(
        "SELECT KinID, Name, Relationship, ContactInfo, Email FROM next_of_kin WHERE UserID = ?",
        [userId]
      ),
      db.query("SELECT * FROM student_extra WHERE UserID = ?", [userId]),
      db.query(
        `SELECT DocumentID, DocumentType, FilePath, UploadedAt 
         FROM student_documents 
         WHERE UserID = ?
         ORDER BY UploadedAt DESC`,
        [userId]
      )
    ]);

    if (studentRows[0].length === 0) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const student = studentRows[0][0];
    const extra = extraRows[0][0] || null;
    const documents = docRows[0] || [];

    const response = {
      success: true,
      profile: {
        // Basic info from registration (READ-ONLY display)
        basic: {
          id: student.UserID,
          name: student.Name,
          email: student.Email,
          idNumber: student.IDNumber,
          contactInfo: student.ContactInfo,
          dateOfBirth: student.DateOfBirth,
          gender: student.Gender,
          race: student.Race,
          disabilityStatus: Boolean(student.DisabilityStatus),
          bursaryRequired: Boolean(student.BursaryRequired),
          address: student.Address,
          emailVerified: Boolean(student.EmailVerified),
          createdDate: student.CreatedDate,
        },
        
        // Next of kin
        nextOfKin: kinRows[0][0]
          ? {
              id: kinRows[0][0].KinID,
              name: kinRows[0][0].Name,
              relationship: kinRows[0][0].Relationship,
              contactInfo: kinRows[0][0].ContactInfo,
              email: kinRows[0][0].Email || null,
            }
          : null,
        
        // Extra info (to be filled by student)
        extra: extra ? {
          citizenship: extra.Citizenship,
          homeLanguage: extra.HomeLanguage,
          otherLanguages: extra.OtherLanguages,
          schoolName: extra.SchoolName,
          highestGradePassed: extra.HighestGradePassed,
          yearCompleted: extra.YearCompleted,
          residentialStatus: extra.ResidentialStatus,
          residentialAddress: extra.ResidentialAddress,
        } : null,
        
        // Documents
        documents: documents.map(doc => ({
          id: doc.DocumentID,
          type: doc.DocumentType,
          filePath: doc.FilePath,
          uploadedAt: doc.UploadedAt
        }))
      }
    };

    res.json(response);
    
  } catch (err) {
    console.error("Get complete profile error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Failed to load profile" 
    });
  }
};

// Original getProfile (for compatibility)
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [studentRows] = await db.query(
      `SELECT 
        UserID, Name, Email, IDNumber, ContactInfo, 
        DateOfBirth, Gender, DisabilityStatus, Race, 
        BursaryRequired, Address, CreatedDate, EmailVerified
       FROM student WHERE UserID = ?`,
      [userId]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const [kinRows] = await db.query(
      "SELECT KinID, Name, Relationship, ContactInfo, Email FROM next_of_kin WHERE UserID = ?",
      [userId]
    );

    const student = studentRows[0];

    const profileData = {
      id: student.UserID,
      name: student.Name,
      email: student.Email,
      idNumber: student.IDNumber,
      contactInfo: student.ContactInfo,
      dateOfBirth: student.DateOfBirth,
      gender: student.Gender,
      race: student.Race,
      disabilityStatus: Boolean(student.DisabilityStatus),
      bursaryRequired: Boolean(student.BursaryRequired),
      address: student.Address,
      emailVerified: Boolean(student.EmailVerified),
      createdDate: student.CreatedDate,
      nextOfKin: kinRows[0]
        ? {
            id: kinRows[0].KinID,
            name: kinRows[0].Name,
            relationship: kinRows[0].Relationship,
            contactInfo: kinRows[0].ContactInfo,
            email: kinRows[0].Email || null,
          }
        : null,
    };

    res.json({ success: true, profile: profileData });
  } catch (err) {
    console.error("Get profile error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to get profile",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
};

// Update student profile (only allowed fields) + next_of_kin
exports.updateProfile = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const userId = req.user.id;
    const updateData = req.body;

    // Allowed fields to update in student table
    const fieldMappings = {
      name: "Name",
      email: "Email",
      contactInfo: "ContactInfo",
      dateOfBirth: "DateOfBirth",
      gender: "Gender",
      race: "Race",
      disabilityStatus: "DisabilityStatus",
      bursaryRequired: "BursaryRequired",
      address: "Address",
    };

    // If email is changing, ensure it's not already used
    if (updateData.email) {
      const [existing] = await connection.query(
        "SELECT UserID FROM student WHERE Email = ? AND UserID <> ?",
        [updateData.email, userId]
      );
      if (existing.length > 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Email is already in use by another account",
        });
      }
    }

    const updates = [];
    const values = [];

    Object.entries(fieldMappings).forEach(([frontendField, dbColumn]) => {
      if (updateData[frontendField] !== undefined) {
        let value = updateData[frontendField];

        if (frontendField === "disabilityStatus" || frontendField === "bursaryRequired") {
          value = value ? 1 : 0;
        }

        if (frontendField === "dateOfBirth" && value) {
          value = new Date(value).toISOString().split("T")[0];
        }

        updates.push(`${dbColumn} = ?`);
        values.push(value);
      }
    });

    if (updates.length === 0 && !updateData.nextOfKin) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    // Update student table if needed
    if (updates.length > 0) {
      values.push(userId);

      const [result] = await connection.query(
        `UPDATE student SET ${updates.join(", ")} WHERE UserID = ?`,
        values
      );

      if (result.affectedRows === 0) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: "Student not found" });
      }
    }

    // Handle next_of_kin upsert
    if (updateData.nextOfKin) {
      const { name, relationship, contactInfo, email } = updateData.nextOfKin;

      const hasKinFields = name || relationship || contactInfo || email;
      if (hasKinFields) {
        const [existingKin] = await connection.query(
          "SELECT KinID FROM next_of_kin WHERE UserID = ?",
          [userId]
        );

        if (existingKin.length > 0) {
          await connection.query(
            `UPDATE next_of_kin 
             SET Name = ?, Relationship = ?, ContactInfo = ?, Email = ?
             WHERE UserID = ?`,
            [name || null, relationship || null, contactInfo || null, email || null, userId]
          );
        } else {
          await connection.query(
            `INSERT INTO next_of_kin (UserID, Name, Relationship, ContactInfo, Email)
             VALUES (?, ?, ?, ?, ?)`,
            [userId, name || null, relationship || null, contactInfo || null, email || null]
          );
        }
      }
    }

    await connection.commit();

    // Return refreshed profile (simplified response)
    const [studentRows] = await connection.query(
      `SELECT 
        UserID, Name, Email, IDNumber, ContactInfo, 
        DateOfBirth, Gender, DisabilityStatus, Race, 
        BursaryRequired, Address, CreatedDate, EmailVerified
       FROM student WHERE UserID = ?`,
      [userId]
    );

    const student = studentRows[0];

    res.json({
      success: true,
      message: "Profile updated successfully",
      profile: {
        id: student.UserID,
        name: student.Name,
        email: student.Email,
        contactInfo: student.ContactInfo,
        address: student.Address,
        race: student.Race,
        disabilityStatus: Boolean(student.DisabilityStatus),
        bursaryRequired: Boolean(student.BursaryRequired),
      },
    });
    
  } catch (err) {
    await connection.rollback();
    console.error("Update profile error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update profile",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  } finally {
    connection.release();
  }
};

// GET extra profile info (student_extra) - Keep for compatibility
exports.getExtraProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query("SELECT * FROM student_extra WHERE UserID = ?", [userId]);

    const extra = rows[0] || null;
    
    res.json({
      success: true,
      extra: extra ? {
        citizenship: extra.Citizenship,
        homeLanguage: extra.HomeLanguage,
        otherLanguages: extra.OtherLanguages,
        schoolName: extra.SchoolName,
        highestGradePassed: extra.HighestGradePassed,
        yearCompleted: extra.YearCompleted,
        residentialStatus: extra.ResidentialStatus,
        residentialAddress: extra.ResidentialAddress,
        createdDate: extra.CreatedDate,
        updatedDate: extra.UpdatedDate
      } : null
    });
    
  } catch (err) {
    console.error("Get extra profile error:", err);
    res.status(500).json({ success: false, message: "Failed to get extra profile" });
  }
};

// UPSERT extra profile info (student_extra)
exports.upsertExtraProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const data = req.body || {};

    // Note: Column names must match your database
    await db.query(
      `INSERT INTO student_extra 
        (UserID, Citizenship, HomeLanguage, OtherLanguages, 
         SchoolName, HighestGradePassed, YearCompleted, 
         ResidentialStatus, ResidentialAddress)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        Citizenship = VALUES(Citizenship),
        HomeLanguage = VALUES(HomeLanguage),
        OtherLanguages = VALUES(OtherLanguages),
        SchoolName = VALUES(SchoolName),
        HighestGradePassed = VALUES(HighestGradePassed),
        YearCompleted = VALUES(YearCompleted),
        ResidentialStatus = VALUES(ResidentialStatus),
        ResidentialAddress = VALUES(ResidentialAddress),
        UpdatedDate = NOW()`,
      [
        userId,
        data.citizenship || null,
        data.homeLanguage || null,
        data.otherLanguages || null,
        data.schoolName || null,
        data.highestGradePassed || null,
        data.yearCompleted || null,
        data.residentialStatus || null,
        data.residentialAddress || null,
      ]
    );

    res.json({ success: true, message: "Extra profile saved successfully" });
  } catch (err) {
    console.error("Upsert extra profile error:", err);
    res.status(500).json({ success: false, message: "Failed to save extra profile" });
  }
};

// List uploaded documents (student_documents) - Updated column name
exports.getDocuments = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT DocumentID, DocumentType, FilePath, UploadedAt 
       FROM student_documents 
       WHERE UserID = ?
       ORDER BY UploadedAt DESC`,
      [userId]
    );

    res.json({ 
      success: true, 
      documents: rows.map(doc => ({
        id: doc.DocumentID,
        type: doc.DocumentType,
        filePath: doc.FilePath,
        uploadedAt: doc.UploadedAt
      }))
    });
  } catch (err) {
    console.error("Get documents error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch documents" });
  }
};

// Upload a document (ID / proof of address) - Updated for DocumentType
exports.uploadStudentDocument = async (req, res) => {
  try {
    const userId = req.user.id;
    const docType = req.query.docType; // id_document or proof_of_address

    // Map frontend docType to database DocumentType
    const dbDocType = docType === 'id_document' ? 'ID_DOCUMENT' : 
                     docType === 'proof_of_address' ? 'PROOF_OF_ADDRESS' : null;

    if (!dbDocType) {
      return res.status(400).json({
        success: false,
        message: "docType is required (id_document or proof_of_address)",
      });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const filePath = req.file.path;

    await db.query(
      `INSERT INTO student_documents (UserID, DocumentType, FilePath)
       VALUES (?, ?, ?)`,
      [userId, dbDocType, filePath]
    );

    res.json({
      success: true,
      message: "Document uploaded successfully",
      docType: docType,
      filePath,
    });
  } catch (err) {
    console.error("Upload document error:", err);
    res.status(500).json({ success: false, message: "Failed to upload document" });
  }
};