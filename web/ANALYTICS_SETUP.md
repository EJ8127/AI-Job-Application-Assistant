# Analytics Setup & Tracking Guide

## ✅ What's Implemented

### Core Infrastructure
- [x] PostHog analytics service (`/src/lib/analytics.ts`)
- [x] GDPR-compliant cookie consent banner
- [x] Analytics provider with auto-initialization
- [x] User identification on login/logout
- [x] Privacy dashboard (`/analytics`)

### Tracking Currently Active
- [x] **Authentication**: User login/logout identification
- [x] **Interview Prep**: Category selection, tips viewed, random questions
- [x] **Getting Started**: Guide views, FAQ interactions
- [x] **Jobs**: Job saved, job viewed
- [x] **Page Views**: Automatic tracking on all pages

## 🚀 Quick Start

### 1. Get PostHog API Key
1. Sign up at https://posthog.com (free tier)
2. Create a project
3. Copy your API key from Settings → Project

### 2. Configure Environment
Create `/web/.env.local`:
```bash
NEXT_PUBLIC_POSTHOG_KEY=phc_your_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

### 3. Restart Dev Server
```bash
cd web
npm run dev
```

## 📊 Setting Up Conversion Funnels in PostHog

### Registration to First Job Application
1. Go to PostHog Dashboard → Insights → New Funnel
2. Add steps:
   - Step 1: User Sign Up (custom event or $identify)
   - Step 2: `onboarding_started`
   - Step 3: `job_saved`
   - Step 4: `job_applied`
3. Save as "Registration to First Application"

### Job Search Flow
1. Create new funnel
2. Add steps:
   - Step 1: Page view `/jobs/*`
   - Step 2: `job_viewed`
   - Step 3: `job_saved`
3. Save as "Job Search Engagement"

### Resume Creation Flow
1. Create new funnel
2. Add steps:
   - Step 1: Page view `/dashboard/resumes/new`
   - Step 2: `resume_created`
   - Step 3: `resume_downloaded`
3. Save as "Resume Completion"

## 🔧 Adding Tracking to More Features

### Where to Add Tracking

The analytics service (`/src/lib/analytics.ts`) includes pre-built functions for:

**Jobs:**
- `analytics.jobViewed()` - ✅ Added
- `analytics.jobApplied()` - Add when status changes to "applied"
- `analytics.jobSaved()` - ✅ Added

**Resumes:**
- `analytics.resumeCreated()` - Add in resume creation handler
- `analytics.resumeDownloaded()` - Add in download/export handlers
- `analytics.resumeEdited()` - Add in edit save handlers

**Cover Letters:**
- `analytics.coverLetterCreated()`
- `analytics.coverLetterDownloaded()`

**Contacts:**
- `analytics.contactAdded()`
- `analytics.contactInteraction()`

**Networking:**
- `analytics.networkingEventAdded()`
- `analytics.networkingEventAttended()`

### Example: Adding Resume Tracking

```typescript
// In resume creation component
import analytics from '@/lib/analytics';

const handleCreateResume = async (data) => {
  const resume = await resumeApi.create(data);

  // Track the event
  analytics.resumeCreated(resume.id, data.templateType);

  // Continue with normal flow...
};
```

### Example: Adding Status Change Tracking

```typescript
// When job status changes to "applied"
const handleStatusUpdate = async (jobId, newStatus) => {
  await updateJobOpportunity(jobId, { currentStatus: newStatus });

  // Track if application submitted
  if (newStatus === 'applied') {
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      analytics.jobApplied(job.id, job.title, job.company);
    }
  }
};
```

## 📈 Creating an Analytics Metrics Dashboard

The current dashboard at `/analytics` shows privacy settings. To add metrics:

### Option 1: Link to PostHog Dashboard
Simplest approach - add a link to your PostHog project dashboard.

### Option 2: Use PostHog API
Fetch analytics data from PostHog API to display in-app:

```typescript
// Example: Fetch event counts
const getEventCounts = async () => {
  const response = await fetch(
    `https://app.posthog.com/api/projects/${projectId}/insights/trend/`,
    {
      headers: {
        'Authorization': `Bearer ${POSTHOG_PERSONAL_API_KEY}`,
      },
    }
  );
  return response.json();
};
```

### Option 3: PostgreSQL Analytics
Query your own database for feature usage stats:

```sql
SELECT
  COUNT(*) as total_jobs,
  COUNT(DISTINCT user_id) as active_users,
  AVG(application_quality_score) as avg_quality
FROM job_opportunities
WHERE created_at > NOW() - INTERVAL '7 days';
```

## 📧 Setting Up Weekly Reports

### Option 1: PostHog Email Reports
1. Go to PostHog → Insights
2. Create dashboards with key metrics
3. Click "Subscribe" → Email
4. Set frequency to weekly

### Option 2: Custom Email Reports (Advanced)
Requires backend implementation:
1. Create a cron job/scheduled function
2. Query PostHog API or database for metrics
3. Send email using SendGrid/AWS SES
4. Would need UC-133 email service integration

## 🎯 Acceptance Criteria Status

| Criteria | Status | Notes |
|----------|--------|-------|
| Implement PostHog | ✅ Complete | Full setup with consent |
| Track key user actions | ⚠️ Partial | Auth, jobs (view/save), interview prep, onboarding. Need: job apply, resume ops, cover letters, contacts |
| Conversion funnels | 📝 Manual | Set up in PostHog dashboard (instructions above) |
| Feature adoption metrics | ⚠️ Partial | Tracking exists for some features |
| Custom events | ✅ Complete | All functions defined in analytics.ts |
| Analytics dashboard | ⚠️ Partial | Privacy dashboard done. Metrics dashboard needs PostHog API integration |
| Weekly reports | 📝 Manual | Use PostHog's built-in reports |
| GDPR compliance | ✅ Complete | Cookie consent, opt-in/opt-out |

## 🚀 Next Steps (Priority Order)

### High Priority (Quick Wins)
1. **Add job application tracking**: Track when status changes to "applied"
2. **Add resume operation tracking**: Create, edit, download events
3. **Set up 2-3 key funnels in PostHog**: Registration flow, job search, resume creation

### Medium Priority
4. **Add cover letter tracking**: Create, download events
5. **Add contact management tracking**: Add, interaction events
6. **Create conversion dashboards in PostHog**: Visualize the funnels

### Low Priority / Future
7. **Build in-app metrics dashboard**: Use PostHog API to show data
8. **Set up automated reports**: Email summaries of key metrics
9. **Add A/B testing**: Use PostHog feature flags

## 📚 Resources

- **PostHog Docs**: https://posthog.com/docs
- **PostHog API**: https://posthog.com/docs/api
- **GDPR Compliance**: https://posthog.com/docs/privacy
- **Funnels Guide**: https://posthog.com/docs/user-guides/funnels

## 🔍 Debugging

### Check if Analytics is Working
1. Open browser console
2. Enable analytics in `/analytics` page
3. Click around the app
4. Check for PostHog network requests in DevTools
5. Visit PostHog dashboard → Activity to see events

### Common Issues
- **"PostHog API key not configured"**: Add `.env.local` file and restart
- **Events not showing**: Check consent is enabled, verify API key
- **Page views not tracking**: Ensure AnalyticsProvider is wrapped around app

## 💡 Tips

- Start with high-value events (registrations, applications, key feature usage)
- Don't over-track - focus on actionable metrics
- Review PostHog dashboard weekly to understand user behavior
- Use session recordings to see actual user flows
- Set up alerts for important events (first job application, etc.)
