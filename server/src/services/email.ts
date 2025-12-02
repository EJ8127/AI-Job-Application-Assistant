import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    },
});

/**
 * Send account deletion confirmation email
 */
export async function sendAccountDeletionEmail(
    email: string,
    userName: string = 'User'
): Promise<void> {
    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: 'Account Deletion Confirmation',
        html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #dc2626; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f9fafb; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Account Deletion Confirmation</h1>
            </div>
            <div class="content">
              <h2>Hi ${userName},</h2>
              <p>This email confirms that your account has been <strong>permanently deleted</strong> from ATS for Candidates.</p>
              
              <p><strong>What this means:</strong></p>
              <ul>
                <li>Your account and all personal data have been removed</li>
                <li>All application history has been deleted</li>
                <li>This action cannot be undone</li>
                <li>You cannot log in with this email address anymore</li>
              </ul>
              
              <p>If you did not request this deletion, please contact our support team immediately.</p>
              
              <p>Thank you for using ATS for Candidates.</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; ${new Date().getFullYear()} ATS for Candidates. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Account deletion email sent to ${email}`);
}

/**
 * Send reference request email to a professional reference
 */
export async function sendReferenceRequestEmail(
    referenceEmail: string,
    referenceName: string,
    requesterName: string,
    requesterEmail: string,
    jobTitle?: string,
    jobCompany?: string,
    requestMessage?: string,
    preparationMaterials?: string,
    talkingPoints?: string[],
    dueDate?: Date
): Promise<void> {
    // Check if email is configured
    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
        console.warn('Email service not configured. Skipping email notification.');
        console.warn('To enable emails, add EMAIL_HOST, EMAIL_USER, EMAIL_PASSWORD, and EMAIL_FROM to .env');
        return;
    }
    const jobInfo = jobTitle && jobCompany
        ? `<p><strong>Position:</strong> ${jobTitle} at ${jobCompany}</p>`
        : '';

    const dueDateInfo = dueDate
        ? `<p><strong>Due Date:</strong> ${new Date(dueDate).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}</p>`
        : '';

    const messageSection = requestMessage
        ? `
          <div style="background-color: #f3f4f6; padding: 15px; border-left: 4px solid #3b82f6; margin: 15px 0;">
            <h3 style="margin-top: 0;">Message from ${requesterName}:</h3>
            <p style="white-space: pre-line;">${requestMessage}</p>
          </div>
        `
        : '';

    const materialsSection = preparationMaterials
        ? `
          <div style="margin: 15px 0;">
            <h3>Preparation Materials:</h3>
            <p style="white-space: pre-line;">${preparationMaterials}</p>
          </div>
        `
        : '';

    const talkingPointsSection = talkingPoints && talkingPoints.length > 0
        ? `
          <div style="margin: 15px 0;">
            <h3>Suggested Talking Points:</h3>
            <ul style="line-height: 1.8;">
              ${talkingPoints.map(point => `<li>${point}</li>`).join('')}
            </ul>
          </div>
        `
        : '';

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: referenceEmail,
        replyTo: requesterEmail,
        subject: `Professional Reference Request from ${requesterName}`,
        html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #3b82f6; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f9fafb; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
            .highlight { background-color: #dbeafe; padding: 10px; border-radius: 5px; margin: 10px 0; }
            h3 { color: #1f2937; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Professional Reference Request</h1>
            </div>
            <div class="content">
              <h2>Hi ${referenceName},</h2>
              <p><strong>${requesterName}</strong> has requested that you serve as a professional reference.</p>

              <div class="highlight">
                ${jobInfo}
                ${dueDateInfo}
                <p><strong>Requester Contact:</strong> ${requesterEmail}</p>
              </div>

              ${messageSection}
              ${materialsSection}
              ${talkingPointsSection}

              <p style="margin-top: 30px;">
                If you're able to provide this reference, ${requesterName} will greatly appreciate your support.
                Please reach out to them directly at <a href="mailto:${requesterEmail}">${requesterEmail}</a> if you have any questions.
              </p>

              <p>Thank you for your time and consideration.</p>
            </div>
            <div class="footer">
              <p>This is an automated message from ATS for Candidates.</p>
              <p>&copy; ${new Date().getFullYear()} ATS for Candidates. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Reference request email sent to ${referenceEmail}`);
}

/**
 * Verify email configuration on startup
 */
export async function verifyEmailConfig(): Promise<boolean> {
    try {
        await transporter.verify();
        console.log('✅ Email server is ready');
        return true;
    } catch (error) {
        console.error('❌ Email server error:', error);
        return false;
    }
}