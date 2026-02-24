
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const { sendEmail } = require("../utils/sendEmail");

exports.createApplication = async (req, res) => {
  try {
    const { userId, universityId, courseId } = req.body;

    if (!userId || !universityId || !courseId) {
      return res.status(400).json({ message: "All fields are required" });
    }

    //Check if university requires application fee
    const [uniRows] = await db.query(
      "SELECT RequiresApplicationFee, ApplicationFeeAmount FROM university WHERE UniversityID = ?",
      [universityId]
    );

    if (uniRows.length === 0) {
      return res.status(404).json({ message: "University not found" });
    }

    const uni = uniRows[0];

    //Create application
    const [result] = await db.query(
      `INSERT INTO application 
        (UserID, UniversityID, CourseID, Status, CreatedDate) 
        VALUES (?, ?, ?, 'pending', NOW())`,
      [userId, universityId, courseId]
    );

    const [[student]] = await db.query("SELECT Email, Name FROM student WHERE UserID = ?", [userId]);
    const [[course]] = await db.query("SELECT Name FROM course WHERE CourseID = ?", [courseId]);
    const [[university]] = await db.query("SELECT Name FROM university WHERE UniversityID = ?", [universityId]);

    const emailSubject = "Application Submitted - UniConnect SA";
    const emailBody = `
Hi ${student.Name},

Your application has been successfully submitted to ${university.Name} for ${course.Name} program.

Current Status: Pending

Please note:
- If the university requires an application fee, make sure to upload proof of payment as soon as possible.
- Missing documents or proof of payment may delay your application review.

Thank you for applying through UniConnect SA!

Best regards,  
UniConnect SA Team
`;

    await sendEmail({
      to: student.Email,
      subject: emailSubject,
      text: emailBody,
    });

    res.status(201).json({
      message: "Application submitted successfully",
      applicationId: result.insertId,
      requiresPayment: uni.RequiresApplicationFee,
      amount: uni.ApplicationFeeAmount,
    });
  } catch (error) {
    console.error("Error creating application:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { newStatus } = req.body;

    // Get current status before updating
    const [[currentApp]] = await db.query(
      "SELECT Status FROM application WHERE ApplicationID = ?",
      [applicationId]
    );

    const previousStatus = currentApp?.Status;

    // Update application status
    await db.query(
      "UPDATE application SET Status = ?, UpdatedDate = NOW() WHERE ApplicationID = ?",
      [newStatus, applicationId]
    );

    // Get application details for email
    const [[app]] = await db.query(
      `SELECT s.Email, s.Name as StudentName, c.Name as CourseName, 
              u.Name AS UniversityName, a.Status
       FROM application a
       JOIN student s ON a.UserID = s.UserID
       JOIN course c ON a.CourseID = c.CourseID
       JOIN university u ON a.UniversityID = u.UniversityID
       WHERE a.ApplicationID = ?`,
      [applicationId]
    );

    if (!app) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Send status update email
    await sendStatusEmail(
      app.Email,
      app.StudentName,
      app.UniversityName,
      app.CourseName,
      newStatus,
      previousStatus
    );

    res.json({
      message: "Status updated and email sent successfully",
      previousStatus,
      newStatus
    });
  } catch (err) {
    console.error("Error updating application status:", err);
    res.status(500).json({ message: "Server error" });
  }
};

const path = require("path");
const db = require("../config/db");

exports.uploadProofOfPayment = async (req, res) => {
  try {
    const { applicationId } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    // Make a public URL path (because server serves /uploads as static)
    const fileUrl = `/uploads/${req.file.filename}`;

    // Update application record
    await db.query(
      `UPDATE application
       SET ProofOfPaymentPath = ?,
           ProofOfPaymentUploadedAt = NOW(),
           PaymentCompleted = 1,
           UpdatedDate = NOW()
       WHERE ApplicationID = ?`,
      [fileUrl, applicationId]
    );

    return res.json({
      success: true,
      message: "Proof of payment uploaded successfully",
      fileUrl,
    });
  } catch (err) {
    console.error("uploadProofOfPayment error:", err);
    return res.status(500).json({ success: false, message: "Server error uploading proof of payment" });
  }
};


/**
 * Helper function to send status change emails
 */
const sendStatusEmail = async (studentEmail, studentName, universityName, courseName, newStatus, previousStatus = null) => {
  try {
    let subject, text, html;
    
    // Check if this is a status change (not initial creation)
    const isStatusChange = previousStatus && previousStatus !== newStatus;
    
    if (newStatus === 'Accepted') {
      // Special congratulations email for acceptance
      subject = `Congratulations! Your application to ${universityName} has been accepted!`;
      text = `
Dear ${studentName},

WONDERFUL NEWS!

We are thrilled to inform you that your application to study ${courseName} at ${universityName} has been ACCEPTED!

This is an outstanding achievement and we congratulate you on your success.

Your dedication and hard work have paid off, and we are confident that you will excel in your studies at ${universityName}.

NEXT STEPS:
1. You will receive official acceptance documents from the university
2. Review the acceptance package carefully
3. Follow the instructions to confirm your acceptance
4. Complete any remaining administrative requirements
5. Prepare for an exciting academic journey!

The university will contact you shortly with further instructions regarding registration, orientation, and other important details.

Once again, congratulations on this achievement!

Best regards,
UniConnect SA Team
      `;
      
      html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #102a43 0%, #243b53 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; background: #f8f9fa; }
    .celebration { 
      background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%); 
      padding: 25px; 
      margin: 25px 0; 
      border-radius: 10px; 
      text-align: center;
      border: 2px dashed #28a745;
    }
    .celebration h2 { color: #155724; font-size: 28px; margin: 10px 0; }
    .next-steps { background: #e7f3ff; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { margin-top: 30px; padding: 25px; text-align: center; color: white; background: #243b53; }
    .btn { display: inline-block; background: #28a745; color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>UniConnect SA</h1>
      <p>University Acceptance Notification</p>
    </div>
    <div class="content">
      <h2>Dear ${studentName},</h2>
      
      <div class="celebration">
        <h2>CONGRATULATIONS!</h2>
        <p style="font-size: 18px;">You have been <strong>ACCEPTED</strong> to study:</p>
        <p style="font-size: 22px; font-weight: bold; color: #155724;">${courseName}</p>
        <p style="font-size: 18px;">at</p>
        <p style="font-size: 22px; font-weight: bold; color: #155724;">${universityName}</p>
      </div>
      
      <p>This is an outstanding achievement and we congratulate you on your success!</p>
      
      <div class="next-steps">
        <h3>What Happens Next?</h3>
        <ol>
          <li>You will receive official acceptance documents from ${universityName}</li>
          <li>Review the acceptance package carefully</li>
          <li>Follow the instructions to confirm your acceptance</li>
          <li>Complete any remaining administrative requirements</li>
          <li>Prepare for an exciting academic journey!</li>
        </ol>
        <p><em>The university will contact you shortly with further instructions.</em></p>
      </div>
      
      <p style="text-align: center; font-size: 20px; color: #155724;">
        <strong>Once again, congratulations on this achievement! 🎓</strong>
      </p>
      
      <div style="text-align: center;">
        <a href="[YOUR_APP_URL]/dashboard" class="btn">View Acceptance Details</a>
      </div>
      
      <p>If you have any questions, please contact ${universityName} directly or our support team.</p>
    </div>
    <div class="footer">
      <p>Best regards,<br><strong>UniConnect SA Team</strong></p>
      <p style="font-size: 12px; color: #bcccdc;">This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
      `;
    } else {
      // Regular status update email
      subject = `Application Status Update - ${universityName}`;
      
      const statusChangeText = isStatusChange 
        ? `Your application status has been updated from "${previousStatus}" to "${newStatus}".`
        : `Your application status is now: ${newStatus}`;
      
      text = `
Dear ${studentName},

${statusChangeText}

Application Details:
- University: ${universityName}
- Course: ${courseName}
- New Status: ${newStatus}
- Update Date: ${new Date().toLocaleDateString()}

${newStatus === 'Shortlisted' ? 'Your application has been shortlisted and is being considered for final acceptance.' : ''}
${newStatus === 'Under Review' ? 'Your application is currently being reviewed by the university admissions team.' : ''}
${newStatus === 'Rejected' ? 'We regret to inform you that your application was not successful at this time. We encourage you to apply for other opportunities.' : ''}

You can log in to your UniConnect SA account to view more details about your application.

Best regards,
UniConnect SA Team
      `;
      
      // Status colors for HTML email
      const statusColors = {
        'Pending': { bg: '#fff3cd', color: '#856404' },
        'Under Review': { bg: '#d1ecf1', color: '#0c5460' },
        'Shortlisted': { bg: '#d4edda', color: '#155724' },
        'Rejected': { bg: '#f8d7da', color: '#721c24' }
      };
      
      const statusStyle = statusColors[newStatus] || { bg: '#e2e3e5', color: '#383d41' };
      
      html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #102a43; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { padding: 30px; background: #f8f9fa; }
    .status-box { 
      background: ${statusStyle.bg}; 
      color: ${statusStyle.color};
      padding: 20px; 
      margin: 20px 0; 
      border-radius: 8px;
      border-left: 4px solid ${statusStyle.color};
      text-align: center;
      font-weight: bold;
      font-size: 18px;
    }
    .details { background: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
    .footer { margin-top: 30px; padding: 20px; text-align: center; color: #666; border-top: 1px solid #ddd; }
    .btn { display: inline-block; background: #334e68; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; margin: 15px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>UniConnect SA</h1>
      <p>Application Status Update</p>
    </div>
    <div class="content">
      <h2>Dear ${studentName},</h2>
      
      <p>${statusChangeText}</p>
      
      <div class="status-box">
        Status: ${newStatus}
      </div>
      
      <div class="details">
        <h3>Application Details</h3>
        <p><strong>University:</strong> ${universityName}</p>
        <p><strong>Course:</strong> ${courseName}</p>
        <p><strong>Updated:</strong> ${new Date().toLocaleDateString()}</p>
        ${isStatusChange ? `<p><strong>Previous Status:</strong> ${previousStatus}</p>` : ''}
      </div>
      
      ${newStatus === 'Shortlisted' ? `
      <div style="background: #d4edda; padding: 15px; border-radius: 5px; margin: 15px 0;">
        <p><strong>Good News!</strong> Your application has been shortlisted and is being considered for final acceptance.</p>
      </div>
      ` : ''}
      
      ${newStatus === 'Rejected' ? `
      <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
        <p>We understand this may be disappointing. There are many factors considered in the admissions process, 
        and we encourage you to explore other opportunities that may be available.</p>
      </div>
      ` : ''}
      
      <p>You can log in to your UniConnect SA account to view more details about your application.</p>
      
      <div style="text-align: center;">
        <a href="[YOUR_APP_URL]/dashboard" class="btn">View Application Status</a>
      </div>
      
      <p>If you have any questions, please contact our support team.</p>
    </div>
    <div class="footer">
      <p>Best regards,<br><strong>UniConnect SA Team</strong></p>
      <p style="font-size: 12px;">This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
      `;
    }
    
    // Send the email using your existing sendEmail function
    await sendEmail({
      to: studentEmail,
      subject: subject,
      text: text,
      html: html
    });
    
    console.log(`Status email sent to ${studentEmail} for status: ${newStatus}`);
    
  } catch (error) {
    console.error('Error sending status email:', error);
    // Don't throw error - email failure shouldn't break the status update
  }
};

exports.getApplicationsByStudent = async (req, res) => {
  try {
    const studentId = req.params.id;

    const [rows] = await db.query(
      `SELECT 
          a.ApplicationID,
          a.UserID,
          a.UniversityID,
          a.CourseID,
          a.Status,
          a.PaymentCompleted,
          a.ProofOfPaymentPath,
          a.ProofOfPaymentUploadedAt,
          a.CreatedDate,
          a.UpdatedDate,

          u.Name AS UniversityName,
          u.RequiresApplicationFee,
          u.ApplicationFeeAmount,

          c.Name AS CourseName,
          c.Faculty
       FROM application a
       JOIN university u ON a.UniversityID = u.UniversityID
       JOIN course c ON a.CourseID = c.CourseID
       WHERE a.UserID = ?
       ORDER BY a.CreatedDate DESC`,
      [studentId]
    );

    return res.json(rows);
  } catch (err) {
    console.error("Error fetching student applications:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;

    const [[row]] = await db.query(
      `SELECT 
          a.ApplicationID,
          a.UserID,
          a.UniversityID,
          a.CourseID,
          a.Status,
          a.PaymentCompleted,
          a.ProofOfPaymentPath,
          a.ProofOfPaymentUploadedAt,
          a.CreatedDate,
          a.UpdatedDate,
          a.StudyMode,
          a.StudyPeriod,
          a.Campus,

          u.Name AS UniversityName,
          u.RequiresApplicationFee,
          u.ApplicationFeeAmount,

          c.Name AS CourseName,
          c.Faculty
       FROM application a
       JOIN university u ON a.UniversityID = u.UniversityID
       JOIN course c ON a.CourseID = c.CourseID
       WHERE a.ApplicationID = ?`,
      [id]
    );

    if (!row) return res.status(404).json({ message: "Application not found" });

    return res.json(row);
  } catch (err) {
    console.error("getApplicationById error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};


exports.getAllApplications = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.ApplicationID, u.Name AS UniversityName, c.Name, 
              s.Name AS StudentName, a.Status, a.PaymentCompleted, a.ProofOfPaymentPath, a.CreatedDate
       FROM application a
       JOIN university u ON a.UniversityID = u.UniversityID
       JOIN course c ON a.CourseID = c.CourseID
       JOIN student s ON a.UserID = s.UserID`
    );

    res.json(rows);
  } catch (err) {
    console.error("Error fetching applications:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getMyApplications = async (req, res) => {
  try {
    const userId = req.user.id; // from authMiddleware

    const [rows] = await db.query(
      `SELECT 
          a.ApplicationID,
          u.Name AS UniversityName,
          c.Name AS CourseName,
          a.Status,
          a.CreatedDate
       FROM application a
       JOIN university u ON a.UniversityID = u.UniversityID
       JOIN course c ON a.CourseID = c.CourseID
       WHERE a.UserID = ?
       ORDER BY a.CreatedDate DESC`,
      [userId]
    );

    return res.json({ success: true, applications: rows });
  } catch (err) {
    console.error("getMyApplications error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};