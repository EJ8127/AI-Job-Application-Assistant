# 🔧 Environment Setup Guide

This guide explains how to configure environment variables for different environments (development, staging, production).

## 📋 Table of Contents

1. [Overview](#overview)
2. [Environment Files](#environment-files)
3. [Setting Up Development](#setting-up-development)
4. [Setting Up Staging](#setting-up-staging)
5. [Setting Up Production](#setting-up-production)
6. [Environment Variables Reference](#environment-variables-reference)
7. [Feature Flags](#feature-flags)
8. [Secrets Management](#secrets-management)

---

## Overview

The application uses environment-specific configuration files to manage different settings across environments:

- **Development:** Local development with verbose logging and all features enabled
- **Staging:** Pre-production testing environment that mirrors production
- **Production:** Live environment with error-only logging and optimized settings

---

## Environment Files

### Root Level (.env files)

These files contain **both** backend and frontend environment variables:

```
CS490Project/
├── .env.example              # Template with all variables documented
├── .env.development          # Development environment configuration
├── .env.staging              # Staging environment configuration
├── .env.production           # Production environment configuration
└── .env.local                # Your actual local secrets (git-ignored)
```

### Backend-Specific (server/env.example)

```
server/
├── env.example               # Backend-specific template
└── .env                      # Your actual backend secrets (git-ignored)
```

### Frontend-Specific (web/.env.local)

```
web/
├── .env.local.example        # Frontend-specific template
└── .env.local                # Your actual frontend secrets (git-ignored)
```

---

## Setting Up Development

### Step 1: Copy Template Files

```bash
# Root level
cp .env.development .env.local

# Backend
cd server
cp env.example .env

# Frontend
cd ../web
cp .env.local.example .env.local
```

### Step 2: Fill in Your Credentials

Edit `.env.local` (or individual .env files) with your actual development credentials:

**Minimum Required:**
- `DATABASE_URL` - Your development Supabase connection string
- `FIREBASE_*` - Your Firebase project credentials
- `JWT_SECRET` - Generate with: `openssl rand -base64 32`

**Optional (for testing features):**
- `OPENAI_API_KEY` - For AI features
- `GOOGLE_GEMINI_API_KEY` - Alternative AI provider
- `LINKEDIN_CLIENT_ID/SECRET` - For LinkedIn OAuth
- `EMAIL_*` - For email features

### Step 3: Start Development Server

```bash
# Backend
cd server
npm install
npm run dev

# Frontend (in another terminal)
cd web
npm install
npm run dev
```

### Development Environment Characteristics

- **LOG_LEVEL:** `debug` (shows all logs)
- **LOG_FORMAT:** `simple` (human-readable)
- **Feature Flags:** All enabled
- **Rate Limiting:** Relaxed (1000 requests/15 min)
- **CORS:** Allows multiple localhost ports

---

## Setting Up Staging

Staging is used for testing production-like scenarios before deploying to production.

### Step 1: Create Staging Resources

1. **Supabase:** Create a separate staging project or use a staging database
2. **Firebase:** Optionally create a staging Firebase project
3. **Render/Vercel:** Deploy to staging services or use preview deployments

### Step 2: Configure Staging Environment

Copy the staging template:

```bash
cp .env.staging .env.staging.local
```

Fill in staging-specific values:

```bash
NODE_ENV=staging
DATABASE_URL="postgresql://..."  # Staging Supabase
CLIENT_URL="https://ats-candidates-staging.vercel.app"
API_URL="https://ats-candidates-staging.onrender.com"
LOG_LEVEL=info
LOG_FORMAT=json
```

### Staging Environment Characteristics

- **LOG_LEVEL:** `info` (info, warn, error)
- **LOG_FORMAT:** `json` (for log aggregation)
- **Feature Flags:** Match production configuration
- **Rate Limiting:** Production-like limits
- **CORS:** Only staging frontend domain

---

## Setting Up Production

### Step 1: Review Production Checklist

See `.env.production` for the complete checklist.

Key points:
- ✅ Use strong, unique secrets (64+ characters for JWT_SECRET)
- ✅ Enable connection pooling in DATABASE_URL
- ✅ Set LOG_LEVEL to `error`
- ✅ Configure proper CORS origins
- ✅ Use production API keys with appropriate rate limits

### Step 2: Deploy to Cloud Platforms

**Backend (Render.com):**
1. Add environment variables in Render dashboard
2. Never commit production .env file to git
3. Use Render's secret management

**Frontend (Vercel):**
1. Add `NEXT_PUBLIC_*` variables in Vercel dashboard
2. Separate configuration per environment (production, preview, development)

### Production Environment Characteristics

- **LOG_LEVEL:** `error` (errors only)
- **LOG_FORMAT:** `json` (structured logs)
- **Feature Flags:** Only stable features enabled
- **Rate Limiting:** Strict limits (100 requests/15 min)
- **CORS:** Only production domain allowed
- **Connection Pooling:** Required for database

---

## Environment Variables Reference

### Required Variables

#### Application Settings

| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment name | `development`, `staging`, `production` |
| `PORT` | Backend server port | `5000` |
| `API_URL` | Backend API URL | `http://localhost:5000` |
| `CLIENT_URL` | Frontend URL (for CORS) | `http://localhost:3000` |

#### Database

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://...` |
| `DB_POOL_MIN` | Min connections in pool | `2` |
| `DB_POOL_MAX` | Max connections in pool | `10` |
| `DB_CONNECTION_TIMEOUT` | Timeout in milliseconds | `10000` |

#### Authentication

| Variable | Description | Example |
|----------|-------------|---------|
| `FIREBASE_PROJECT_ID` | Firebase project ID | `your-project-id` |
| `FIREBASE_CLIENT_EMAIL` | Firebase service account email | `firebase-adminsdk@...` |
| `FIREBASE_PRIVATE_KEY` | Firebase private key | `-----BEGIN PRIVATE KEY-----...` |
| `JWT_SECRET` | JWT signing secret | Generate with openssl |
| `JWT_EXPIRY` | JWT token expiry | `7d` |

#### Frontend (Next.js)

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | API URL (browser accessible) | `http://localhost:5000/api` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web API key | `AIza...` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase auth domain | `project.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID | `your-project` |

### Optional Variables

#### AI Services

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | OpenAI API key for AI features |
| `GOOGLE_GEMINI_API_KEY` | Google Gemini API key (alternative) |

#### OAuth

| Variable | Description |
|----------|-------------|
| `LINKEDIN_CLIENT_ID` | LinkedIn OAuth client ID |
| `LINKEDIN_CLIENT_SECRET` | LinkedIn OAuth secret |

#### Email

| Variable | Description |
|----------|-------------|
| `EMAIL_HOST` | SMTP server hostname |
| `EMAIL_PORT` | SMTP server port |
| `EMAIL_USER` | SMTP username |
| `EMAIL_PASSWORD` | SMTP password or app-specific password |
| `EMAIL_FROM` | From address for emails |

#### Logging

| Variable | Values | Description |
|----------|--------|-------------|
| `LOG_LEVEL` | `error`, `warn`, `info`, `debug` | Logging verbosity |
| `LOG_FORMAT` | `json`, `simple` | Log output format |

---

## Feature Flags

Feature flags allow you to enable/disable features per environment without code changes.

### Available Flags

| Flag | Description |
|------|-------------|
| `FEATURE_AI_RESUME_ANALYSIS` | AI-powered resume analysis |
| `FEATURE_TEAM_COLLABORATION` | Team collaboration features |
| `FEATURE_EMAIL_TRACKING` | Email tracking integration |
| `FEATURE_GITHUB_INTEGRATION` | GitHub repository integration |
| `FEATURE_LINKEDIN_INTEGRATION` | LinkedIn OAuth and import |
| `FEATURE_ADVANCED_ANALYTICS` | Advanced analytics dashboard |
| `FEATURE_APPLICATION_QUALITY_SCORING` | Application quality analysis |

### Usage

Set feature flags in your environment file:

```bash
# Enable feature
FEATURE_AI_RESUME_ANALYSIS=true

# Disable feature
FEATURE_EMAIL_TRACKING=false
```

### Development vs Production

**Development:** Enable all features for testing
```bash
FEATURE_AI_RESUME_ANALYSIS=true
FEATURE_TEAM_COLLABORATION=true
# ... all true
```

**Production:** Enable only stable, tested features
```bash
# Keep beta features disabled in production
FEATURE_NEW_BETA_FEATURE=false
```

---

## Secrets Management

### Best Practices

1. **Never commit secrets to git**
   - `.env.local` is git-ignored
   - Only commit `.env.example` templates

2. **Use strong secrets in production**
   - Generate random secrets: `openssl rand -base64 64`
   - Minimum 32 characters for JWT_SECRET
   - Use different secrets per environment

3. **Use platform secret management**
   - **Render:** Add secrets in dashboard (not in yaml)
   - **Vercel:** Add secrets in project settings
   - **GitHub Actions:** Use GitHub Secrets

4. **Rotate secrets regularly**
   - Especially after team member changes
   - Follow your organization's security policy

5. **Limit secret access**
   - Use principle of least privilege
   - Only give production access to necessary team members

### Environment Variable Hierarchy

**Render.com:**
1. Render Dashboard variables (highest priority)
2. render.yaml static values
3. Default values in code

**Vercel:**
1. Vercel Dashboard variables (highest priority)
2. vercel.json (not recommended for secrets)
3. Default values in code

**Local Development:**
1. `.env.local` (highest priority)
2. `.env.development`
3. `.env` (not recommended)
4. Default values in code

---

## Validation

### Verify Environment Configuration

Run the validation script:

```bash
npm run validate:env
```

This will check:
- ✅ All required variables are present
- ✅ Variables have valid values
- ✅ Database connection works
- ✅ Feature flags are configured correctly

### Manual Verification

Check environment variables are loaded:

```bash
# Backend
cd server
npm run dev

# Should see output:
# ================================================================================
# ENVIRONMENT CONFIGURATION
# ================================================================================
# NODE_ENV: development
# PORT: 5000
# ...
```

---

## Troubleshooting

### Common Issues

**1. Variables not loading**
- Ensure .env file is in the correct directory
- Restart the development server after changes
- Check for syntax errors (no spaces around `=`)

**2. Different values in backend vs frontend**
- Backend uses variables from `server/.env`
- Frontend uses variables from `web/.env.local`
- Ensure both are configured correctly

**3. NEXT_PUBLIC_ variables not working**
- Frontend variables MUST have `NEXT_PUBLIC_` prefix
- Restart Next.js dev server after adding new variables
- Variables are embedded at build time (not runtime)

**4. Database connection fails**
- Verify DATABASE_URL is correct
- Check connection pooling is enabled (`?pgbouncer=true`)
- Verify Supabase project is active
- Check network/firewall settings

### Getting Help

- See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
- Check Render/Vercel logs for errors
- Verify environment variables in platform dashboards
