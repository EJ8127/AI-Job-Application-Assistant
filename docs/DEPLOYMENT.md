# 🚀 Deployment Guide

This guide provides step-by-step instructions for deploying the ATS for Candidates application to production using free-tier cloud services.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Production Database Setup (Supabase)](#production-database-setup-supabase)
3. [Backend Deployment (Render.com)](#backend-deployment-rendercom)
4. [Frontend Deployment (Vercel)](#frontend-deployment-vercel)
5. [Post-Deployment Configuration](#post-deployment-configuration)
6. [Verification](#verification)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before deploying, ensure you have:

- ✅ GitHub account with repository access
- ✅ Supabase account (https://supabase.com)
- ✅ Render.com account (https://render.com)
- ✅ Vercel account (https://vercel.com)
- ✅ Firebase project with Admin SDK credentials
- ✅ API keys (OpenAI, Google Gemini, etc.)
- ✅ All code committed to your main branch

---

## Production Database Setup (Supabase)

### Step 1: Create Production Project

1. Go to https://supabase.com/dashboard
2. Click **"New Project"**
3. Fill in project details:
   - **Name:** `ats-candidates-production`
   - **Database Password:** Generate strong password (save this!)
   - **Region:** Choose closest to your users (e.g., `US East (Ohio)`)
   - **Pricing Plan:** Free
4. Click **"Create new project"** (takes ~2 minutes)

### Step 2: Get Connection Strings

1. Once created, go to **Project Settings** → **Database**
2. Copy **Connection Pooling** string (Transaction mode):
   ```
   postgresql://postgres.[PROJECT]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true
   ```
3. **Important:** Use port **6543** with `?pgbouncer=true` for connection pooling
4. Save this connection string securely (you'll need it for Render)

### Step 3: Run Migrations

**Option A: From Local Machine (Recommended)**

1. On your local machine, create a `.env.production.local` file:
   ```bash
   DATABASE_URL="your-production-connection-string-here"
   ```

2. Run migrations:
   ```bash
   cd server
   npx prisma migrate deploy
   ```

3. Verify migrations:
   ```bash
   npx prisma migrate status
   ```

**Option B: From Render (After Backend Deployment)**

Will be explained in Post-Deployment Configuration section.

### Step 4: Verify Database

1. In Supabase Dashboard, go to **Table Editor**
2. Verify all tables are created:
   - `user_profiles`
   - `work_experiences`
   - `education`
   - `skills`
   - And all other tables from your schema

---

## Backend Deployment (Render.com)

### Step 1: Create Web Service

1. Go to https://render.com/dashboard
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository:
   - If first time: Click **"Configure account"** → Authorize Render
   - Select repository: `naumansqb/CS490Project`
4. Click **"Connect"**

### Step 2: Configure Service

Fill in the following settings:

**Basic Settings:**
- **Name:** `ats-candidates-backend`
- **Region:** Oregon (or closest to your users)
- **Branch:** `main` (or your production branch)
- **Root Directory:** `server`
- **Runtime:** `Node`
- **Build Command:**
  ```bash
  npm install && npx prisma generate && npm run build
  ```
- **Start Command:**
  ```bash
  npm start
  ```

**Instance Type:**
- Select **"Free"** (750 hours/month, sleeps after 15 min inactivity)

### Step 3: Add Environment Variables

Click **"Advanced"** → **"Add Environment Variable"** and add the following:

**Required Variables:**

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `DATABASE_URL` | `your-supabase-production-connection-string` |
| `CLIENT_URL` | `https://your-app.vercel.app` (update after Vercel deployment) |
| `FIREBASE_PROJECT_ID` | `your-firebase-project-id` |
| `FIREBASE_CLIENT_EMAIL` | `your-firebase-client-email` |
| `FIREBASE_PRIVATE_KEY` | `your-firebase-private-key` (paste the entire key with `\n`) |
| `JWT_SECRET` | Generate with: `openssl rand -base64 64` |
| `JWT_EXPIRY` | `7d` |
| `LOG_LEVEL` | `error` |
| `LOG_FORMAT` | `json` |
| `DB_POOL_MIN` | `2` |
| `DB_POOL_MAX` | `10` |
| `DB_CONNECTION_TIMEOUT` | `10000` |

**Optional Variables (if using these features):**

| Key | Value |
|-----|-------|
| `OPENAI_API_KEY` | `your-openai-api-key` |
| `GOOGLE_GEMINI_API_KEY` | `your-google-gemini-api-key` |
| `LINKEDIN_CLIENT_ID` | `your-linkedin-client-id` |
| `LINKEDIN_CLIENT_SECRET` | `your-linkedin-client-secret` |
| `EMAIL_HOST` | `smtp.gmail.com` |
| `EMAIL_PORT` | `587` |
| `EMAIL_USER` | `your-email@gmail.com` |
| `EMAIL_PASSWORD` | `your-app-specific-password` |
| `EMAIL_FROM` | `ATS Candidates <your-email@gmail.com>` |

**Feature Flags:**

| Key | Value |
|-----|-------|
| `FEATURE_AI_RESUME_ANALYSIS` | `true` |
| `FEATURE_TEAM_COLLABORATION` | `true` |
| `FEATURE_EMAIL_TRACKING` | `true` |
| `FEATURE_GITHUB_INTEGRATION` | `true` |
| `FEATURE_LINKEDIN_INTEGRATION` | `true` |
| `FEATURE_ADVANCED_ANALYTICS` | `true` |
| `FEATURE_APPLICATION_QUALITY_SCORING` | `true` |

### Step 4: Deploy

1. Click **"Create Web Service"**
2. Render will start building and deploying (takes 5-10 minutes)
3. Monitor logs in the Render dashboard
4. Once deployed, you'll get a URL like: `https://ats-candidates-backend.onrender.com`

### Step 5: Verify Backend

1. Open: `https://your-backend.onrender.com/health`
2. Should return:
   ```json
   {
     "status": "ok",
     "timestamp": "2025-12-11T..."
   }
   ```

---

## Frontend Deployment (Vercel)

### Step 1: Import Project

1. Go to https://vercel.com/dashboard
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repository:
   - Search for: `CS490Project`
   - Click **"Import"**

### Step 2: Configure Project

**Framework Preset:** Next.js (auto-detected)

**Root Directory:** `web` (click "Edit" and select the `web` directory)

**Build Settings:**
- **Build Command:** `npm run build` (auto-detected)
- **Output Directory:** `.next` (auto-detected)
- **Install Command:** `npm install` (auto-detected)

### Step 3: Add Environment Variables

Click **"Environment Variables"** and add:

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_API_URL` | `https://your-backend.onrender.com/api` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `your-firebase-api-key` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `your-project.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `your-project-id` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `your-project.appspot.com` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `123456789012` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `1:123456789012:web:abcdef` |

**Tip:** Use the same Firebase credentials as development or create a separate production Firebase project.

### Step 4: Deploy

1. Click **"Deploy"**
2. Vercel will build and deploy (takes 2-5 minutes)
3. Once deployed, you'll get a URL like: `https://your-app.vercel.app`

### Step 5: Update Backend CORS

1. Go back to Render.com dashboard
2. Navigate to your backend service
3. Update `CLIENT_URL` environment variable to your Vercel URL:
   ```
   CLIENT_URL=https://your-app.vercel.app
   ```
4. Save changes (will trigger redeploy)

---

## Post-Deployment Configuration

### Update OAuth Redirect URIs

**LinkedIn OAuth:**
1. Go to https://www.linkedin.com/developers/apps
2. Select your app → **"Auth"** tab
3. Add redirect URI:
   ```
   https://your-backend.onrender.com/api/auth/linkedin/callback
   https://your-app.vercel.app/auth/linkedin/callback
   ```

**Firebase:**
1. Go to Firebase Console → **Authentication** → **"Sign-in method"**
2. Add authorized domains:
   - `your-backend.onrender.com`
   - `your-app.vercel.app`

### Run Database Seed (Optional)

If you want to seed reference data:

```bash
# From your local machine
DATABASE_URL="your-production-connection-string" npm run prisma:seed
```

---

## Verification

### ✅ Checklist

Run through this checklist to verify your deployment:

1. **Backend Health Check**
   - [ ] Visit: `https://your-backend.onrender.com/health`
   - [ ] Returns: `{"status": "ok"}`

2. **Frontend Access**
   - [ ] Visit: `https://your-app.vercel.app`
   - [ ] Page loads without errors
   - [ ] No console errors in browser DevTools

3. **Database Connection**
   - [ ] Backend logs show: "Database connected successfully"
   - [ ] No database connection errors in Render logs

4. **Authentication**
   - [ ] Can sign up with email/password
   - [ ] Can sign in with existing account
   - [ ] Can sign out

5. **HTTPS/SSL**
   - [ ] Both URLs use HTTPS
   - [ ] Browser shows padlock icon (valid SSL certificate)
   - [ ] No mixed content warnings

6. **CORS**
   - [ ] API calls from frontend work
   - [ ] No CORS errors in browser console

7. **API Endpoints**
   - [ ] Test creating a profile
   - [ ] Test uploading a resume
   - [ ] Test creating a job application

---

## Troubleshooting

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues and solutions.

### Quick Fixes

**Backend won't start:**
- Check Render logs for errors
- Verify all environment variables are set
- Verify DATABASE_URL is correct

**Frontend can't connect to backend:**
- Check NEXT_PUBLIC_API_URL in Vercel
- Verify CORS settings (CLIENT_URL in Render)
- Check if backend is sleeping (free tier sleeps after 15 min)

**Database connection fails:**
- Verify DATABASE_URL has `?pgbouncer=true`
- Check port is 6543 (not 5432)
- Verify Supabase project is active
- Check IP allowlist in Supabase (should allow all for Render)

---

## 🎉 Congratulations!

Your application is now deployed to production!

**Next Steps:**
- Monitor your application in Render and Vercel dashboards
- Set up error tracking (Sentry, LogRocket, etc.)
- Configure custom domain (if desired)
- Set up monitoring and alerts

**Free Tier Limitations:**
- Render: Services sleep after 15 min inactivity (50-100ms cold start)
- Vercel: Unlimited deployments, but with execution time limits
- Supabase: 500MB database, 2GB bandwidth/month

See [FREE_TIER_LIMITATIONS.md](./FREE_TIER_LIMITATIONS.md) for details.
