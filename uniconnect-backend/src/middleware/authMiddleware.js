const jwt = require("jsonwebtoken");
const db = require("../config/db");
require("dotenv").config();

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers["authorization"] || req.headers["Authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: "Access token is required" 
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists in database
    let user = null;
    
    if (decoded.userType === 'admin') {
      const [adminRows] = await db.query(
        "SELECT AdminID, Name, Email, Role FROM admin WHERE AdminID = ? AND Email = ?",
        [decoded.id, decoded.email]
      );
      
      if (adminRows.length > 0) {
        user = {
          id: adminRows[0].AdminID,
          name: adminRows[0].Name,
          email: adminRows[0].Email,
          userType: 'admin',
          role: adminRows[0].Role
        };
      }
    } else if (decoded.userType === 'student') {
      const [studentRows] = await db.query(
        "SELECT UserID, Name, Email, EmailVerified FROM student WHERE UserID = ? AND Email = ?",
        [decoded.id, decoded.email]
      );
      
      if (studentRows.length > 0) {
        user = {
          id: studentRows[0].UserID,
          name: studentRows[0].Name,
          email: studentRows[0].Email,
          userType: 'student',
          emailVerified: studentRows[0].EmailVerified
        };
      }
    }

    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "User no longer exists or token is invalid" 
      });
    }

    // Add user to request object
    req.user = user;
    next();

  } catch (error) {
    console.error("Auth middleware error:", error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false,
        message: "Invalid token" 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false,
        message: "Token has expired" 
      });
    }
    
    return res.status(500).json({ 
      success: false,
      message: "Authentication error" 
    });
  }
}

module.exports = authenticateToken;