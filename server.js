require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Check configuration
if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your-gmail-email@gmail.com') {
  console.warn('WARNING: Please configure your actual Gmail address in the .env file.');
}

// Nodemailer transport using Gmail SMTP
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true for port 465, false for port 587 (TLS)
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('SMTP Connection Error:', error);
  } else {
    console.log('SMTP Server is ready to take our messages');
  }
});

// Endpoint to handle form submissions
app.post('/api/contact', async (req, res) => {
  const { fname, lname, email, service, message } = req.body;

  if (!fname || !lname || !email || !service || !message) {
    return res.status(400).json({ success: false, error: 'All fields are required' });
  }

  // Development Fallback: If running with default placeholder email, log to console and simulate success
  if (process.env.EMAIL_USER === 'your-gmail-email@gmail.com') {
    console.log('\n--- DEVELOPMENT MODE (PLACEHOLDER EMAIL) ---');
    console.log('Form submission received:');
    console.log(`Name:    ${fname} ${lname}`);
    console.log(`Email:   ${email}`);
    console.log(`Service: ${service}`);
    console.log(`Message: ${message}`);
    console.log('---------------------------------------------\n');
    return res.status(200).json({ success: true, devMode: true });
  }

  // HTML email layout for the inquiry notification
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e3e8ee; border-radius: 8px; background-color: #ffffff;">
      <h2 style="color: #533afd; margin-bottom: 20px; border-bottom: 2px solid #533afd; padding-bottom: 10px;">New Contact Inquiry</h2>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px 0; font-weight: bold; color: #0d253d; width: 150px;">Name:</td>
          <td style="padding: 8px 0; color: #273951;">${fname} ${lname}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold; color: #0d253d;">Email:</td>
          <td style="padding: 8px 0; color: #273951;"><a href="mailto:${email}" style="color: #533afd; text-decoration: none;">${email}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold; color: #0d253d;">Service:</td>
          <td style="padding: 8px 0; color: #273951;"><span style="background-color: #b9b9f9; color: #4434d4; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${service.toUpperCase()}</span></td>
        </tr>
      </table>
      
      <div style="background-color: #f6f9fc; padding: 15px; border-radius: 6px; border-left: 4px solid #533afd; margin-top: 10px;">
        <h4 style="margin-top: 0; color: #0d253d; margin-bottom: 8px;">Project Details:</h4>
        <p style="margin: 0; color: #273951; line-height: 1.5; white-space: pre-wrap;">${message}</p>
      </div>
      
      <div style="margin-top: 30px; font-size: 11px; color: #64748d; text-align: center; border-top: 1px solid #e3e8ee; padding-top: 15px;">
        Sent automatically from KreviaTech SMTP Client.
      </div>
    </div>
  `;

  const mailOptions = {
    from: `"KreviaTech Website" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER, // Send it to yourself
    replyTo: email,             // Set Reply-To to the person who submitted the form
    subject: `📩 New Project Request: ${service} (${fname} ${lname})`,
    html: htmlContent
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Nodemailer Error:', error);
    return res.status(500).json({ success: false, error: 'Failed to send email. Check server logs.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
