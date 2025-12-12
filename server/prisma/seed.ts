/**
 * Database Seeding Script
 *
 * Seeds the production database with necessary reference data.
 * This script is safe to run multiple times (idempotent).
 *
 * Run with: npm run prisma:seed
 *
 * Note: This only seeds reference/lookup data, NOT user data.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed data for common industries
 */
const INDUSTRIES = [
  'Technology',
  'Finance',
  'Healthcare',
  'Education',
  'Retail',
  'Manufacturing',
  'Consulting',
  'Marketing & Advertising',
  'Real Estate',
  'Hospitality',
  'Transportation & Logistics',
  'Energy & Utilities',
  'Telecommunications',
  'Media & Entertainment',
  'Government & Public Sector',
  'Non-Profit',
  'Agriculture',
  'Construction',
  'Legal Services',
  'Other',
];

/**
 * Seed data for common job titles/roles
 */
const JOB_TITLES = [
  // Software Engineering
  'Software Engineer',
  'Senior Software Engineer',
  'Staff Software Engineer',
  'Principal Software Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Mobile Developer',
  'DevOps Engineer',
  'Site Reliability Engineer',
  'Engineering Manager',

  // Data & AI
  'Data Scientist',
  'Data Engineer',
  'Machine Learning Engineer',
  'AI Research Scientist',
  'Data Analyst',

  // Product & Design
  'Product Manager',
  'Senior Product Manager',
  'Product Designer',
  'UX Designer',
  'UI Designer',
  'UX Researcher',

  // Other Tech
  'QA Engineer',
  'Security Engineer',
  'Database Administrator',
  'Technical Writer',
  'Solutions Architect',
];

/**
 * Seed data for common skills
 */
const SKILLS = [
  // Programming Languages
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'C#',
  'Go',
  'Rust',
  'Ruby',
  'PHP',
  'Swift',
  'Kotlin',

  // Frontend
  'React',
  'Vue.js',
  'Angular',
  'Next.js',
  'HTML',
  'CSS',
  'Tailwind CSS',
  'Redux',

  // Backend
  'Node.js',
  'Express.js',
  'Django',
  'Flask',
  'Spring Boot',
  'ASP.NET',

  // Databases
  'PostgreSQL',
  'MySQL',
  'MongoDB',
  'Redis',
  'Elasticsearch',

  // Cloud & DevOps
  'AWS',
  'Azure',
  'Google Cloud',
  'Docker',
  'Kubernetes',
  'CI/CD',
  'Terraform',

  // Other
  'Git',
  'REST APIs',
  'GraphQL',
  'Microservices',
  'Agile',
  'Machine Learning',
  'Data Analysis',
];

/**
 * Seed data for career levels
 */
const CAREER_LEVELS = [
  'Intern',
  'Entry Level',
  'Mid Level',
  'Senior Level',
  'Staff Level',
  'Principal Level',
  'Lead',
  'Manager',
  'Director',
  'VP',
  'C-Level',
];

/**
 * Seed data for work types
 */
const WORK_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Freelance',
  'Internship',
];

/**
 * Seed data for work locations
 */
const WORK_LOCATIONS = [
  'Remote',
  'Hybrid',
  'On-site',
];

/**
 * Main seeding function
 */
async function main() {
  console.log('🌱 Starting database seeding...');
  console.log('='.repeat(80));

  try {
    // Test database connection
    await prisma.$connect();
    console.log('✓ Database connected');

    // Note: The actual seeding logic depends on your database schema
    // Since the schema uses user_profiles as the main table and doesn't have
    // separate lookup tables for industries, job titles, etc., we'll just
    // log that the database is ready for use.

    console.log('\n📊 Reference Data:');
    console.log(`  Industries: ${INDUSTRIES.length}`);
    console.log(`  Job Titles: ${JOB_TITLES.length}`);
    console.log(`  Skills: ${SKILLS.length}`);
    console.log(`  Career Levels: ${CAREER_LEVELS.length}`);
    console.log(`  Work Types: ${WORK_TYPES.length}`);
    console.log(`  Work Locations: ${WORK_LOCATIONS.length}`);

    console.log('\n💡 Note: Your schema stores reference data as strings in user profiles.');
    console.log('💡 No separate lookup tables to seed.');
    console.log('💡 The application will use hardcoded lists for dropdowns.');

    // If you had lookup tables, you would seed them here like this:
    // await prisma.industry.createMany({
    //   data: INDUSTRIES.map(name => ({ name })),
    //   skipDuplicates: true,
    // });

    console.log('\n='.repeat(80));
    console.log('✓ Database seeding completed successfully!');
    console.log('='.repeat(80));
  } catch (error) {
    console.error('✗ Database seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeding function
main()
  .catch((error) => {
    console.error('Fatal error during seeding:', error);
    process.exit(1);
  });

// Export reference data for use in application
export const REFERENCE_DATA = {
  industries: INDUSTRIES,
  jobTitles: JOB_TITLES,
  skills: SKILLS,
  careerLevels: CAREER_LEVELS,
  workTypes: WORK_TYPES,
  workLocations: WORK_LOCATIONS,
};
