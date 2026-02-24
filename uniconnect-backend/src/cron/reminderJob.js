const cron = require("node-cron");
const db = require("../config/db");
const sendEmail = require("../utils/sendEmail");

// Run every day at midnight
cron.schedule("0 0 * * *", async () => {
  console.log("Running reminder job...");

  try {
    const [rows] = await db.query(`
      SELECT s.Email, s.Name, a.ApplicationID, u.Name AS UniversityName
      FROM application a
      JOIN student s ON a.UserID = s.UserID
      JOIN university u ON a.UniversityID = u.UniversityID
      WHERE a.PaymentCompleted = 0 
      AND a.CreatedDate < (NOW() - INTERVAL 30 DAY)
    `);

    for (const row of rows) {
      const emailBody = `
        Hi ${row.Name},

        You started an application for ${row.UniversityName} but have outsanding documents.

        Please log in to UniConnect SA to complete your application before the deadline.

        Regards,
        UniConnect SA Team
      `;
      await sendEmail(row.Email, "Application Reminder", emailBody);
    }

    console.log(`Reminder emails sent: ${rows.length}`);
  } catch (err) {
    console.error("Error running reminder job:", err);
  }
});
