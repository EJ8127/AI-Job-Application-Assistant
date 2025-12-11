#!/usr/bin/env ts-node
/**
 * Environment Variable Validation Script
 *
 * Validates that all required environment variables are present and correctly formatted.
 * Run this before deploying to catch configuration errors early.
 *
 * Usage:
 *   npm run validate:env
 *   or
 *   ts-node scripts/validate-env.ts
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../server/.env') });

interface ValidationResult {
  variable: string;
  required: boolean;
  present: boolean;
  valid: boolean;
  message?: string;
}

const results: ValidationResult[] = [];

/**
 * Check if a variable exists
 */
function checkRequired(name: string, customMessage?: string): void {
  const value = process.env[name];
  const present = !!value;

  results.push({
    variable: name,
    required: true,
    present,
    valid: present,
    message: !present ? customMessage || `Missing required variable: ${name}` : undefined,
  });
}

/**
 * Check if a variable exists (optional)
 */
function checkOptional(name: string, recommendedMessage?: string): void {
  const value = process.env[name];
  const present = !!value;

  results.push({
    variable: name,
    required: false,
    present,
    valid: true,
    message: !present ? `Optional: ${recommendedMessage || name}` : undefined,
  });
}

/**
 * Validate URL format
 */
function validateUrl(name: string, required: boolean = true): void {
  const value = process.env[name];
  const present = !!value;
  let valid = present;
  let message: string | undefined;

  if (present) {
    try {
      new URL(value!);
      valid = true;
    } catch {
      valid = false;
      message = `Invalid URL format for ${name}`;
    }
  } else if (required) {
    message = `Missing required URL: ${name}`;
    valid = false;
  }

  results.push({
    variable: name,
    required,
    present,
    valid,
    message,
  });
}

/**
 * Validate database URL
 */
function validateDatabaseUrl(): void {
  const value = process.env.DATABASE_URL;
  const present = !!value;
  let valid = present;
  let message: string | undefined;

  if (present) {
    // Check if URL is postgresql
    if (!value!.startsWith('postgresql://') && !value!.startsWith('postgres://')) {
      valid = false;
      message = 'DATABASE_URL must be a PostgreSQL connection string';
    }
    // Warn if not using connection pooling
    else if (!value!.includes('pgbouncer=true') && process.env.NODE_ENV === 'production') {
      valid = true;
      message = 'Warning: Consider enabling connection pooling (?pgbouncer=true) for production';
    }
  } else {
    valid = false;
    message = 'Missing required variable: DATABASE_URL';
  }

  results.push({
    variable: 'DATABASE_URL',
    required: true,
    present,
    valid,
    message,
  });
}

/**
 * Validate Firebase private key format
 */
function validateFirebasePrivateKey(): void {
  const value = process.env.FIREBASE_PRIVATE_KEY;
  const present = !!value;
  let valid = present;
  let message: string | undefined;

  if (present) {
    if (!value!.includes('BEGIN PRIVATE KEY') || !value!.includes('END PRIVATE KEY')) {
      valid = false;
      message = 'FIREBASE_PRIVATE_KEY must include BEGIN and END markers';
    }
  } else {
    valid = false;
    message = 'Missing required variable: FIREBASE_PRIVATE_KEY';
  }

  results.push({
    variable: 'FIREBASE_PRIVATE_KEY',
    required: true,
    present,
    valid,
    message,
  });
}

/**
 * Validate JWT secret strength
 */
function validateJwtSecret(): void {
  const value = process.env.JWT_SECRET;
  const present = !!value;
  let valid = present;
  let message: string | undefined;

  if (present) {
    if (value!.length < 32) {
      valid = false;
      message = 'JWT_SECRET should be at least 32 characters long';
    } else if (value!.includes('your-super-secret') || value!.includes('example')) {
      valid = false;
      message = 'JWT_SECRET appears to be an example value. Generate a real secret!';
    }
  } else {
    valid = false;
    message = 'Missing required variable: JWT_SECRET';
  }

  results.push({
    variable: 'JWT_SECRET',
    required: true,
    present,
    valid,
    message,
  });
}

/**
 * Main validation function
 */
async function validateEnvironment(): Promise<void> {
  console.log('='.repeat(80));
  console.log('ENVIRONMENT VARIABLE VALIDATION');
  console.log('='.repeat(80));
  console.log('');

  // Check if .env file exists
  const envPath = path.join(__dirname, '../server/.env');
  if (!fs.existsSync(envPath)) {
    console.log('⚠️  Warning: server/.env file not found');
    console.log('   Copy server/env.example to server/.env and fill in your credentials\n');
  }

  // Required variables
  checkRequired('NODE_ENV');
  checkRequired('PORT');
  validateDatabaseUrl();

  // Firebase
  checkRequired('FIREBASE_PROJECT_ID');
  checkRequired('FIREBASE_CLIENT_EMAIL');
  validateFirebasePrivateKey();

  // JWT
  validateJwtSecret();
  checkRequired('JWT_EXPIRY');

  // URLs
  validateUrl('CLIENT_URL', true);
  validateUrl('API_URL', false);

  // Optional but recommended
  checkOptional('OPENAI_API_KEY', 'Required for AI features');
  checkOptional('GOOGLE_GEMINI_API_KEY', 'Alternative AI provider');
  checkOptional('LINKEDIN_CLIENT_ID', 'Required for LinkedIn OAuth');
  checkOptional('LINKEDIN_CLIENT_SECRET', 'Required for LinkedIn OAuth');
  checkOptional('EMAIL_HOST', 'Required for email features');
  checkOptional('EMAIL_USER', 'Required for email features');
  checkOptional('EMAIL_PASSWORD', 'Required for email features');

  // Logging
  checkRequired('LOG_LEVEL');
  checkRequired('LOG_FORMAT');

  // Connection pooling
  checkRequired('DB_POOL_MIN');
  checkRequired('DB_POOL_MAX');

  // Print results
  console.log('Required Variables:');
  console.log('-'.repeat(80));

  const required = results.filter(r => r.required);
  const requiredValid = required.filter(r => r.valid).length;
  const requiredTotal = required.length;

  required.forEach(result => {
    const status = result.valid ? '✅' : '❌';
    const presence = result.present ? 'Present' : 'Missing';
    console.log(`${status} ${result.variable.padEnd(30)} ${presence}`);
    if (result.message) {
      console.log(`   ${result.message}`);
    }
  });

  console.log('');
  console.log('Optional Variables:');
  console.log('-'.repeat(80));

  const optional = results.filter(r => !r.required);
  const optionalPresent = optional.filter(r => r.present).length;
  const optionalTotal = optional.length;

  optional.forEach(result => {
    const status = result.present ? '✅' : '⚠️';
    const presence = result.present ? 'Present' : 'Not set';
    console.log(`${status} ${result.variable.padEnd(30)} ${presence}`);
    if (result.message && !result.present) {
      console.log(`   ${result.message}`);
    }
  });

  console.log('');
  console.log('='.repeat(80));
  console.log('SUMMARY');
  console.log('='.repeat(80));
  console.log(`Required Variables: ${requiredValid}/${requiredTotal} valid`);
  console.log(`Optional Variables: ${optionalPresent}/${optionalTotal} present`);

  const hasErrors = required.some(r => !r.valid);

  if (hasErrors) {
    console.log('');
    console.log('❌ Validation FAILED');
    console.log('   Fix the errors above before deploying');
    console.log('='.repeat(80));
    process.exit(1);
  } else {
    console.log('');
    console.log('✅ Validation PASSED');
    console.log('   All required variables are present and valid');
    console.log('='.repeat(80));
    process.exit(0);
  }
}

// Run validation
validateEnvironment().catch(error => {
  console.error('Validation error:', error);
  process.exit(1);
});
