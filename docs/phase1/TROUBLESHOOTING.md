# 🔧 Troubleshooting Guide

Common issues and solutions for the ATS Candidates application deployment and operation.

## 📋 Table of Contents

1. [Deployment Issues](#deployment-issues)
2. [Database Issues](#database-issues)
3. [Authentication Issues](#authentication-issues)
4. [CORS Issues](#cors-issues)
5. [Environment Variable Issues](#environment-variable-issues)
6. [Performance Issues](#performance-issues)
7. [SSL/HTTPS Issues](#ssl-https-issues)
8. [API Issues](#api-issues)

---

## Deployment Issues

### Backend Won't Start on Render

**Symptom:** Build succeeds but service won't start

**Common Causes:**
1. Missing environment variables
2. Database connection fails
3. Port configuration incorrect
4. Build output missing

**Solutions:**

```bash
# 1. Check Render logs
# Dashboard → Service → Logs

# 2. Verify all required env vars are set
# Dashboard → Service → Environment

# 3. Check build output exists
# Build command should include: npm run build
# Start command should be: npm start

# 4. Test locally with production settings
NODE_ENV=production npm run build
NODE_ENV=production npm start
```

**Required Environment Variables:**
- `NODE_ENV=production`
- `PORT=5000`
- `DATABASE_URL`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `JWT_SECRET`

### Frontend Build Fails on Vercel

**Symptom:** Build fails with various errors

**Common Causes:**
1. Missing `NEXT_PUBLIC_` environment variables
2. TypeScript errors
3. Build command incorrect
4. Out of memory

**Solutions:**

```bash
# 1. Check build logs in Vercel dashboard
# 2. Build locally to reproduce error
cd web
npm run build

# 3. Fix TypeScript errors
npm run build 2>&1 | grep error

# 4. Verify environment variables
# Vercel Dashboard → Project → Settings → Environment Variables
```

### Service Sleeps After 15 Minutes (Render Free Tier)

**Symptom:** First request after inactivity is slow (50-100ms delay)

**This is expected behavior on Render's free tier.**

**Solutions:**
1. **Accept it:** First request after sleep is slightly slower
2. **Keep-alive ping:** Set up external monitoring to ping every 10 minutes
3. **Upgrade:** Consider paid tier for always-on service

**Keep-Alive Service (Optional):**
```javascript
// Use a service like UptimeRobot or cron-job.org
// Ping: https://your-backend.onrender.com/health every 10 minutes
```

---

## Database Issues

### Connection Failed / ECONNREFUSED

**Symptom:**
```
Error: connect ECONNREFUSED
Error: P1001 Can't reach database server
```

**Solutions:**

```bash
# 1. Verify DATABASE_URL is correct
echo $DATABASE_URL

# 2. Check format includes connection pooling
postgresql://postgres.[PROJECT]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true
                                                  ^^^^              ^^^^^^^^^^^^^^
                                                  Port 6543         Required

# 3. Test connection from local machine
npx prisma db pull --schema=./server/prisma/schema.prisma

# 4. Verify Supabase project is active
# Check: https://supabase.com/dashboard

# 5. Check Supabase project status
# Status page: https://status.supabase.com/
```

### Too Many Connections

**Symptom:**
```
Error: remaining connection slots are reserved for non-replication superuser connections
```

**Solutions:**

```bash
# 1. Enable connection pooling
# DATABASE_URL must include: ?pgbouncer=true

# 2. Reduce connection pool size
DB_POOL_MAX=5  # Instead of 10

# 3. Check for connection leaks in code
# Ensure prisma.$disconnect() is called on shutdown

# 4. Monitor connections in Supabase
# Dashboard → Database → Settings → Connection count

# 5. Restart services to clear connections
# Render: Dashboard → Service → Manual Deploy → Clear build cache & deploy
```

### Migrations Fail

**Symptom:**
```
Error: P3009 migrate found failed migrations
```

**Solutions:**

```bash
# 1. Check migration status
cd server
npm run prisma:migrate:status

# 2. If migration failed partway:
# Option A: Fix manually and mark as applied
# Option B: Rollback and recreate

# 3. Reset migrations (dev only - destructive!)
npm run prisma:reset

# 4. For production issues:
# Manually inspect database schema
npx prisma studio

# Then create new migration to fix
npm run prisma:migrate
```

### Schema Out of Sync

**Symptom:**
```
Error: Prisma schema is not in sync with database
```

**Solutions:**

```bash
# 1. Regenerate Prisma Client
npm run prisma:generate

# 2. Pull schema from database
npx prisma db pull

# 3. Deploy pending migrations
npm run prisma:migrate:deploy

# 4. If nothing works (dev only):
npm run prisma:reset
```

---

## Authentication Issues

### Firebase Auth Not Working

**Symptom:** Cannot sign in/up, or tokens not recognized

**Solutions:**

```bash
# 1. Verify Firebase config (frontend)
# Check web/.env.local has all NEXT_PUBLIC_FIREBASE_* variables

# 2. Verify Firebase Admin SDK (backend)
# Check server/.env has FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY

# 3. Check authorized domains in Firebase Console
# Firebase → Authentication → Settings → Authorized domains
# Add: localhost, your-backend.onrender.com, your-app.vercel.app

# 4. Verify private key format
# Must include \n characters: "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# 5. Check Firebase project is active
# Console: https://console.firebase.google.com/
```

### JWT Token Errors

**Symptom:**
```
Error: jwt malformed
Error: jwt expired
Error: invalid signature
```

**Solutions:**

```bash
# 1. Verify JWT_SECRET is set
echo $JWT_SECRET

# 2. Ensure JWT_SECRET is same across all instances
# Check Render environment variables

# 3. Clear cookies and retry
# Browser DevTools → Application → Cookies → Clear all

# 4. Check token expiry setting
JWT_EXPIRY=7d  # Increase if needed

# 5. Verify token is being sent in requests
# Browser DevTools → Network → Request Headers → Authorization
```

---

## CORS Issues

### CORS Error in Browser Console

**Symptom:**
```
Access to fetch at 'https://backend.com' from origin 'https://frontend.com' has been blocked by CORS policy
```

**Solutions:**

```bash
# 1. Verify CLIENT_URL matches frontend domain
# Backend environment variable must match exactly:
CLIENT_URL=https://your-app.vercel.app

# 2. Check CORS configuration in server/src/app.ts
# Should use CLIENT_URL from environment

# 3. Restart backend after changing CLIENT_URL
# Render: Manual Deploy → Clear build cache

# 4. Check for protocol mismatch
# Both must use HTTPS in production

# 5. Verify credentials are included in frontend requests
fetch(url, {
  credentials: 'include' // Required for cookies
})
```

### CORS Preflight Fails

**Symptom:**
```
OPTIONS request fails with 404 or 500
```

**Solutions:**

```bash
# 1. Ensure CORS middleware is before routes
# In server/src/app.ts, cors() should be called before app.use('/api', routes)

# 2. Verify OPTIONS method is allowed
# Express handles this automatically with cors middleware

# 3. Check for custom headers
# Add any custom headers to CORS config:
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Custom-Header']
}))
```

---

## Environment Variable Issues

### Variables Not Loading

**Symptom:** Application behaves as if environment variables are not set

**Solutions:**

```bash
# 1. Check .env file location
# Backend: server/.env
# Frontend: web/.env.local

# 2. Restart development server
# Ctrl+C and restart npm run dev

# 3. Check syntax (no spaces around =)
# ✅ Correct: API_KEY=abc123
# ❌ Wrong: API_KEY = abc123

# 4. Verify dotenv is installed
npm list dotenv

# 5. Check environment variable is imported
# server/src/config/environment.ts should export it

# 6. For frontend variables, check NEXT_PUBLIC_ prefix
# Must have: NEXT_PUBLIC_API_URL (not API_URL)
```

### NEXT_PUBLIC Variables Not Available

**Symptom:** `process.env.NEXT_PUBLIC_*` is undefined in browser

**Solutions:**

```bash
# 1. Variables must be prefixed with NEXT_PUBLIC_
NEXT_PUBLIC_API_URL=...  # ✅ Works in browser
API_URL=...               # ❌ Only works server-side

# 2. Restart Next.js dev server
# Ctrl+C and npm run dev

# 3. Rebuild for production
npm run build

# 4. In Vercel, check environment variables are set
# Dashboard → Project → Settings → Environment Variables

# 5. Variables are embedded at build time, not runtime
# Must rebuild after changing variables
```

---

## Performance Issues

### Slow API Responses

**Symptom:** API calls take >1 second to complete

**Possible Causes & Solutions:**

```bash
# 1. Database queries not optimized
# Check Prisma logs (LOG_LEVEL=debug)
# Add indexes for frequently queried fields

# 2. N+1 query problem
# Use Prisma include/select to eager load related data
await prisma.user.findMany({
  include: { workExperiences: true } // Eager load
})

# 3. No connection pooling
# Verify DATABASE_URL has ?pgbouncer=true

# 4. Backend sleeping (Render free tier)
# First request after 15 min inactivity is slower
# Consider keep-alive ping or upgrade

# 5. Large response payloads
# Implement pagination
# Use select to only return needed fields

# 6. No caching
# Implement Redis cache for frequently accessed data
# Or use in-memory cache for reference data
```

### Frontend Loading Slowly

**Symptom:** Pages take long to load

**Solutions:**

```bash
# 1. Check Next.js production build
npm run build
npm start

# 2. Analyze bundle size
npx @next/bundle-analyzer

# 3. Optimize images
# Use Next.js Image component
# Compress images before uploading

# 4. Enable caching
# Vercel enables caching automatically
# Check browser DevTools → Network → Cache headers

# 5. Lazy load components
import dynamic from 'next/dynamic'
const HeavyComponent = dynamic(() => import('./Heavy'))
```

---

## SSL/HTTPS Issues

### Mixed Content Warning

**Symptom:**
```
Mixed Content: The page was loaded over HTTPS, but requested an insecure resource
```

**Solutions:**

```bash
# 1. Ensure API_URL uses HTTPS in production
NEXT_PUBLIC_API_URL=https://backend.onrender.com/api  # ✅
NEXT_PUBLIC_API_URL=http://backend.onrender.com/api   # ❌

# 2. Check all external resources use HTTPS
# Images, fonts, CDN resources, etc.

# 3. Update hardcoded URLs in code
# Search for 'http://' in codebase
```

### SSL Certificate Error

**Symptom:**
```
NET::ERR_CERT_AUTHORITY_INVALID
```

**Solutions:**

```bash
# 1. For Render/Vercel, this should never happen
# They provide automatic SSL certificates

# 2. If using custom domain:
# Wait 10-15 minutes after adding domain
# Certificate provisioning takes time

# 3. Verify domain DNS is configured correctly
# Check CNAME/A records point to Render/Vercel

# 4. Force refresh browser cache
# Ctrl+Shift+R (Chrome/Firefox)
```

---

## API Issues

### 404 Not Found

**Symptom:** API endpoint returns 404

**Solutions:**

```bash
# 1. Verify API URL is correct
# Should be: https://backend.com/api/endpoint
# Not: https://backend.com/endpoint

# 2. Check route is registered
# server/src/routes/index.ts should export the route

# 3. Verify HTTP method matches
# GET /api/users vs POST /api/users

# 4. Check for typos in endpoint path
# /api/users vs /api/user

# 5. Backend logs should show the request
# Render Dashboard → Logs
```

### 500 Internal Server Error

**Symptom:** API returns 500 status code

**Solutions:**

```bash
# 1. Check backend logs for error details
# Render Dashboard → Logs

# 2. Common causes:
# - Database query failed
# - Missing environment variable
# - Uncaught exception in code

# 3. Test endpoint locally
curl -X POST http://localhost:5000/api/endpoint \
  -H "Content-Type: application/json" \
  -d '{"key":"value"}'

# 4. Add try-catch blocks
try {
  await operation()
} catch (error) {
  console.error('Error:', error)
  res.status(500).json({ error: 'Internal server error' })
}
```

### 401 Unauthorized

**Symptom:** API returns 401 even with valid credentials

**Solutions:**

```bash
# 1. Check token is being sent
# Browser DevTools → Network → Request Headers
# Should have: Authorization: Bearer <token>

# 2. Verify token is valid
# Check expiry: JWT_EXPIRY setting
# Check signature: JWT_SECRET must match

# 3. Check middleware order
# Auth middleware should be after CORS middleware

# 4. Verify Firebase token is valid
# Check Firebase console for project issues

# 5. Clear auth cookies and re-login
```

---

## Getting More Help

### Checking Logs

**Render Backend Logs:**
1. Dashboard → Service → Logs
2. Filter by error level
3. Download logs for detailed analysis

**Vercel Frontend Logs:**
1. Dashboard → Deployments → Click deployment
2. View build logs and runtime logs
3. Check Functions logs for serverless functions

**Supabase Database Logs:**
1. Dashboard → Database → Logs
2. Check query logs for slow queries
3. Monitor connection count

### Debug Mode

**Enable Debug Logging:**

```bash
# Backend
LOG_LEVEL=debug
LOG_FORMAT=simple

# Restart service to see detailed logs
```

**Frontend Debug:**

```javascript
// Add to browser console
localStorage.setItem('debug', '*')
// Reload page
```

### Testing Locally

```bash
# Test with production-like settings
NODE_ENV=production npm run build
NODE_ENV=production npm start

# Test database connection
npx prisma studio

# Test API endpoints
curl https://your-backend.onrender.com/health
```

### Contact Support

- **Render Support:** https://render.com/docs/support
- **Vercel Support:** https://vercel.com/support
- **Supabase Support:** https://supabase.com/docs/support
- **Prisma Support:** https://github.com/prisma/prisma/discussions

### Additional Resources

- [DEPLOYMENT.md](./DEPLOYMENT.md) - Deployment instructions
- [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md) - Environment configuration
- [DATABASE_SETUP.md](./DATABASE_SETUP.md) - Database setup
- [FREE_TIER_LIMITATIONS.md](./FREE_TIER_LIMITATIONS.md) - Free tier limitations
