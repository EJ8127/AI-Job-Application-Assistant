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
 * Send team invitation email
 */
export async function sendTeamInvitationEmail(
    email: string,
    teamName: string,
    teamType: string,
    role: string,
    inviterName: string,
    inviteToken: string,
    expiresAt: Date
): Promise<void> {
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const inviteLink = `${appUrl}/teams/invite/${inviteToken}`;
    const expiryDate = new Date(expiresAt).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: `You've been invited to join ${teamName}`,
        html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              line-height: 1.6; 
              color: #333; 
              margin: 0;
              padding: 0;
            }
            .container { 
              max-width: 600px; 
              margin: 0 auto; 
              padding: 0;
            }
            .header { 
              background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%);
              color: white; 
              padding: 40px 20px; 
              text-align: center;
              border-radius: 8px 8px 0 0;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
            }
            .content { 
              padding: 40px 30px; 
              background-color: #ffffff;
            }
            .team-info {
              background-color: #f0f9ff;
              border-left: 4px solid #06b6d4;
              padding: 20px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .team-info h2 {
              margin: 0 0 10px 0;
              color: #0c4a6e;
              font-size: 24px;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
              border-bottom: 1px solid #e0f2fe;
            }
            .info-row:last-child {
              border-bottom: none;
            }
            .info-label {
              color: #64748b;
              font-weight: 500;
            }
            .info-value {
              color: #0f172a;
              font-weight: 600;
              text-transform: capitalize;
            }
            .button {
              display: inline-block;
              padding: 16px 40px;
              background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%);
              color: white;
              text-decoration: none;
              border-radius: 8px;
              font-weight: bold;
              font-size: 16px;
              text-align: center;
              margin: 20px 0;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .button:hover {
              box-shadow: 0 6px 8px rgba(0, 0, 0, 0.15);
            }
            .warning-box {
              background-color: #fef3c7;
              border-left: 4px solid #f59e0b;
              padding: 15px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .footer { 
              text-align: center; 
              padding: 30px 20px; 
              font-size: 12px; 
              color: #64748b;
              background-color: #f8fafc;
              border-radius: 0 0 8px 8px;
            }
            .footer a {
              color: #06b6d4;
              text-decoration: none;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 You're Invited!</h1>
            </div>
            <div class="content">
              <p style="font-size: 16px; margin-bottom: 10px;">Hi there,</p>
              <p style="font-size: 16px; line-height: 1.8;">
                <strong>${inviterName}</strong> has invited you to join their team on ATS for Candidates.
              </p>
              
              <div class="team-info">
                <h2>${teamName}</h2>
                <div class="info-row">
                  <span class="info-label">Team Type:</span>
                  <span class="info-value">${teamType.replace(/_/g, ' ')}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Your Role:</span>
                  <span class="info-value">${role}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Invited By:</span>
                  <span class="info-value">${inviterName}</span>
                </div>
              </div>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${inviteLink}" class="button">
                  Accept Invitation & Join Team
                </a>
              </div>

              <div class="warning-box">
                <strong>⏰ Time Sensitive</strong><br>
                This invitation expires on <strong>${expiryDate}</strong>. 
                Make sure to accept it before then!
              </div>

              <p style="color: #64748b; font-size: 14px; line-height: 1.6; margin-top: 30px;">
                If the button above doesn't work, copy and paste this link into your browser:
              </p>
              <p style="background-color: #f1f5f9; padding: 12px; border-radius: 4px; word-break: break-all; font-size: 12px; color: #475569;">
                ${inviteLink}
              </p>

              <p style="color: #64748b; font-size: 14px; margin-top: 30px;">
                If you weren't expecting this invitation or don't want to join this team, you can safely ignore this email.
              </p>
            </div>
            <div class="footer">
              <p>This is an automated message from ATS for Candidates.</p>
              <p style="margin-top: 10px;">
                <a href="${appUrl}">Visit ATS for Candidates</a>
              </p>
              <p style="margin-top: 15px;">&copy; ${new Date().getFullYear()} ATS for Candidates. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Team invitation email sent to ${email}`);
}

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
 * Send scheduled application notification
 */
export async function sendScheduledApplicationNotification(
    email: string,
    userName: string,
    jobTitle: string,
    company: string,
    scheduledTime: Date,
    success: boolean,
    failureReason?: string
): Promise<void> {
    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
        console.warn('Email service not configured. Skipping email notification.');
        return;
    }

    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const formattedTime = new Date(scheduledTime).toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        timeZoneName: 'short'
    });

    const subject = success
        ? `✅ Your application to ${company} has been submitted!`
        : `⚠️ Your scheduled application to ${company} needs attention`;

    const statusHtml = success
        ? `
          <div style="background-color: #d1fae5; border-left: 4px solid #10b981; padding: 20px; margin: 20px 0; border-radius: 4px;">
            <h2 style="color: #065f46; margin: 0 0 10px 0;">✅ Application Successfully Submitted</h2>
            <p style="color: #047857; margin: 0;">Your application for <strong>${jobTitle}</strong> at <strong>${company}</strong> has been automatically submitted on your behalf.</p>
          </div>
        `
        : `
          <div style="background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 20px; margin: 20px 0; border-radius: 4px;">
            <h2 style="color: #991b1b; margin: 0 0 10px 0;">⚠️ Application Submission Failed</h2>
            <p style="color: #b91c1c; margin: 0 0 10px 0;">Your scheduled application for <strong>${jobTitle}</strong> at <strong>${company}</strong> could not be submitted.</p>
            ${failureReason ? `<p style="color: #7f1d1d; margin: 0;"><strong>Reason:</strong> ${failureReason}</p>` : ''}
          </div>
        `;

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject,
        html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header {
              background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%);
              color: white;
              padding: 30px 20px;
              text-align: center;
              border-radius: 8px 8px 0 0;
            }
            .content { padding: 30px; background-color: #ffffff; }
            .footer {
              text-align: center;
              padding: 20px;
              font-size: 12px;
              color: #666;
              background-color: #f8fafc;
              border-radius: 0 0 8px 8px;
            }
            .button {
              display: inline-block;
              padding: 12px 30px;
              background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%);
              color: white;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
              margin: 15px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${success ? '🎉 Application Submitted' : '⚠️ Action Required'}</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              ${statusHtml}
              <p><strong>Job Details:</strong></p>
              <ul>
                <li><strong>Position:</strong> ${jobTitle}</li>
                <li><strong>Company:</strong> ${company}</li>
                <li><strong>Scheduled Time:</strong> ${formattedTime}</li>
              </ul>
              ${success ? `
                <p>Your application materials have been submitted successfully. You can track the status of this application in your dashboard.</p>
              ` : `
                <p>Please review your application and try submitting again, or contact support if you need assistance.</p>
              `}
              <div style="text-align: center; margin: 30px 0;">
                <a href="${appUrl}/jobs" class="button">View Your Applications</a>
              </div>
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
    console.log(`Scheduled application notification sent to ${email}`);
}

/**
 * Send application reminder notification
 */
export async function sendReminderNotification(
    email: string,
    userName: string,
    title: string,
    message: string,
    jobTitle: string,
    company: string
): Promise<void> {
    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
        console.warn('Email service not configured. Skipping email notification.');
        return;
    }

    const appUrl = process.env.APP_URL || 'http://localhost:3000';

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: `🔔 Reminder: ${title}`,
        html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header {
              background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
              color: white;
              padding: 30px 20px;
              text-align: center;
              border-radius: 8px 8px 0 0;
            }
            .content { padding: 30px; background-color: #ffffff; }
            .reminder-box {
              background-color: #fef3c7;
              border-left: 4px solid #f59e0b;
              padding: 20px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .job-info {
              background-color: #f0f9ff;
              padding: 15px;
              border-radius: 4px;
              margin: 15px 0;
            }
            .footer {
              text-align: center;
              padding: 20px;
              font-size: 12px;
              color: #666;
              background-color: #f8fafc;
              border-radius: 0 0 8px 8px;
            }
            .button {
              display: inline-block;
              padding: 12px 30px;
              background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
              color: white;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
              margin: 15px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔔 Application Reminder</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              <div class="reminder-box">
                <h2 style="margin: 0 0 10px 0; color: #92400e;">${title}</h2>
                ${message ? `<p style="margin: 0; color: #78350f;">${message}</p>` : ''}
              </div>
              <div class="job-info">
                <p style="margin: 5px 0;"><strong>Position:</strong> ${jobTitle}</p>
                <p style="margin: 5px 0;"><strong>Company:</strong> ${company}</p>
              </div>
              <p>Don't forget to take action on this application!</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${appUrl}/jobs" class="button">View Application</a>
              </div>
            </div>
            <div class="footer">
              <p>This is an automated reminder from ATS for Candidates.</p>
              <p>&copy; ${new Date().getFullYear()} ATS for Candidates. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Reminder notification sent to ${email}`);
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