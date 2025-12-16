/**
 * Send Test Emails Script for UC-113 & UC-125 Demo
 *
 * Sends test job application emails to your Gmail inbox
 * These emails match the seed data exactly for proper platform detection
 *
 * Run with: npx ts-node scripts/send-test-emails.ts your-email@gmail.com
 */

import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD;

// Test emails using STANDARDIZED format for reliable demo detection
// Format: "Application Received: [Job Title] at [Company]"
// Body contains: "[Platform] - Your application for [Job Title] at [Company] has been received."
const TEST_EMAILS = [
  // ==================== LINKEDIN APPLICATIONS ====================
  {
    subject: "Application Received: Software Engineer at Google",
    senderDisplay: "LinkedIn <jobs-noreply@linkedin.com>",
    bodyText: "LinkedIn - Your application for Software Engineer at Google has been received. Thank you for applying through LinkedIn. The hiring team will review your application and reach out if they'd like to move forward. LinkedIn Corporation",
  },
  {
    subject: "Application Received: Senior Frontend Developer at Meta",
    senderDisplay: "LinkedIn Jobs <jobs-noreply@linkedin.com>",
    bodyText: "LinkedIn - Your application for Senior Frontend Developer at Meta has been received. Track your application status in your LinkedIn Jobs. The hiring team will be notified and may reach out to you directly. LinkedIn",
  },
  {
    subject: "Application Received: Software Development Engineer II at Amazon",
    senderDisplay: "LinkedIn <jobs-noreply@linkedin.com>",
    bodyText: "LinkedIn - Your application for Software Development Engineer II at Amazon has been received. Location: Seattle, WA. Your resume and profile have been shared with the employer. LinkedIn",
  },

  // ==================== INDEED APPLICATIONS ====================
  {
    subject: "Application Received: Full Stack Developer at Stripe",
    senderDisplay: "Indeed <noreply@indeed.com>",
    bodyText: "Indeed - Your application for Full Stack Developer at Stripe has been received. Stripe will contact you if they want to proceed with your application. Keep up the momentum by continuing to search and apply for jobs. Indeed",
  },
  {
    subject: "Application Received: Backend Engineer at Airbnb",
    senderDisplay: "Indeed Jobs <noreply@indeed.com>",
    bodyText: "Indeed - Your application for Backend Engineer at Airbnb has been received. Your Indeed Resume has been sent to Airbnb. Salary range: $150,000 - $200,000 a year. Indeed",
  },

  // ==================== GLASSDOOR APPLICATIONS ====================
  {
    subject: "Application Received: Senior Software Engineer at Netflix",
    senderDisplay: "Glassdoor <noreply@glassdoor.com>",
    bodyText: "Glassdoor - Your application for Senior Software Engineer at Netflix has been received. The hiring team at Netflix will review your application. Netflix is rated 4.2/5 on Glassdoor. Glassdoor",
  },
  {
    subject: "Application Received: Data Engineer at Spotify",
    senderDisplay: "Glassdoor Jobs <jobs@glassdoor.com>",
    bodyText: "Glassdoor - Your application for Data Engineer at Spotify has been received. Your application has been forwarded to the employer. Glassdoor",
  },

  // ==================== ZIPRECRUITER APPLICATIONS ====================
  {
    subject: "Application Received: Cloud Solutions Architect at Microsoft",
    senderDisplay: "ZipRecruiter <alert@ziprecruiter.com>",
    bodyText: "ZipRecruiter - Your application for Cloud Solutions Architect at Microsoft has been received. Microsoft is actively hiring and responds to most applicants within 2 weeks. ZipRecruiter",
  },

  // ==================== GREENHOUSE ATS ====================
  {
    subject: "Application Received: Product Manager at Notion",
    senderDisplay: "Notion Careers <no-reply@greenhouse.io>",
    bodyText: "Greenhouse - Your application for Product Manager at Notion has been received. Thank you for your interest in Notion! Our recruiting team will review it shortly. greenhouse.io",
  },
  {
    subject: "Application Received: Senior Product Designer at Figma",
    senderDisplay: "Figma Recruiting <no-reply@greenhouse.io>",
    bodyText: "Greenhouse - Your application for Senior Product Designer at Figma has been received. We're excited to learn more about you. Our team will be in touch if there's a potential fit. greenhouse.io",
  },

  // ==================== LEVER ATS ====================
  {
    subject: "Application Received: Backend Engineer at Slack",
    senderDisplay: "Slack Careers <no-reply@hire.lever.co>",
    bodyText: "Lever - Your application for Backend Engineer at Slack has been received. We'll review it carefully. If your skills match our needs, a recruiter will reach out to discuss next steps. lever.co",
  },

  // ==================== WORKDAY ATS ====================
  {
    subject: "Application Received: iOS Engineer at Apple",
    senderDisplay: "Apple Careers <apple_careers@myworkday.com>",
    bodyText: "Workday - Your application for iOS Engineer at Apple has been received. We review applications on a rolling basis and will contact you if your qualifications match our current openings. myworkday.com",
  },

  // ==================== COMPANY DIRECT ====================
  {
    subject: "Application Received: Blockchain Engineer at Coinbase",
    senderDisplay: "Coinbase Talent <careers@coinbase.com>",
    bodyText: "Coinbase - Your application for Blockchain Engineer at Coinbase has been received. Our team reviews applications continuously and will reach out if there's a match.",
  },
  {
    subject: "Application Received: Site Reliability Engineer at Discord",
    senderDisplay: "Discord Recruiting <recruiting@discord.com>",
    bodyText: "Discord - Your application for Site Reliability Engineer at Discord has been received. We'll be reviewing applications and will reach out if we think you'd be a great fit.",
  },
];

async function sendTestEmails(recipientEmail: string) {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║     Send Test Emails for UC-113 & UC-125 Demo              ║
║     Email Integration & Multi-Platform Tracking            ║
║     (Matching Seed Data Format)                            ║
╚════════════════════════════════════════════════════════════╝
`);

  if (!EMAIL_USER || !EMAIL_PASSWORD) {
    console.log(`
❌ ERROR: Email credentials not configured

Please ensure your .env file has:
  EMAIL_USER=your-email@gmail.com
  EMAIL_PASSWORD=your-app-password
`);
    return;
  }

  console.log(`📧 Sender: ${EMAIL_USER}`);
  console.log(`📬 Recipient: ${recipientEmail}`);
  console.log(`📨 Emails to send: ${TEST_EMAILS.length}`);
  console.log('');

  // Create transporter
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASSWORD,
    },
  });

  // Verify connection
  try {
    await transporter.verify();
    console.log('✅ Gmail connection verified\n');
  } catch (error: any) {
    console.error('❌ Failed to connect to Gmail:', error.message);
    return;
  }

  // Send emails with delay to avoid rate limiting
  let sent = 0;
  for (let i = 0; i < TEST_EMAILS.length; i++) {
    const email = TEST_EMAILS[i];

    try {
      await transporter.sendMail({
        from: EMAIL_USER,
        replyTo: email.senderDisplay,
        to: recipientEmail,
        subject: email.subject,
        text: email.bodyText,
        html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
          <p style="color: #666; font-size: 12px;">From: ${email.senderDisplay}</p>
          <hr style="border: 1px solid #eee;">
          <p style="font-size: 14px; line-height: 1.6;">${email.bodyText}</p>
        </div>`,
      });

      console.log(`  ✓ Sent: ${email.subject}`);
      sent++;

      // Wait 1 second between emails to avoid rate limiting
      if (i < TEST_EMAILS.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (error: any) {
      console.log(`  ✗ Failed: ${email.subject} - ${error.message}`);
    }
  }

  console.log(`
════════════════════════════════════════════════════════════
✅ Successfully sent ${sent}/${TEST_EMAILS.length} test emails!
════════════════════════════════════════════════════════════

📋 Platforms covered:
   - LinkedIn (3 emails)
   - Indeed (2 emails)
   - Glassdoor (2 emails)
   - ZipRecruiter (1 email)
   - Greenhouse ATS (2 emails)
   - Lever ATS (1 email)
   - Workday ATS (1 email)
   - Company Direct (2 emails)

💡 Next steps:
   1. Check your Gmail inbox for the test emails
   2. Go to JobBuddy → Job Status Tracker
   3. Click "Scan Emails" to detect the new emails
   4. The scanner will detect platforms from email body content
   5. Check "Applications by Platform" for platform stats
`);
}

// Get recipient email from command line
const recipientEmail = process.argv[2];

if (!recipientEmail) {
  console.error(`
❌ Error: Please provide your email address

Usage: npx ts-node scripts/send-test-emails.ts your-email@gmail.com
`);
  process.exit(1);
}

sendTestEmails(recipientEmail);
