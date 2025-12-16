/**
 * Production Database Seeding Script for UC-140
 *
 * This script seeds the database with sample content for new users:
 * - Sample job postings for demonstration
 * - Resume and cover letter templates
 * - Interview questions bank
 * - Getting started guide content
 *
 * Run with: npx ts-node prisma/seed-production.ts
 * Or add to package.json: "prisma:seed:prod": "ts-node prisma/seed-production.ts"
 */

import { PrismaClient } from '@prisma/client';
import {
  SAMPLE_JOB_POSTINGS,
  INTERVIEW_QUESTIONS_BANK,
  RESUME_TEMPLATES,
  COVER_LETTER_TEMPLATES,
  GETTING_STARTED_GUIDE,
  TERMS_OF_SERVICE,
  PRIVACY_POLICY,
} from './production-seed-data';

const prisma = new PrismaClient();

/**
 * Create a demo user for sample data
 * This user will own all the demo content
 */
async function createDemoUser() {
  console.log('\n📝 Creating demo user...');

  // Check if demo user already exists
  const existingUser = await prisma.userProfile.findUnique({
    where: { userId: 'demo-user-seed' },
  });

  if (existingUser) {
    console.log('✓ Demo user already exists');
    return existingUser;
  }

  // Create demo user
  const demoUser = await prisma.userProfile.create({
    data: {
      userId: 'demo-user-seed',
      email: 'demo@example.com',
      firstName: 'Demo',
      lastName: 'User',
      phone_number: '(555) 123-4567',
      locationCity: 'San Francisco',
      locationState: 'CA',
      locationCountry: 'USA',
      headline: 'Software Engineer',
      bio: 'This is a demo account with sample data to help you get started.',
      portfolioUrl: 'https://example.com',
      linkedinUrl: 'https://linkedin.com/in/demo',
      githubUrl: 'https://github.com/demo',
    },
  });

  console.log('✓ Demo user created');
  return demoUser;
}

/**
 * Seed sample job postings
 */
async function seedJobPostings(userId: string) {
  console.log('\n📋 Seeding sample job postings...');

  let createdCount = 0;
  let skippedCount = 0;

  for (const jobData of SAMPLE_JOB_POSTINGS) {
    try {
      // Check if job already exists
      const existing = await prisma.jobOpportunity.findFirst({
        where: {
          title: jobData.title,
          company: jobData.company,
          userId: userId,
        },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      await prisma.jobOpportunity.create({
        data: {
          userId: userId,
          title: jobData.title,
          company: jobData.company,
          location: jobData.location,
          description: jobData.description,
          industry: jobData.industry,
          jobType: jobData.employmentType || 'full-time',
          currentStatus: 'interested',
          deadline: jobData.applicationDeadline,
          personalNotes: `Sample job posting for demonstration purposes.\n\nSkills: ${jobData.skills?.join(', ')}\nExperience Level: ${jobData.experienceLevel}`,
        },
      });

      createdCount++;
    } catch (error) {
      console.error(`  ✗ Error creating job "${jobData.title}":`, error);
    }
  }

  console.log(`✓ Created ${createdCount} sample job postings (${skippedCount} already existed)`);
}

/**
 * Seed resume templates
 */
async function seedResumeTemplates() {
  console.log('\n📄 Seeding resume templates...');

  let createdCount = 0;
  let skippedCount = 0;

  for (const template of RESUME_TEMPLATES) {
    try {
      // Check if template already exists
      const existing = await prisma.resumeTemplate.findFirst({
        where: { name: template.name },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      await prisma.resumeTemplate.create({
        data: {
          name: template.name,
          description: template.description,
          type: template.category,
          structure: {
            content: template.content,
            sections: ['header', 'summary', 'experience', 'education', 'skills', 'projects'],
          },
          isActive: true,
        },
      });

      createdCount++;
    } catch (error) {
      console.error(`  ✗ Error creating template "${template.name}":`, error);
    }
  }

  console.log(`✓ Created ${createdCount} resume templates (${skippedCount} already existed)`);
}

/**
 * Seed cover letter templates
 * Note: Using raw query to insert into cover_letters table as it may not have a template concept
 * We'll store these as examples for a demo user
 */
async function seedCoverLetterTemplates(userId: string) {
  console.log('\n✉️  Seeding cover letter templates...');

  let createdCount = 0;
  let skippedCount = 0;

  for (const template of COVER_LETTER_TEMPLATES) {
    try {
      // Check if template already exists
      const existing = await prisma.cover_letters.findFirst({
        where: {
          user_id: userId,
          title: `Template: ${template.name}`,
        },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      await prisma.cover_letters.create({
        data: {
          user_id: userId,
          title: `Template: ${template.name}`,
          content: {
            text: template.content,
            category: template.category,
          },
        },
      });

      createdCount++;
    } catch (error) {
      console.error(`  ✗ Error creating cover letter template "${template.name}":`, error);
    }
  }

  console.log(`✓ Created ${createdCount} cover letter templates (${skippedCount} already existed)`);
}

/**
 * Create a JSON file with interview questions bank
 * This can be imported by the frontend for the interview prep feature
 */
async function createInterviewQuestionsFile() {
  console.log('\n❓ Creating interview questions bank file...');

  const fs = require('fs');
  const path = require('path');

  const questionsDir = path.join(__dirname, '..', 'data');
  const questionsFile = path.join(questionsDir, 'interview-questions.json');

  try {
    // Create data directory if it doesn't exist
    if (!fs.existsSync(questionsDir)) {
      fs.mkdirSync(questionsDir, { recursive: true });
    }

    // Write questions to JSON file
    fs.writeFileSync(
      questionsFile,
      JSON.stringify(INTERVIEW_QUESTIONS_BANK, null, 2),
      'utf8'
    );

    const totalQuestions = Object.values(INTERVIEW_QUESTIONS_BANK).reduce(
      (sum, category: any) => sum + category.length,
      0
    );

    console.log(`✓ Created interview questions file with ${totalQuestions} questions`);
    console.log(`  Location: ${questionsFile}`);
  } catch (error) {
    console.error('  ✗ Error creating interview questions file:', error);
  }
}

/**
 * Create getting started guide file
 */
async function createGettingStartedGuide() {
  console.log('\n📚 Creating getting started guide...');

  const fs = require('fs');
  const path = require('path');

  const guideDir = path.join(__dirname, '..', 'data');
  const guideFile = path.join(guideDir, 'getting-started.json');

  try {
    // Create data directory if it doesn't exist
    if (!fs.existsSync(guideDir)) {
      fs.mkdirSync(guideDir, { recursive: true });
    }

    // Write guide to JSON file
    fs.writeFileSync(
      guideFile,
      JSON.stringify(GETTING_STARTED_GUIDE, null, 2),
      'utf8'
    );

    console.log(`✓ Created getting started guide with ${GETTING_STARTED_GUIDE.sections.length} sections`);
    console.log(`  Location: ${guideFile}`);
  } catch (error) {
    console.error('  ✗ Error creating getting started guide:', error);
  }
}

/**
 * Create terms of service and privacy policy files
 */
async function createLegalDocuments() {
  console.log('\n⚖️  Creating legal documents...');

  const fs = require('fs');
  const path = require('path');

  const docsDir = path.join(__dirname, '..', 'data', 'legal');

  try {
    // Create legal directory if it doesn't exist
    if (!fs.existsSync(docsDir)) {
      fs.mkdirSync(docsDir, { recursive: true });
    }

    // Write terms of service
    fs.writeFileSync(
      path.join(docsDir, 'terms-of-service.md'),
      TERMS_OF_SERVICE,
      'utf8'
    );

    // Write privacy policy
    fs.writeFileSync(
      path.join(docsDir, 'privacy-policy.md'),
      PRIVACY_POLICY,
      'utf8'
    );

    console.log('✓ Created legal documents');
    console.log(`  - Terms of Service: ${path.join(docsDir, 'terms-of-service.md')}`);
    console.log(`  - Privacy Policy: ${path.join(docsDir, 'privacy-policy.md')}`);
  } catch (error) {
    console.error('  ✗ Error creating legal documents:', error);
  }
}

/**
 * Create skills taxonomy file for autocomplete
 */
async function createSkillsTaxonomy() {
  console.log('\n🎯 Creating skills taxonomy...');

  const fs = require('fs');
  const path = require('path');

  const dataDir = path.join(__dirname, '..', 'data');
  const skillsFile = path.join(dataDir, 'skills-taxonomy.json');

  // Import from existing seed data
  const { REFERENCE_DATA } = require('./seed');

  const skillsTaxonomy = {
    skills: REFERENCE_DATA.skills.sort(),
    industries: REFERENCE_DATA.industries.sort(),
    jobTitles: REFERENCE_DATA.jobTitles.sort(),
    careerLevels: REFERENCE_DATA.careerLevels,
    workTypes: REFERENCE_DATA.workTypes,
    workLocations: REFERENCE_DATA.workLocations,
  };

  try {
    // Create data directory if it doesn't exist
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Write taxonomy to JSON file
    fs.writeFileSync(
      skillsFile,
      JSON.stringify(skillsTaxonomy, null, 2),
      'utf8'
    );

    console.log(`✓ Created skills taxonomy with ${REFERENCE_DATA.skills.length} skills`);
    console.log(`  Location: ${skillsFile}`);
  } catch (error) {
    console.error('  ✗ Error creating skills taxonomy:', error);
  }
}

/**
 * Main seeding function
 */
async function main() {
  console.log('🌱 Starting production database seeding (UC-140)...');
  console.log('='.repeat(80));

  try {
    // Connect to database
    await prisma.$connect();
    console.log('✓ Database connected');

    // Create demo user
    const demoUser = await createDemoUser();

    // Seed database tables
    await seedJobPostings(demoUser.userId);
    await seedResumeTemplates();
    await seedCoverLetterTemplates(demoUser.userId);

    // Create data files for frontend
    await createInterviewQuestionsFile();
    await createGettingStartedGuide();
    await createLegalDocuments();
    await createSkillsTaxonomy();

    console.log('\n' + '='.repeat(80));
    console.log('✅ Production seeding completed successfully!');
    console.log('='.repeat(80));
    console.log('\n📊 Summary:');
    console.log(`  • ${SAMPLE_JOB_POSTINGS.length} sample job postings`);
    console.log(`  • ${RESUME_TEMPLATES.length} resume templates`);
    console.log(`  • ${COVER_LETTER_TEMPLATES.length} cover letter templates`);
    const totalQuestions = Object.values(INTERVIEW_QUESTIONS_BANK).reduce(
      (sum, category: any) => sum + category.length,
      0
    );
    console.log(`  • ${totalQuestions} interview questions across ${Object.keys(INTERVIEW_QUESTIONS_BANK).length} categories`);
    console.log(`  • Getting started guide with ${GETTING_STARTED_GUIDE.sections.length} sections`);
    console.log(`  • Legal documents (Terms of Service, Privacy Policy)`);
    console.log(`  • Skills taxonomy for autocomplete`);
    console.log('\n💡 Next steps:');
    console.log('  1. Create API endpoints to serve the data files');
    console.log('  2. Build frontend components to display templates and guides');
    console.log('  3. Implement interview prep feature with questions bank');
    console.log('  4. Add legal pages for ToS and Privacy Policy');
    console.log('='.repeat(80));
  } catch (error) {
    console.error('\n✗ Production seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeding function
main()
  .catch((error) => {
    console.error('Fatal error during production seeding:', error);
    process.exit(1);
  });
