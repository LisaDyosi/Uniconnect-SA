const db = require("../config/db"); 
require("dotenv").config();

async function isAdmin(req, res, next) {
  try {
    if (!req.user || req.user.userType !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: "Admin access required" 
      });
    }

    // Double-check in database
    const [adminRows] = await db.query(
      "SELECT AdminID, Role FROM admin WHERE AdminID = ? AND Email = ?", 
      [req.user.id, req.user.email]
    );
    
    if (adminRows.length === 0) {
      return res.status(403).json({ 
        success: false,
        message: "Admin privileges required" 
      });
    }

    // Add admin details to request
    req.user.adminId = adminRows[0].AdminID;
    req.user.adminRole = adminRows[0].Role;
    next();

  } catch (err) {
    console.error("isAdmin middleware error:", err);
    return res.status(500).json({ 
      success: false,
      message: "Server error in admin check" 
    });
  }
}

module.exports = isAdmin;