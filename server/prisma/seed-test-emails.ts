/**
 * Test Email Seeding Script for Platform Applications (UC-125)
 *
 * Seeds test tracked emails that simulate application confirmation emails
 * from various platforms (LinkedIn, Indeed, Glassdoor, etc.)
 *
 * Run with: npx ts-node prisma/seed-test-emails.ts <userId>
 *
 * Example: npx ts-node prisma/seed-test-emails.ts abc123
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Test email data simulating platform confirmation emails
const TEST_EMAILS = [
  // LinkedIn Applications
  {
    subject: "Your application was sent to Google",
    sender: "jobs-noreply@linkedin.com",
    senderName: "LinkedIn",
    snippet: "Thank you for applying to Software Engineer at Google. Your application has been submitted successfully.",
    bodyPreview: "Your application to Software Engineer at Google has been submitted. The hiring team will review your application and reach out if they'd like to move forward. Keep applying - on average, applicants who submit 5+ applications are 3x more likely to get hired.",
    platform_detected: "linkedin",
    application_detected: true,
    extracted_job_data: {
      title: "Software Engineer",
      company: "Google",
      location: "Mountain View, CA",
      platformJobId: "linkedin-3847291234",
      applicationUrl: "https://www.linkedin.com/jobs/view/3847291234"
    },
    emailType: "application_confirmation",
    confidence: 0.95,
  },
  {
    subject: "Application submitted: Senior Frontend Developer at Meta",
    sender: "jobs-noreply@linkedin.com",
    senderName: "LinkedIn Jobs",
    snippet: "You applied to Senior Frontend Developer at Meta. Track your application status in your LinkedIn Jobs.",
    bodyPreview: "Your application to Senior Frontend Developer at Meta has been received. The hiring team will be notified and may reach out to you directly.",
    platform_detected: "linkedin",
    application_detected: true,
    extracted_job_data: {
      title: "Senior Frontend Developer",
      company: "Meta",
      location: "Menlo Park, CA (Remote)",
      platformJobId: "linkedin-9283746512",
      applicationUrl: "https://www.linkedin.com/jobs/view/9283746512"
    },
    emailType: "application_confirmation",
    confidence: 0.92,
  },
  {
    subject: "Your application to Amazon was submitted",
    sender: "jobs-noreply@linkedin.com",
    senderName: "LinkedIn",
    snippet: "Thank you for your interest in the Software Development Engineer II position at Amazon.",
    bodyPreview: "You've successfully applied to Software Development Engineer II at Amazon. Location: Seattle, WA. Your resume and profile have been shared with the employer.",
    platform_detected: "linkedin",
    application_detected: true,
    extracted_job_data: {
      title: "Software Development Engineer II",
      company: "Amazon",
      location: "Seattle, WA",
      platformJobId: "linkedin-5738291047",
      applicationUrl: "https://www.linkedin.com/jobs/view/5738291047"
    },
    emailType: "application_confirmation",
    confidence: 0.94,
  },

  // Indeed Applications
  {
    subject: "Indeed Application: Full Stack Developer at Stripe",
    sender: "noreply@indeed.com",
    senderName: "Indeed",
    snippet: "Your application for Full Stack Developer at Stripe has been submitted.",
    bodyPreview: "Hi! Your application for Full Stack Developer at Stripe has been submitted successfully. Stripe will contact you if they want to proceed with your application. Keep up the momentum by continuing to search and apply for jobs.",
    platform_detected: "indeed",
    application_detected: true,
    extracted_job_data: {
      title: "Full Stack Developer",
      company: "Stripe",
      location: "San Francisco, CA",
      platformJobId: "indeed-a1b2c3d4e5",
      applicationUrl: "https://www.indeed.com/viewjob?jk=a1b2c3d4e5"
    },
    emailType: "application_confirmation",
    confidence: 0.91,
  },
  {
    subject: "You applied to Backend Engineer at Airbnb on Indeed",
    sender: "noreply@indeed.com",
    senderName: "Indeed Jobs",
    snippet: "We've sent your application to Airbnb for the Backend Engineer position.",
    bodyPreview: "Good news! Your Indeed Resume has been sent to Airbnb for the Backend Engineer position. They may contact you directly. Salary range: $150,000 - $200,000 a year.",
    platform_detected: "indeed",
    application_detected: true,
    extracted_job_data: {
      title: "Backend Engineer",
      company: "Airbnb",
      location: "San Francisco, CA (Hybrid)",
      platformJobId: "indeed-x9y8z7w6v5",
      applicationUrl: "https://www.indeed.com/viewjob?jk=x9y8z7w6v5"
    },
    emailType: "application_confirmation",
    confidence: 0.89,
  },

  // Glassdoor Applications
  {
    subject: "Your application to Netflix has been submitted",
    sender: "noreply@glassdoor.com",
    senderName: "Glassdoor",
    snippet: "Thank you for applying to Senior Software Engineer at Netflix through Glassdoor.",
    bodyPreview: "Your application for Senior Software Engineer at Netflix has been submitted. The hiring team at Netflix will review your application. Netflix is rated 4.2/5 on Glassdoor with excellent benefits and compensation.",
    platform_detected: "glassdoor",
    application_detected: true,
    extracted_job_data: {
      title: "Senior Software Engineer",
      company: "Netflix",
      location: "Los Gatos, CA",
      platformJobId: "glassdoor-123456",
      applicationUrl: "https://www.glassdoor.com/job-listing/senior-software-engineer-netflix-123456"
    },
    emailType: "application_confirmation",
    confidence: 0.88,
  },
  {
    subject: "Application Received: Data Engineer at Spotify",
    sender: "jobs@glassdoor.com",
    senderName: "Glassdoor Jobs",
    snippet: "We've received your application for Data Engineer at Spotify.",
    bodyPreview: "Thank you for your interest in the Data Engineer position at Spotify! Your application has been forwarded to the employer. Spotify employees rate their employer 4.0/5 stars.",
    platform_detected: "glassdoor",
    application_detected: true,
    extracted_job_data: {
      title: "Data Engineer",
      company: "Spotify",
      location: "New York, NY (Remote)",
      platformJobId: "glassdoor-789012",
      applicationUrl: "https://www.glassdoor.com/job-listing/data-engineer-spotify-789012"
    },
    emailType: "application_confirmation",
    confidence: 0.87,
  },

  // ZipRecruiter Applications
  {
    subject: "ZipRecruiter: Application sent to Microsoft",
    sender: "alert@ziprecruiter.com",
    senderName: "ZipRecruiter",
    snippet: "Your application for Cloud Solutions Architect at Microsoft has been sent.",
    bodyPreview: "Great news! Your application for Cloud Solutions Architect at Microsoft has been delivered. Microsoft is actively hiring and responds to most applicants within 2 weeks.",
    platform_detected: "ziprecruiter",
    application_detected: true,
    extracted_job_data: {
      title: "Cloud Solutions Architect",
      company: "Microsoft",
      location: "Redmond, WA (Hybrid)",
      platformJobId: "ziprecruiter-zr123",
      applicationUrl: "https://www.ziprecruiter.com/jobs/microsoft/cloud-solutions-architect-zr123"
    },
    emailType: "application_confirmation",
    confidence: 0.86,
  },

  // Greenhouse ATS (direct company application)
  {
    subject: "Application Received - Product Manager at Notion",
    sender: "no-reply@greenhouse.io",
    senderName: "Notion Careers",
    snippet: "Thank you for your interest in Notion! We have received your application for Product Manager.",
    bodyPreview: "Dear Applicant, Thank you for your interest in the Product Manager position at Notion. We have received your application and our recruiting team will review it shortly. We appreciate your patience as we carefully consider all candidates.",
    platform_detected: "greenhouse",
    application_detected: true,
    extracted_job_data: {
      title: "Product Manager",
      company: "Notion",
      location: "San Francisco, CA (Hybrid)",
      platformJobId: "greenhouse-notion-pm-2024",
      applicationUrl: "https://boards.greenhouse.io/notion/jobs/pm-2024"
    },
    emailType: "application_confirmation",
    confidence: 0.93,
  },
  {
    subject: "Your application to Figma",
    sender: "no-reply@greenhouse.io",
    senderName: "Figma Recruiting",
    snippet: "We've received your application for Senior Product Designer.",
    bodyPreview: "Thank you for applying to the Senior Product Designer role at Figma! We're excited to learn more about you. Our team will review your application and be in touch if there's a potential fit.",
    platform_detected: "greenhouse",
    application_detected: true,
    extracted_job_data: {
      title: "Senior Product Designer",
      company: "Figma",
      location: "San Francisco, CA",
      platformJobId: "greenhouse-figma-spd-456",
      applicationUrl: "https://boards.greenhouse.io/figma/jobs/spd-456"
    },
    emailType: "application_confirmation",
    confidence: 0.91,
  },

  // Lever ATS
  {
    subject: "Application Confirmation - Slack",
    sender: "no-reply@hire.lever.co",
    senderName: "Slack Careers",
    snippet: "Thank you for applying to the Backend Engineer position at Slack.",
    bodyPreview: "Hi there! Thanks for your interest in the Backend Engineer role at Slack. We've received your application and will review it carefully. If your skills match our needs, a recruiter will reach out to discuss next steps.",
    platform_detected: "lever",
    application_detected: true,
    extracted_job_data: {
      title: "Backend Engineer",
      company: "Slack",
      location: "San Francisco, CA (Remote)",
      platformJobId: "lever-slack-be-789",
      applicationUrl: "https://jobs.lever.co/slack/backend-engineer-789"
    },
    emailType: "application_confirmation",
    confidence: 0.90,
  },

  // Workday ATS
  {
    subject: "Your application has been received - Apple",
    sender: "apple_careers@myworkday.com",
    senderName: "Apple Careers",
    snippet: "Thank you for applying to the iOS Engineer position at Apple.",
    bodyPreview: "Dear Candidate, Thank you for your interest in Apple. Your application for iOS Engineer has been successfully submitted. We review applications on a rolling basis and will contact you if your qualifications match our current openings.",
    platform_detected: "workday",
    application_detected: true,
    extracted_job_data: {
      title: "iOS Engineer",
      company: "Apple",
      location: "Cupertino, CA",
      platformJobId: "workday-apple-ios-2024",
      applicationUrl: null
    },
    emailType: "application_confirmation",
    confidence: 0.88,
  },

  // Company Direct (simulating direct career page applications)
  {
    subject: "Thank you for applying to Coinbase",
    sender: "careers@coinbase.com",
    senderName: "Coinbase Talent",
    snippet: "We've received your application for Blockchain Engineer.",
    bodyPreview: "Thank you for your interest in Coinbase! We've received your application for the Blockchain Engineer role. Our team reviews applications continuously and will reach out if there's a match.",
    platform_detected: "company_site",
    application_detected: true,
    extracted_job_data: {
      title: "Blockchain Engineer",
      company: "Coinbase",
      location: "Remote (US)",
      platformJobId: null,
      applicationUrl: "https://coinbase.com/careers/blockchain-engineer"
    },
    emailType: "application_confirmation",
    confidence: 0.85,
  },
  {
    subject: "Application Received: Site Reliability Engineer at Discord",
    sender: "recruiting@discord.com",
    senderName: "Discord Recruiting",
    snippet: "Your application for Site Reliability Engineer has been submitted.",
    bodyPreview: "Hey there! Thanks for applying to Discord for the Site Reliability Engineer position. We're stoked you're interested in joining our team! We'll be reviewing applications and will reach out if we think you'd be a great fit.",
    platform_detected: "company_site",
    application_detected: true,
    extracted_job_data: {
      title: "Site Reliability Engineer",
      company: "Discord",
      location: "San Francisco, CA (Hybrid)",
      platformJobId: null,
      applicationUrl: "https://discord.com/jobs/sre"
    },
    emailType: "application_confirmation",
    confidence: 0.84,
  },
];

async function seedTestEmails(userId: string) {
  console.log('🌱 Starting test email seeding for Platform Applications...');
  console.log(`📧 User ID: ${userId}`);
  console.log('='.repeat(80));

  try {
    // Check if user has Gmail integration
    let gmailIntegration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!gmailIntegration) {
      console.log('⚠️  No Gmail integration found for user. Creating mock integration...');
      gmailIntegration = await prisma.gmailIntegration.create({
        data: {
          userId,
          email: 'test@example.com',
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
          tokenExpiry: new Date(Date.now() + 3600000),
          lastScanAt: new Date(),
          scanningEnabled: true,
          isActive: true,
        },
      });
      console.log('✓ Mock Gmail integration created');
    }

    console.log(`\n📬 Seeding ${TEST_EMAILS.length} test emails...\n`);

    let created = 0;
    const baseDate = new Date();

    for (let i = 0; i < TEST_EMAILS.length; i++) {
      const emailData = TEST_EMAILS[i];
      const receivedAt = new Date(baseDate.getTime() - (i * 2 * 24 * 60 * 60 * 1000)); // Spread over past days

      try {
        await prisma.trackedEmail.create({
          data: {
            gmailIntegrationId: gmailIntegration.id,
            gmailMessageId: `test-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 9)}`,
            threadId: `test-thread-${i}`,
            subject: emailData.subject,
            sender: emailData.sender,
            senderName: emailData.senderName,
            snippet: emailData.snippet,
            bodyPreview: emailData.bodyPreview,
            receivedAt,
            emailType: emailData.emailType,
            confidence: emailData.confidence,
            platform_detected: emailData.platform_detected,
            application_detected: emailData.application_detected,
            extracted_job_data: emailData.extracted_job_data,
            isProcessed: true,
            isRead: false,
            isArchived: false,
          },
        });

        const platform = emailData.platform_detected?.toUpperCase() || 'UNKNOWN';
        const company = emailData.extracted_job_data?.company || 'Unknown';
        const title = emailData.extracted_job_data?.title || 'Unknown Position';
        console.log(`  ✓ [${platform}] ${title} at ${company}`);
        created++;
      } catch (error: any) {
        console.log(`  ✗ Failed to create email: ${error.message}`);
      }
    }

    console.log('\n='.repeat(80));
    console.log(`✓ Successfully created ${created}/${TEST_EMAILS.length} test emails!`);
    console.log('='.repeat(80));
    console.log('\n📋 Summary by Platform:');

    const platformCounts: Record<string, number> = {};
    TEST_EMAILS.forEach(e => {
      const p = e.platform_detected || 'unknown';
      platformCounts[p] = (platformCounts[p] || 0) + 1;
    });

    Object.entries(platformCounts).forEach(([platform, count]) => {
      console.log(`   ${platform}: ${count} emails`);
    });

    console.log('\n💡 Next steps:');
    console.log('   1. Go to Job Status Tracker in the app');
    console.log('   2. The "Pending Import" count should show the new emails');
    console.log('   3. Click "Add Application" on any email to import it');
    console.log('   4. Check "Applications by Platform" to see platform stats');
    console.log('   5. Use "Export CSV" to download all applications');

  } catch (error) {
    console.error('✗ Seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Get userId from command line
const userId = process.argv[2];

if (!userId) {
  console.error('❌ Error: Please provide a userId');
  console.error('Usage: npx ts-node prisma/seed-test-emails.ts <userId>');
  console.error('Example: npx ts-node prisma/seed-test-emails.ts abc123xyz');
  process.exit(1);
}

seedTestEmails(userId);
