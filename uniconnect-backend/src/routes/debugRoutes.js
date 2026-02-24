const express = require("express");
const router = express.Router();

console.log("=== DEBUG: Loading studentController ===");
const studentController = require("../controllers/studentController");

// Check each function
console.log("studentController object:", typeof studentController);
console.log("Keys in studentController:", Object.keys(studentController));

const functionsToCheck = [
  'getProfile',
  'updateProfile', 
  'getExtraProfile',
  'upsertExtraProfile',
  'getDocuments',
  'uploadStudentDocument'
];

functionsToCheck.forEach(funcName => {
  const func = studentController[funcName];
  console.log(`${funcName}:`, typeof func);
  if (typeof func !== 'function') {
    console.error(`❌ ${funcName} is NOT a function!`);
    console.error(`   Value:`, func);
  }
});

console.log("=== DEBUG: Done checking studentController ===");

// Export a simple test route
router.get("/test", (req, res) => {
  res.json({ message: "Debug route works", studentController: Object.keys(studentController) });
});

module.exports = router;