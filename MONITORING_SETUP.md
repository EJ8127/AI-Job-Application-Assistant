# Production Monitoring and Logging Setup Guide (UC-133)

Complete guide for setting up Sentry error tracking and monitoring for JobBuddy.

---

## Table of Contents
1. [Sentry Setup](#1-sentry-setup)
2. [Configuration](#2-configuration)
3. [Testing Error Tracking](#3-testing-error-tracking)
4. [Viewing Errors in Dashboard](#4-viewing-errors-in-dashboard)
5. [Setting Up Alerts](#5-setting-up-alerts)
6. [Best Practices](#6-best-practices)
7. [Demo Preparation](#7-demo-preparation)

---

## 1. Sentry Setup

### Step 1: Create Sentry Account

1. Go to **https://sentry.io/signup/**
2. Sign up with email or GitHub (free tier available)
3. Choose a plan: **Developer** (free, perfect for getting started)

### Step 2: Create Projects

You need **TWO projects** (or one project for both if preferred):

#### Option A: Two Separate Projects (Recommended)
**Frontend Project:**
1. Click "Create Project"
2. Select **Next.js** as platform
3. Name it: `jobbuddy-frontend`
4. Click "Create Project"
5. **Copy the DSN** (looks like: `https://abc123...@o456.ingest.sentry.io/789`)

**Backend Project:**
1. Click "Create Project" again
2. Select **Express** as platform
3. Name it: `jobbuddy-backend`
4. Click "Create Project"
5. **Copy the DSN**



#### Option B: Single Project (Simpler)
1. Create one project named `jobbuddy`
2. Use the same DSN for both frontend and backend

---

## 2. Configuration

### Frontend Configuration

#### Step 1: Add DSN to Environment Variables

Create or update `/web/.env.local`:

```bash
# Sentry Error Tracking
NEXT_PUBLIC_SENTRY_DSN=https://YOUR_KEY_HERE@o123456.ingest.sentry.io/789012
SENTRY_DSN=https://YOUR_KEY_HERE@o123456.ingest.sentry.io/789012
```

**Important Notes:**
- Replace `YOUR_KEY_HERE` with your actual DSN from Sentry
- `NEXT_PUBLIC_SENTRY_DSN` is for browser/client-side errors
- `SENTRY_DSN` is for server-side (Next.js SSR) errors
- Don't commit `.env.local` to git (already in `.gitignore`)

#### Step 2: Restart Development Server

```bash
cd web
npm run dev
```

### Backend Configuration

#### Step 1: Add DSN to Environment Variables

Create or update `/server/.env`:

```bash
# Sentry Error Tracking
SENTRY_DSN=https://YOUR_KEY_HERE@o123456.ingest.sentry.io/123456

# Important: Set to production to enable Sentry
NODE_ENV=production
```

#### Step 2: Restart Backend Server

```bash
cd server
npm run dev
# or
npm start
```

---

## 3. Testing Error Tracking

### Test Frontend Error Tracking

#### Method 1: Create a Test Error Button

Add this to any page (e.g., `/web/src/app/test-error/page.tsx`):

```typescript
'use client';

import { Button } from '@/components/ui/button';
import * as Sentry from '@sentry/nextjs';

export default function TestErrorPage() {
  const testError = () => {
    throw new Error('Test error from frontend!');
  };

  const testManualCapture = () => {
    Sentry.captureException(new Error('Manual test error'));
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">Test Sentry Error Tracking</h1>
      <div className="space-x-4">
        <Button onClick={testError}>
          Trigger Error (Boundary)
        </Button>
        <Button onClick={testManualCapture}>
          Manual Capture
        </Button>
      </div>
    </div>
  );
}
```

#### Method 2: Test in Browser Console

1. Open your app in browser
2. Open Developer Tools (F12)
3. Go to Console tab
4. Type: `throw new Error('Test Sentry Error')`
5. Press Enter

### Test Backend Error Tracking

#### Method 1: Create a Test Error Route

Add to `/server/src/routes/index.ts` or create a test route:

```typescript
router.get('/test-error', (_req, res) => {
  throw new Error('Test error from backend!');
});
```

Then visit: `http://localhost:5000/api/test-error`

#### Method 2: Use curl

```bash
# This should trigger a 404 error (logged to Sentry)
curl http://localhost:5000/api/nonexistent-route

# Create a route that throws an error and test it
curl http://localhost:5000/api/test-error
```

---

## 4. Viewing Errors in Dashboard

### Access Sentry Dashboard

1. Go to **https://sentry.io**
2. Log in to your account
3. Select your project (`jobbuddy-frontend` or `jobbuddy-backend`)

### Understanding the Dashboard

#### Issues Tab
- **All Errors**: List of all captured errors
- **For Review**: Errors that need attention
- **Archived**: Previously resolved errors

#### Error Details
Click on any error to see:
- **Error message and type**
- **Stack trace** (exact line of code)
- **Breadcrumbs** (actions leading to error)
- **User context** (which user experienced it)
- **Device/browser info**
- **Tags and metadata**

#### Performance Tab
- **Transaction overview**: See which pages/API routes are slow
- **Most time consuming**: Identify bottlenecks
- **Web vitals**: Core Web Vitals scores

---

## 5. Setting Up Alerts

### Email Alerts (Default)

Sentry automatically sends email alerts for new errors. Configure them:

1. Go to **Settings** → **Projects** → [Your Project]
2. Click **Alerts**
3. Default alert already created: "Alert me on every new issue"

### Custom Alert Rules

Create custom alerts for specific scenarios:

1. Go to **Alerts** → **Create Alert Rule**
2. Choose conditions:
   - **When**: New error, error frequency, performance degradation
   - **If**: Specific error type, environment, release
   - **Then**: Send email, Slack notification, webhook

#### Example Alert Rules:

**High Priority Errors:**
```
When: An event is captured
If: event.level equals "fatal" or "error"
AND event.environment equals "production"
Then: Send notification to #engineering-alerts (Slack)
```

**Performance Degradation:**
```
When: A transaction's duration is above 500ms
If: transaction.op equals "pageload"
Then: Send email to team@example.com
```

### Slack Integration

1. Go to **Settings** → **Integrations**
2. Find **Slack** and click **Add to Slack**
3. Authorize Sentry for your Slack workspace
4. Configure which channels receive alerts

---

## 6. Best Practices

### Error Filtering

Not all errors need alerts. Filter out noise:

**In Sentry Dashboard:**
1. Go to **Settings** → **Inbound Filters**
2. Enable filters:
   - **Browser Extensions**: Block errors from extensions
   - **Localhost**: Ignore local development errors
   - **Legacy Browsers**: Filter old browser errors (optional)

**In Code (already configured):**
```typescript
// frontend: sentry.client.config.ts
beforeSend(event, hint) {
  // Filter browser extension errors
  if (event.exception?.values?.[0]?.value?.includes('chrome-extension://')) {
    return null; // Don't send to Sentry
  }
  return event;
}
```

### Error Grouping

Sentry automatically groups similar errors. Improve grouping:

```typescript
// Add custom fingerprinting
Sentry.captureException(error, {
  fingerprint: ['database-connection-error', 'postgres'],
});
```

### User Context

Track which users experience errors (already implemented):

```typescript
// In AuthContext (already added)
Sentry.setUser({
  id: user.uid,
  email: user.email,
});
```

### Release Tracking

Track errors by release version:

```typescript
// In sentry config
Sentry.init({
  release: process.env.NEXT_PUBLIC_APP_VERSION || 'dev',
});
```

Add to `package.json`:
```json
{
  "version": "1.0.0"
}
```

### Performance Monitoring

Monitor slow pages and API endpoints:

1. Sentry automatically tracks transaction performance
2. View in **Performance** tab
3. Identify slow routes and optimize

---

## 7. Demo Preparation (Sprint 4)

For your demo, you need to show:

### 1. Access Monitoring Dashboard ✅

**Demo Script:**
> "Let me show you our production monitoring setup powered by Sentry..."

1. Open Sentry dashboard in browser
2. Show **Issues** tab with captured errors
3. Highlight **recent error logs** with stack traces

**Show:**
- Error count: "X errors captured in last 7 days"
- Error types: "Most common: TypeError, API failures"
- Resolution status: "3 resolved, 2 in progress"

### 2. Show Error Tracking ✅

**Demo Script:**
> "When errors occur, we're automatically alerted with full context..."

1. Click on a specific error in the dashboard
2. Show **stack trace** pointing to exact line of code
3. Show **user context**: "Occurred for user@example.com"
4. Show **breadcrumbs**: Actions leading to error

**Highlight:**
- "Team automatically notified via email"
- "Full stack trace for quick debugging"
- "User context helps reproduce issues"

### 3. Display Uptime Statistics ✅

For this, you have two options:

#### Option A: Use Sentry's Stats (Simpler)
1. Go to **Stats** tab in Sentry
2. Show event volume graph
3. Show "Stability" metric (if available in free tier)

**Demo Script:**
> "Our error rate has remained low, indicating high stability..."

#### Option B: Add UptimeRobot (5 minutes)
1. Sign up at https://uptimerobot.com (free)
2. Add monitor for your production URL
3. Shows **99.X% uptime** statistics

**Demo Script:**
> "UptimeRobot shows 99.8% uptime over last 30 days..."

### 4. Show Security Headers (Act 1.3) ✅

**Demo Script:**
> "We've implemented enterprise-grade security measures..."

1. Open your app in browser
2. Open **Developer Tools** (F12)
3. Go to **Network** tab
4. Refresh page
5. Click on main document request
6. Go to **Headers** tab
7. Scroll to **Response Headers**

**Show these headers:**
```
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=63072000; includeSubDomains
Content-Security-Policy: [your policy]
```

### Pre-Demo Checklist

- [ ] Sentry account created and configured
- [ ] Both frontend and backend DSNs added to `.env` files
- [ ] Tested error tracking (trigger test errors)
- [ ] At least 2-3 real errors captured in dashboard
- [ ] Alerts configured (email working)
- [ ] Uptime monitoring set up (UptimeRobot or Sentry stats)
- [ ] Screenshot of dashboard ready (in case of demo issues)

### Demo Data Preparation

**Generate some demo errors:**

```bash
# Frontend errors (run in browser console on your site)
throw new Error("Demo Error: User Profile Load Failed");
throw new Error("Demo Error: API Request Timeout");

# Backend errors (create test route and hit it)
curl http://localhost:5000/api/test-error-1
curl http://localhost:5000/api/test-error-2
```

Then **resolve** 1-2 errors to show you're actively monitoring:
1. Click error in Sentry
2. Click "Resolve"
3. Add note: "Fixed in PR #123"

---

## 8. Troubleshooting

### Errors Not Appearing in Sentry

**Check:**
1. ✅ DSN is correctly configured in `.env.local` and `.env`
2. ✅ Environment variables loaded (restart dev server)
3. ✅ `NODE_ENV=production` (Sentry disabled in development by default)
4. ✅ No ad blockers or privacy extensions blocking Sentry

**Debug:**
```bash
# Check if DSN is loaded
console.log(process.env.NEXT_PUBLIC_SENTRY_DSN); # Frontend
console.log(process.env.SENTRY_DSN); # Backend

# Enable debug mode temporarily
# In sentry config, add:
debug: true
```

### Sentry DSN Not Found Error

Make sure the DSN is in the correct environment file:
- **Frontend**: `/web/.env.local`
- **Backend**: `/server/.env`

### Too Many Errors

If you're getting flooded with errors:

1. **Increase sample rate** to only capture a percentage:
```typescript
Sentry.init({
  sampleRate: 0.5, // Only send 50% of errors
});
```

2. **Filter specific errors** (see Best Practices above)

3. **Set quotas** in Sentry dashboard:
   - Settings → Quota Management
   - Set max events per month

---

## 9. Monitoring Checklist for Production

Before going live:

- [ ] Sentry configured for frontend and backend
- [ ] Environment variables set in production
- [ ] Error alerts configured (email/Slack)
- [ ] Error filtering rules in place
- [ ] Release tracking enabled
- [ ] Performance monitoring active
- [ ] Uptime monitoring set up
- [ ] Team has access to Sentry dashboard
- [ ] On-call rotation configured (if applicable)

---

## Resources

- **Sentry Documentation**: https://docs.sentry.io/
- **Next.js Integration**: https://docs.sentry.io/platforms/javascript/guides/nextjs/
- **Express Integration**: https://docs.sentry.io/platforms/node/guides/express/
- **Best Practices**: https://docs.sentry.io/product/best-practices/
- **UptimeRobot**: https://uptimerobot.com

---

## Quick Reference

### Frontend Error Capture
```typescript
import * as Sentry from '@sentry/nextjs';

// Capture exception
Sentry.captureException(new Error('Something broke'));

// Capture message
Sentry.captureMessage('Info: User exported data', 'info');

// Add context
Sentry.setContext('user_action', {
  action: 'export_resume',
  format: 'PDF',
});
```

### Backend Error Capture
```typescript
import * as Sentry from '@sentry/node';

try {
  // risky operation
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      section: 'job-application',
    },
    extra: {
      jobId: '123',
      userId: 'user-456',
    },
  });
  throw error; // Re-throw if needed
}
```

---

**You're now ready for production monitoring! 🎉**

Errors will be automatically tracked, team will be alerted, and you'll have full visibility into application health.
