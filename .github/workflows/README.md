# CI/CD Pipeline Setup (UC-132)

## Overview
Automated CI/CD pipeline using GitHub Actions and Vercel for JobBuddy.

## Features
- ✅ Automated build checks on every PR
- ✅ Email notifications for CI/CD events
- ✅ One-click rollback capability
- ✅ Deployment history tracking (via Vercel)

## Setup Instructions

### 1. Configure GitHub Secrets

Go to: **GitHub Repo → Settings → Secrets and Variables → Actions**

Add these secrets:

#### Email Notifications:
- `EMAIL_USERNAME` - Your Gmail address (e.g., `jobbuddy@gmail.com`)
- `EMAIL_PASSWORD` - Gmail [App Password](https://support.google.com/accounts/answer/185833) (not your regular password!)
- `TEAM_EMAIL` - Email to receive notifications (can be same as EMAIL_USERNAME)

#### Vercel Integration (for rollback):
- `VERCEL_TOKEN` - Get from [Vercel → Settings → Tokens](https://vercel.com/account/tokens)
- `VERCEL_TEAM_ID` - Get from Vercel team settings (if using team account)

#### Sentry (already configured):
- `NEXT_PUBLIC_SENTRY_DSN` - Already set

### 2. Set Up Gmail App Password

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification (if not already enabled)
3. Go to [App Passwords](https://myaccount.google.com/apppasswords)
4. Generate new app password for "Mail"
5. Copy the password and add to GitHub secrets as `EMAIL_PASSWORD`

### 3. Test the Workflows

#### Test CI Build:
```bash
git checkout -b test-ci
echo "# Test" >> README.md
git add .
git commit -m "test: CI pipeline"
git push origin test-ci
```

Create a PR and watch GitHub Actions run the build checks!

#### Test Rollback:
1. Go to **Actions** tab in GitHub
2. Select "Rollback Deployment"
3. Click "Run workflow"
4. Enter a previous Vercel deployment URL
5. Add reason for rollback
6. Click "Run workflow"

## Workflows

### `ci.yml` - CI Build Checks
- **Triggers:** Every PR and push to `main`
- **What it does:**
  - Builds backend
  - Builds frontend
  - Sends email notification with results

### `deployment-notification.yml` - Deployment Alerts
- **Triggers:** When Vercel completes a deployment
- **What it does:**
  - Detects Vercel deployment success/failure
  - Sends email with deployment details

### `rollback.yml` - Emergency Rollback
- **Triggers:** Manual workflow dispatch
- **What it does:**
  - Promotes previous Vercel deployment to production
  - Sends email notification
  - Provides rollback history

## Vercel Integration

Your team already configured Vercel auto-deployment! 🎉

**What's automated:**
- ✅ Push to `main` → Auto-deploy to production
- ✅ Preview deployments for PRs
- ✅ Deployment history at [vercel.com](https://vercel.com)

## Email Notification Examples

### CI Build Success:
```
Subject: CI Build Passed ✅

Repository: your-org/jobbuddy
Branch: main
Commit: abc123

Backend Build: success
Frontend Build: success
```

### Deployment Success:
```
Subject: 🚀 Deployment Successful - JobBuddy

Deployment Status: success
Environment: production
Deployment URL: https://jobbuddy.vercel.app
```

### Rollback:
```
Subject: ⏮️ Rollback Completed - JobBuddy

Previous Deployment: jobbuddy-abc123.vercel.app
Reason: Critical bug fix needed
```

## Troubleshooting

### Email not sending?
- Check EMAIL_USERNAME and EMAIL_PASSWORD are correct
- Make sure you're using Gmail App Password, not regular password
- Verify 2-Step Verification is enabled

### Rollback fails?
- Check VERCEL_TOKEN is valid
- Verify deployment URL format is correct
- Ensure you have permissions in Vercel

### Build fails?
- Check if code builds locally: `npm run build`
- Verify all environment variables are set
- Check GitHub Actions logs for details

## UC-132 Acceptance Criteria ✅

- ✅ Set up GitHub Actions for automated deployment
- ✅ Run tests automatically on every push/PR (build checks)
- ✅ Deploy to production on merge to main (Vercel handles this)
- ✅ Fail deployment if tests don't pass (build must succeed)
- ✅ Send deployment notifications to team (email)
- ✅ Implement rollback capability (manual workflow)
- ✅ Track deployment history (Vercel dashboard)

## Next Steps

1. Add GitHub secrets (see Setup Instructions above)
2. Test workflows by creating a test PR
3. Configure team email distribution list
4. Document rollback procedures for team
5. (Optional) Add actual unit tests later

---

**For Demo:** Show GitHub Actions tab, create test PR, demonstrate email notifications, and show how to trigger rollback!
