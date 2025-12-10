# GitHub Integration Setup Guide

## Overview
This guide will help you set up the GitHub OAuth integration feature that allows users to showcase their GitHub repositories on their profiles.

## Prerequisites
- A GitHub account
- Access to create GitHub OAuth Apps
- Local development environment running

## Step 1: Create a GitHub OAuth App

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App" or "Register a new application"
3. Fill in the application details:
   - **Application name**: `CS490 Project - Development` (or your preferred name)
   - **Homepage URL**: `http://localhost:3000` (or your CLIENT_URL)
   - **Authorization callback URL**: `http://localhost:5000/api/auth/github/callback`
     - ⚠️ **IMPORTANT**: This MUST match your `API_URL` + `/api/auth/github/callback`
     - If your backend runs on a different port, adjust accordingly
     - For production, use your production API URL

4. Click "Register application"
5. You'll see your **Client ID** - copy this
6. Click "Generate a new client secret" and copy the **Client Secret**
   - ⚠️ Save this immediately - you won't be able to see it again!

## Step 2: Configure Environment Variables

### Backend (.env)

Add the following to your `server/.env` file:

```bash
# GitHub OAuth Configuration
GITHUB_CLIENT_ID=your_client_id_here
GITHUB_CLIENT_SECRET=your_client_secret_here

# API URL - MUST match the callback URL in your GitHub OAuth App
API_URL=http://localhost:5000

# Client URL - Your frontend URL
CLIENT_URL=http://localhost:3000
```

### Frontend (.env.local)

Ensure your `web/.env.local` has:

```bash
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Step 3: Verify Configuration

### Common Issues and Solutions

#### "Invalid URI" Error
**Cause**: The `redirect_uri` sent to GitHub doesn't match what's registered in your OAuth App

**Solutions**:
1. Verify `API_URL` is set in `server/.env`
2. Check that the callback URL in your GitHub OAuth App matches exactly:
   ```
   {API_URL}/api/auth/github/callback
   ```
3. No trailing slashes
4. Check the server logs for the actual redirect URI being used

#### Missing Environment Variables
If you see "API_URL not configured" error:
1. Make sure `API_URL` is set in `server/.env`
2. Restart your development server after adding environment variables
3. Do NOT commit `.env` files to git

#### OAuth App Not Found
1. Verify `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are correct
2. Check that you're using the values from the same OAuth App
3. Regenerate the client secret if needed

## Step 4: Test the Integration

1. Start your backend server:
   ```bash
   cd server
   npm run dev
   ```

2. Start your frontend:
   ```bash
   cd web
   npm run dev
   ```

3. Navigate to your profile edit page or GitHub dashboard
4. Click "Connect GitHub"
5. You should be redirected to GitHub for authorization
6. After authorizing, you'll be redirected back to your app
7. You should see "GitHub Connected Successfully"

## Step 5: Using the Feature

Once connected, you can:
- Click "Sync Repositories" to fetch your GitHub repos
- Select up to 6 repositories to feature on your profile
- Link skills to repositories
- View featured repositories on your public profile

## Production Deployment

When deploying to production:

1. Create a new GitHub OAuth App with production URLs:
   - Homepage URL: Your production frontend URL
   - Callback URL: Your production API URL + `/api/auth/github/callback`

2. Update environment variables:
   ```bash
   API_URL=https://your-api-domain.com
   CLIENT_URL=https://your-frontend-domain.com
   GITHUB_CLIENT_ID=production_client_id
   GITHUB_CLIENT_SECRET=production_client_secret
   ```

3. Ensure your production environment has `NODE_ENV=production` set

## Security Notes

- Never commit `.env` files
- Client secrets should be kept secure
- Access tokens are stored in the database (consider encryption for production)
- OAuth state parameter provides CSRF protection
- Cookies are set with `httpOnly` and `secure` flags in production

## Troubleshooting

### Check Server Logs
The server now logs the redirect URI being used:
```
[GitHub Auth] Redirecting to GitHub with callback URI: http://localhost:5000/api/auth/github/callback
```

Compare this with your GitHub OAuth App settings.

### Verify Callback URL
Your GitHub OAuth App callback URL must be EXACTLY:
```
{API_URL}/api/auth/github/callback
```

No extra paths, no trailing slashes.

### Multiple Developers
Each developer should:
1. Create their own GitHub OAuth App OR
2. Share the same OAuth App and ensure everyone uses the same `API_URL` (e.g., `http://localhost:5000`)

## Support

If you encounter issues:
1. Check the server console for error messages
2. Verify all environment variables are set correctly
3. Ensure the GitHub OAuth App callback URL matches your `API_URL`
4. Clear browser cookies and try again
