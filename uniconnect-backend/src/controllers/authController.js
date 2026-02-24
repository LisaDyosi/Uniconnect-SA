const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const { sendEmail } = require("../services/emailService");
require("dotenv").config();

// Register Student
exports.register = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();
    
    const {
      name,
      email,
      password,
      idNumber,
      contactInfo,
      dateOfBirth,
      gender,
      disabilityStatus,
      race,
      bursaryRequired,
      address
    } = req.body;

    console.log("Registration attempt for:", email);

    // Check if student already exists
    const [existingStudent] = await connection.query(
      "SELECT UserID FROM student WHERE Email = ? OR IDNumber = ?",
      [email, idNumber]
    );

    if (existingStudent.length > 0) {
      await connection.rollback();
      return res.status(400).json({ 
        success: false,
        message: "Student with this email or ID number already exists" 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate email verification token
    const emailToken = crypto.randomBytes(32).toString('hex');
    
    // Insert new student - matches your student table columns
    const [result] = await connection.query(
      `INSERT INTO student 
       (Name, Email, Password, IDNumber, ContactInfo, DateOfBirth, Gender, 
        DisabilityStatus, Race, BursaryRequired, Address, CreatedDate, EmailToken) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
      [
        name,
        email,
        hashedPassword,
        idNumber,
        contactInfo,
        dateOfBirth || null,
        gender || null,
        disabilityStatus || false,
        race || null,
        bursaryRequired || false,
        address || null,
        emailToken
      ]
    );

    // Store verification token in email_verification table
    await connection.query(
      "INSERT INTO email_verification (email, token, created_at) VALUES (?, ?, NOW())",
      [email, emailToken]
    );

    // Create login token
    const loginTokenPayload = {
      id: result.insertId,  // UserID
      email: email,
      userType: 'student',
      name: name
    };

    const loginToken = jwt.sign(
      loginTokenPayload, 
      process.env.JWT_SECRET, 
      { expiresIn: "7d" }
    );

    await connection.commit();

    // Send verification email
    const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${emailToken}`;
    
    try {
      await sendEmail(
        email,
        "Verify Your UniConnect SA Account",
        `<h3>Welcome to UniConnect SA, ${name}!</h3>
         <p>Thank you for registering with UniConnect SA.</p>
         <p>Please verify your account by clicking the link below:</p>
         <a href="${verifyUrl}" style="padding: 10px 20px; background-color: #334e68; color: white; text-decoration: none; border-radius: 5px;">Verify Email</a>
         <p>Or copy and paste this link: ${verifyUrl}</p>
         <p>You can log in immediately using your credentials.</p>`
      );
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      // Don't fail registration if email fails
    }

    res.status(201).json({
      success: true,
      message: "Student registered successfully. Verification email sent.",
      token: loginToken,
      user: {
        id: result.insertId,
        name: name,
        email: email,
        userType: 'student'
      }
    });

  } catch (error) {
    await connection.rollback();
    console.error("Registration error:", error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        success: false,
        message: "Duplicate entry. User may already exist." 
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: "Registration failed",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    connection.release();
  }
};

// Email verification
exports.verifyEmail = async (req, res) => {
  const { token } = req.params;

  try {
    // Check if token exists in email_verification table
    const [verificationRows] = await db.query(
      "SELECT email, created_at FROM email_verification WHERE token = ?",
      [token]
    );

    if (verificationRows.length === 0) {
      return res.status(400).json({ 
        success: false,
        message: "Invalid or expired verification token" 
      });
    }

    const verification = verificationRows[0];
    
    // Check if token is expired (24 hours)
    const tokenAge = Date.now() - new Date(verification.created_at).getTime();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    if (tokenAge > maxAge) {
      // Delete expired token
      await db.query("DELETE FROM email_verification WHERE token = ?", [token]);
      return res.status(400).json({ 
        success: false,
        message: "Verification token has expired" 
      });
    }

    // Update student to mark as verified
    const [updateResult] = await db.query(
      "UPDATE student SET EmailVerified = 1, EmailToken = NULL WHERE Email = ?",
      [verification.email]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ 
        success: false,
        message: "Student not found" 
      });
    }

    // Delete used token
    await db.query("DELETE FROM email_verification WHERE token = ?", [token]);

    // Get student info for email
    const [studentRows] = await db.query(
      "SELECT Name, Email FROM student WHERE Email = ?",
      [verification.email]
    );

    if (studentRows.length > 0) {
      const student = studentRows[0];
      
      // Send confirmation email
      try {
        await sendEmail(
          student.Email,
          "Account Verified - UniConnect SA",
          `<h3>Congratulations, ${student.Name}!</h3>
           <p>Your UniConnect SA account has been successfully verified!</p>
           <p>You can now log in and start your application process.</p>
           <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" style="padding: 10px 20px; background-color: #334e68; color: white; text-decoration: none; border-radius: 5px;">Log In Now</a>`
        );
      } catch (emailError) {
        console.error("Confirmation email failed:", emailError);
      }
    }

    res.json({
      success: true,
      message: "Email verified successfully! You can now log in."
    });

  } catch (err) {
    console.error("Verify email error:", err);
    res.status(500).json({ 
      success: false,
      message: "Email verification failed" 
    });
  }
};

// Login function
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Input validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: "Email and password are required" 
      });
    }

    console.log("Login attempt for:", email);

    // FIRST: Check if it's an Admin
    const [adminRows] = await db.query(
      "SELECT AdminID, Name, Email, Password, Role FROM admin WHERE Email = ?",
      [email]
    );

    if (adminRows.length > 0) {
      const admin = adminRows[0];
      
      // Verify admin password
      const isPasswordValid = await bcrypt.compare(password, admin.Password);
      
      if (!isPasswordValid) {
        return res.status(401).json({ 
          success: false,
          message: "Invalid credentials" 
        });
      }

      // Create JWT for admin
      const tokenPayload = {
        id: admin.AdminID,
        email: admin.Email,
        userType: 'admin',
        role: admin.Role,
        name: admin.Name
      };

      const token = jwt.sign(
        tokenPayload, 
        process.env.JWT_SECRET, 
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      return res.json({
        success: true,
        message: "Admin login successful",
        token,
        user: {
          id: admin.AdminID,
          name: admin.Name,
          email: admin.Email,
          userType: 'admin',
          role: admin.Role
        }
      });
    }

    // If not admin, check if it's a student
    const [studentRows] = await db.query(
      "SELECT UserID, Name, Email, Password, EmailVerified FROM student WHERE Email = ?",
      [email]
    );

    if (studentRows.length === 0) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid credentials" 
      });
    }

    const student = studentRows[0];
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, student.Password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid credentials" 
      });
    }

    // Create JWT for student
    const tokenPayload = {
      id: student.UserID,
      email: student.Email,
      userType: 'student',
      name: student.Name
    };

    const token = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: student.UserID,
        name: student.Name,
        email: student.Email,
        userType: 'student'
      }
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ 
      success: false,
      message: "Login failed",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Forgot Password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: "Email is required" 
      });
    }

    // Check if email exists in student or admin table
    const [studentRows] = await db.query(
      "SELECT UserID, Name, Email FROM student WHERE Email = ?",
      [email]
    );

    const [adminRows] = await db.query(
      "SELECT AdminID, Name, Email FROM admin WHERE Email = ?",
      [email]
    );

    if (studentRows.length === 0 && adminRows.length === 0) {
      // Don't reveal that email doesn't exist for security
      return res.json({ 
        success: true,
        message: "If your email exists in our system, you will receive a password reset link." 
      });
    }

    const user = studentRows[0] || adminRows[0];
    const userName = user.Name || 'User';

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    
    // Store reset token in password_resets table
    await db.query(
      "INSERT INTO password_resets (email, token, created_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE token = ?, created_at = NOW()",
      [email, resetToken, resetToken]
    );

    // Send reset email
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
    
    await sendEmail(
      email,
      "Password Reset Request - UniConnect SA",
      `<h3>Password Reset Request</h3>
       <p>Hello ${userName},</p>
       <p>You requested to reset your password. Click the link below to reset it:</p>
       <a href="${resetUrl}" style="padding: 10px 20px; background-color: #334e68; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
       <p>Or copy and paste this link: ${resetUrl}</p>
       <p>This link will expire in 1 hour.</p>
       <p>If you didn't request this, please ignore this email.</p>`
    );

    res.json({
      success: true,
      message: "Password reset email sent if email exists in our system."
    });

  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ 
      success: false,
      message: "Server error processing password reset" 
    });
  }
};

// Reset Password
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ 
        success: false,
        message: "Password is required and must be at least 6 characters" 
      });
    }

    // Check if token exists and is not expired (1 hour)
    const [tokenRecord] = await db.query(
      "SELECT * FROM password_resets WHERE token = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)",
      [token]
    );

    if (tokenRecord.length === 0) {
      return res.status(400).json({ 
        success: false,
        message: "Invalid or expired reset token" 
      });
    }

    const email = tokenRecord[0].email;

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    let userType = 'student';
    let userId = null;

    // Update password in student table
    const [studentResult] = await db.query(
      "UPDATE student SET Password = ? WHERE Email = ?",
      [hashedPassword, email]
    );

    if (studentResult.affectedRows > 0) {
      // Get user ID for response
      const [studentRows] = await db.query(
        "SELECT UserID FROM student WHERE Email = ?",
        [email]
      );
      userId = studentRows[0]?.UserID;
      userType = 'student';
    } else {
      // Try admin table
      const [adminResult] = await db.query(
        "UPDATE admin SET Password = ? WHERE Email = ?",
        [hashedPassword, email]
      );

      if (adminResult.affectedRows > 0) {
        const [adminRows] = await db.query(
          "SELECT AdminID FROM admin WHERE Email = ?",
          [email]
        );
        userId = adminRows[0]?.AdminID;
        userType = 'admin';
      } else {
        return res.status(404).json({ 
          success: false,
          message: "User not found" 
        });
      }
    }

    // Delete used token
    await db.query("DELETE FROM password_resets WHERE token = ?", [token]);

    // Create login token for immediate login
    const tokenPayload = {
      id: userId,
      email: email,
      userType: userType
    };

    const loginToken = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      message: "Password reset successful.",
      token: loginToken,
      user: {
        id: userId,
        email: email,
        userType: userType
      }
    });

  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ 
      success: false,
      message: "Server error resetting password" 
    });
  }
};

// Resend verification email
exports.resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: "Email is required" 
      });
    }

    // Check if user exists and is not verified
    const [studentRows] = await db.query(
      "SELECT UserID, Name, EmailVerified FROM student WHERE Email = ?",
      [email]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: "User not found" 
      });
    }

    const student = studentRows[0];

    if (student.EmailVerified === 1) {
      return res.status(400).json({ 
        success: false,
        message: "Email is already verified" 
      });
    }

    // Generate new verification token
    const emailToken = crypto.randomBytes(32).toString('hex');
    
    // Update token in both tables
    await db.query(
      "UPDATE student SET EmailToken = ? WHERE Email = ?",
      [emailToken, email]
    );

    await db.query(
      "INSERT INTO email_verification (email, token, created_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE token = ?, created_at = NOW()",
      [email, emailToken, emailToken]
    );

    // Send verification email
    const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${emailToken}`;
    
    await sendEmail(
      email,
      "Verify Your UniConnect SA Account",
      `<h3>Verification Email Resent</h3>
       <p>Please verify your account by clicking the link below:</p>
       <a href="${verifyUrl}" style="padding: 10px 20px; background-color: #334e68; color: white; text-decoration: none; border-radius: 5px;">Verify Email</a>
       <p>Or copy and paste this link: ${verifyUrl}</p>
       <p>This link will expire in 24 hours.</p>`
    );

    res.json({
      success: true,
      message: "Verification email resent successfully."
    });

  } catch (err) {
    console.error("Resend verification error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to resend verification email" 
    });
  }
};