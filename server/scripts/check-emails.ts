/**
 * Debug script to check tracked emails status
 */
import { prisma } from '../src/db';

async function checkEmails() {
  // Get all tracked emails
  const allEmails = await prisma.trackedEmail.findMany({
    orderBy: { receivedAt: 'desc' },
    take: 50,
  });

  console.log(`\n=== Total Tracked Emails: ${allEmails.length} ===\n`);

  // Count by status
  const withPlatform = allEmails.filter(e => e.platform_detected);
  const withApplication = allEmails.filter(e => e.application_detected);
  const withJobData = allEmails.filter(e => e.extracted_job_data);
  const notLinked = allEmails.filter(e => e.application_detected && !e.jobOpportunityId);

  console.log(`Emails with platform detected: ${withPlatform.length}`);
  console.log(`Emails with application detected: ${withApplication.length}`);
  console.log(`Emails with extracted job data: ${withJobData.length}`);
  console.log(`Application emails NOT linked to job: ${notLinked.length}`);

  console.log('\n=== Application Emails (not linked) ===\n');
  for (const email of notLinked) {
    const jobData = email.extracted_job_data as any;
    console.log(`Platform: ${email.platform_detected || 'none'}`);
    console.log(`Subject: ${email.subject}`);
    console.log(`Company: ${jobData?.company || 'NOT EXTRACTED'}`);
    console.log(`Title: ${jobData?.title || 'NOT EXTRACTED'}`);
    console.log('---');
  }

  await prisma.$disconnect();
}

checkEmails().catch(console.error);
