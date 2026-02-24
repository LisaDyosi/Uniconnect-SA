const nodemailer = require('nodemailer');

// Create email transporter with better configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: false // For self-signed certificates
    },
    // Gmail-specific settings
    pool: true, // Use pooled connections
    maxConnections: 1,
    maxMessages: 10
  });
};

/**
 * Send email function with better error handling
 */
const sendEmail = async (options) => {
  let transporter;
  
  try {
    console.log('Attempting to send email to:', options.to);
    console.log('SMTP Host:', process.env.SMTP_HOST || 'smtp.gmail.com');
    console.log('SMTP User:', process.env.SMTP_USER ? 'Set' : 'Not set');
    
    transporter = createTransporter();
    
    // Verify connection configuration
    await transporter.verify();
    console.log('SMTP connection verified successfully');
    
    const mailOptions = {
      from: process.env.SMTP_FROM || `"UniConnect SA" <${process.env.SMTP_USER}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return info;
    
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    console.error('Error details:', {
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
      response: error.response
    });
    
    // Provide more helpful error messages
    let errorMessage = 'Failed to send email';
    
    if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed. Check your SMTP_USER and SMTP_PASS in .env file';
    } else if (error.code === 'ECONNREFUSED') {
      errorMessage = `Cannot connect to email server at ${process.env.SMTP_HOST || 'smtp.gmail.com'}:${process.env.SMTP_PORT || 587}`;
    } else if (error.code === 'ENOTFOUND') {
      errorMessage = `Email server not found: ${process.env.SMTP_HOST || 'smtp.gmail.com'}`;
    }
    
    console.error('Help:', errorMessage);
    
    // Don't crash the application if email fails
    // Just log the error and continue
    return { 
      success: false, 
      message: errorMessage,
      originalError: error.message 
    };
  } finally {
    if (transporter) {
      transporter.close();
    }
  }
};

/**
 * Send application submitted email (doesn't fail if email sending fails)
 */
const sendApplicationSubmittedEmail = async (studentEmail, studentName, universityName, courseName, applicationId) => {
  try {
    const subject = `Application Submitted - ${universityName}`;
    
    const text = `
Hi ${studentName},

Your application has been successfully submitted to ${universityName} for the ${courseName} program.

Application Reference: ${applicationId}
Current Status: Pending

Please note:
- If the university requires an application fee, make sure to upload proof of payment as soon as possible.
- Missing documents or proof of payment may delay your application review.

You will receive email notifications whenever your application status changes.

Thank you for applying through UniConnect SA!

Best regards,  
UniConnect SA Team
`;

    // Try to send email, but don't fail if it doesn't work
    const result = await sendEmail({
      to: studentEmail,
      subject,
      text,
    });
    
    if (result.success === false) {
      console.log('⚠️ Email sending failed, but application was created successfully');
      console.log('Application created for:', studentName, '(', studentEmail, ')');
      return { emailSent: false, error: result.message };
    }
    
    return { emailSent: true };
    
  } catch (error) {
    console.error('Error in sendApplicationSubmittedEmail:', error);
    return { emailSent: false, error: error.message };
  }
};


/**
 * Send application status update email
 * @param {string} studentEmail - Student email address
 * @param {string} studentName - Student name
 * @param {string} universityName - University name
 * @param {string} courseName - Course name
 * @param {string} status - Application status (Accepted/Rejected/Pending)
 */
const sendApplicationStatusEmail = async (studentEmail, studentName, universityName, courseName, status) => {
  const subject = `Application Status Update - ${universityName}`;
  
  const text = `
Dear ${studentName},

Your application for ${courseName} at ${universityName} has been updated.

Status: ${status}

Thank you for using UniConnect SA.

Best regards,
UniConnect SA Team
  `;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #102a43; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background: #f8f9fa; }
    .status { 
      padding: 10px; 
      margin: 10px 0; 
      border-radius: 5px; 
      font-weight: bold;
      text-align: center;
    }
    .accepted { background: #d4edda; color: #155724; }
    .rejected { background: #f8d7da; color: #721c24; }
    .pending { background: #fff3cd; color: #856404; }
    .footer { margin-top: 20px; padding: 10px; text-align: center; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>UniConnect SA</h1>
    </div>
    <div class="content">
      <h2>Application Status Update</h2>
      <p>Dear ${studentName},</p>
      <p>Your application for <strong>${courseName}</strong> at <strong>${universityName}</strong> has been updated.</p>
      
      <div class="status ${status.toLowerCase()}">
        Status: ${status}
      </div>
      
      <p>You can log in to your UniConnect SA account to view more details about your application.</p>
      
      <p>Thank you for using UniConnect SA.</p>
    </div>
    <div class="footer">
      <p>Best regards,<br>UniConnect SA Team</p>
    </div>
  </div>
</body>
</html>
  `;

  return await sendEmail({
    to: studentEmail,
    subject,
    text,
    html,
  });
};

/**
 * Send application reminder email
 * @param {string} studentEmail - Student email address
 * @param {string} studentName - Student name
 * @param {string} universityName - University name
 * @param {string} courseName - Course name
 */
const sendApplicationReminderEmail = async (studentEmail, studentName, universityName, courseName) => {
  const subject = `Application Reminder - ${universityName}`;
  
  const text = `
Dear ${studentName},

This is a reminder that your application for ${courseName} at ${universityName} is still being processed.

We will notify you as soon as there are any updates.

Thank you for your patience.

Best regards,
UniConnect SA Team
  `;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #102a43; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background: #f8f9fa; }
    .reminder { background: #e7f3ff; padding: 15px; border-radius: 5px; margin: 15px 0; }
    .footer { margin-top: 20px; padding: 10px; text-align: center; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>UniConnect SA</h1>
    </div>
    <div class="content">
      <h2>Application Reminder</h2>
      <p>Dear ${studentName},</p>
      
      <div class="reminder">
        <p>This is a reminder that your application for <strong>${courseName}</strong> at <strong>${universityName}</strong> is still being processed.</p>
      </div>
      
      <p>We will notify you as soon as there are any updates to your application status.</p>
      <p>Thank you for your patience.</p>
    </div>
    <div class="footer">
      <p>Best regards,<br>UniConnect SA Team</p>
    </div>
  </div>
</body>
</html>
  `;

  return await sendEmail({
    to: studentEmail,
    subject,
    text,
    html,
  });
};

module.exports = {
  sendEmail,
  sendApplicationStatusEmail,
  sendApplicationReminderEmail,
};