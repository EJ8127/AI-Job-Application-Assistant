# 💰 Free Tier Limitations

Understanding the limitations of free-tier cloud services used in this deployment.

## 📋 Overview

This guide documents the free tier limitations for each service and provides recommendations for staying within limits.

---

## Render.com (Backend Hosting)

### Free Tier Limits

| Resource | Limit | Notes |
|----------|-------|-------|
| **Monthly Hours** | 750 hours/month | Enough for 24/7 operation (744 hours/month) |
| **Instance RAM** | 512 MB | Shared across all processes |
| **CPU** | Shared | Performance varies based on load |
| **Bandwidth** | 100 GB/month | Outbound bandwidth |
| **Concurrent Requests** | Unlimited | But limited by CPU/RAM |
| **Sleep after Inactivity** | 15 minutes | 50-100ms cold start on first request |
| **Build Time** | 30 minutes max | Per deployment |
| **Deploy Frequency** | Unlimited | Automatic on git push |
| **Custom Domain** | ❌ Not available | Use `*.onrender.com` subdomain |
| **Persistent Disk** | ❌ Not available | Use database for persistence |

### Important Behaviors

**Service Sleep:**
- Services automatically sleep after **15 minutes of inactivity**
- First request after sleep takes **50-100ms** (cold start)
- Subsequent requests are fast
- **Workaround:** Set up a keep-alive ping every 10 minutes (optional)

**Memory Limit:**
- 512 MB RAM shared across Node.js and all processes
- If exceeded, service will crash and restart
- **Recommendation:** Monitor memory usage, optimize if needed

**No Persistent Disk:**
- File uploads cannot be stored on disk permanently
- **Solution:** Use Supabase Storage or cloud storage (S3, Cloudinary)

### Recommendations

✅ **Best Practices:**
- Keep dependencies minimal to reduce memory usage
- Implement graceful shutdown handlers
- Log errors for debugging (logs retained for 7 days)
- Monitor service health in Render dashboard

❌ **Avoid:**
- Large in-memory caches (use Redis if needed)
- Storing files on disk (use cloud storage)
- CPU-intensive operations (use background jobs)

### When to Upgrade

Consider paid tier ($7/month) if:
- Need always-on service (no sleep)
- Need more than 512 MB RAM
- Need custom domain
- Need faster CPU

---

## Vercel (Frontend Hosting)

### Free Tier Limits

| Resource | Limit | Notes |
|----------|-------|-------|
| **Deployments** | Unlimited | Per month |
| **Bandwidth** | 100 GB/month | Total bandwidth |
| **Build Minutes** | Unlimited | Build time |
| **Serverless Function Execution** | 100 GB-hours/month | ~100K requests |
| **Serverless Function Duration** | 10 seconds max | Per request |
| **Concurrent Builds** | 1 | One build at a time |
| **Team Members** | Unlimited | For collaboration |
| **Custom Domain** | ✅ Free | Bring your own domain |
| **Preview Deployments** | Unlimited | For PRs |
| **Analytics** | ✅ Basic | Web Analytics included |

### Important Behaviors

**Automatic Scaling:**
- Automatically scales to handle traffic
- Edge network (CDN) for fast global access
- No cold starts for static pages

**Build Time:**
- Typically 1-3 minutes for Next.js apps
- Unlimited build minutes on free tier
- Build cache speeds up subsequent builds

**Serverless Functions:**
- Used for Next.js API routes (if any)
- 10 second timeout (not an issue for this app)
- Automatic region deployment

### Recommendations

✅ **Best Practices:**
- Use static generation where possible (faster, cheaper)
- Optimize images with Next.js Image component
- Enable caching for API responses
- Use preview deployments for testing

❌ **Avoid:**
- Large bundle sizes (impacts performance)
- Unoptimized images (impacts bandwidth)
- Long-running API routes (use backend for this)

### When to Upgrade

Consider Pro tier ($20/month) if:
- Need more than 100 GB bandwidth
- Need password protection for deployments
- Need advanced analytics
- Need priority support

---

## Supabase (Database Hosting)

### Free Tier Limits

| Resource | Limit | Notes |
|----------|-------|-------|
| **Database Size** | 500 MB | Total database storage |
| **Bandwidth** | 2 GB/month | Outbound data transfer |
| **Concurrent Connections** | 60 | Total connections |
| **Storage** | 1 GB | For file uploads |
| **Storage Bandwidth** | 2 GB/month | File download bandwidth |
| **Edge Functions** | 500K requests/month | If using edge functions |
| **Realtime Messages** | 2M messages/month | If using realtime |
| **Auth MAU** | 50,000 | Monthly active users |
| **Backups** | Daily | 7-day retention |
| **Paused after Inactivity** | 1 week | Must have at least 1 query/week |

### Important Behaviors

**Database Connections:**
- **60 concurrent connections** is the hard limit
- Use connection pooling (`?pgbouncer=true`) to optimize
- PgBouncer manages connections efficiently
- Recommended pool size: 5-10 per backend instance

**Storage:**
- 500 MB for database (tables, indexes, data)
- Additional 1 GB for file storage (if needed)
- Monitor usage in Supabase dashboard

**Automatic Pause:**
- Projects automatically pause after **1 week of inactivity**
- Any query will wake it up
- **Workaround:** Set up weekly health check

**Bandwidth:**
- 2 GB/month outbound data transfer
- Includes all queries, file downloads, etc.
- **Recommendation:** Implement pagination, caching

### Recommendations

✅ **Best Practices:**
- Enable connection pooling (port 6543)
- Use indexes for frequently queried fields
- Implement pagination for large datasets
- Monitor connection count in dashboard
- Compress large text fields (JSON, descriptions)
- Clean up old/unused data regularly

❌ **Avoid:**
- Storing large files in database (use Storage)
- Unoptimized queries (add indexes)
- Fetching large datasets without pagination
- Connection leaks (always disconnect)

### When to Upgrade

Consider Pro tier ($25/month) if:
- Need more than 500 MB database storage
- Need more than 60 connections
- Need more than 2 GB bandwidth
- Need daily backups with point-in-time recovery
- Need dedicated CPU/RAM

---

## Firebase (Authentication)

### Free Tier Limits (Spark Plan)

| Resource | Limit | Notes |
|----------|-------|-------|
| **Phone Auth** | 10K verifications/month | India: 5K/month |
| **Email/Password** | Unlimited | No limit |
| **Google Sign-In** | Unlimited | No limit |
| **Connections** | 100 concurrent | Realtime database (if used) |
| **Storage** | 1 GB | For user files |
| **Bandwidth** | 10 GB/month | Download bandwidth |
| **Cloud Functions** | 125K invocations/month | If using functions |
| **Cloud Functions GB-seconds** | 40K GB-seconds/month | Compute time |

### Important Behaviors

**Authentication Methods:**
- Email/Password: ✅ Unlimited
- Google OAuth: ✅ Unlimited
- Phone Auth: ⚠️ Limited (not recommended on free tier)

**No Rate Limiting:**
- Firebase auth has high default limits
- Suitable for small to medium apps
- Automatic spam protection included

### Recommendations

✅ **Best Practices:**
- Use email/password or Google OAuth (unlimited)
- Avoid phone auth on free tier
- Enable abuse prevention in Firebase Console
- Monitor usage in Firebase Console

❌ **Avoid:**
- Phone authentication (limited to 10K/month)
- Storing large files (use Supabase Storage instead)

### When to Upgrade

Consider Blaze (pay-as-you-go) if:
- Need phone authentication at scale
- Need more than 1 GB storage
- Need cloud functions with longer execution time
- Want to use other Firebase services (Firestore, etc.)

---

## Summary: Total Monthly Limits

| Service | Key Limit | Recommendation |
|---------|-----------|----------------|
| **Render** | 750 hours/month | ✅ Sufficient for 24/7 |
| **Vercel** | 100 GB bandwidth | ✅ Sufficient for most demos |
| **Supabase** | 500 MB database | ⚠️ Monitor usage regularly |
| **Supabase** | 60 connections | ✅ Use connection pooling |
| **Firebase** | Unlimited auth | ✅ No concerns |

---

## Monitoring Usage

### Render.com

1. Dashboard → Service → Metrics
2. Monitor:
   - Memory usage
   - CPU usage
   - Request count
   - Response times

### Vercel

1. Dashboard → Project → Analytics
2. Monitor:
   - Bandwidth usage
   - Request count
   - Build time

### Supabase

1. Dashboard → Settings → Usage
2. Monitor:
   - Database size (500 MB limit)
   - Bandwidth (2 GB/month limit)
   - Connections (60 max)

### Firebase

1. Console → Usage and Billing
2. Monitor:
   - Authentication users
   - Phone verifications
   - Storage usage

---

## Staying Within Limits

### Database Size (500 MB)

**Strategies:**
```sql
-- Archive old data
-- Delete test data
-- Compress large text fields
-- Use foreign keys to avoid duplication
-- Paginate large queries
```

**Example: Clean up old logs**
```sql
DELETE FROM logs WHERE created_at < NOW() - INTERVAL '30 days';
```

### Database Connections (60 max)

**Strategies:**
```bash
# Use connection pooling
DATABASE_URL="...?pgbouncer=true"

# Reduce pool size per instance
DB_POOL_MAX=5

# Monitor connections
SELECT count(*) FROM pg_stat_activity;
```

### Bandwidth (2-100 GB/month)

**Strategies:**
```typescript
// Implement pagination
const users = await prisma.user.findMany({
  take: 20,  // Limit results
  skip: offset
});

// Use select to limit fields
const users = await prisma.user.findMany({
  select: { id: true, name: true }  // Only needed fields
});

// Enable caching
res.setHeader('Cache-Control', 'public, max-age=3600');
```

### Memory (512 MB on Render)

**Strategies:**
```typescript
// Avoid large in-memory caches
// Use streaming for large responses
// Implement pagination
// Monitor memory usage
console.log('Memory:', process.memoryUsage());
```

---

## Warning Signs

⚠️ **You're approaching limits when:**

- Database size > 400 MB (80% of 500 MB)
- Connection count > 50 (83% of 60)
- Bandwidth > 1.6 GB in first 3 weeks (80% of 2 GB)
- Backend memory usage > 400 MB (80% of 512 MB)

**Actions to take:**
1. Review usage in each dashboard
2. Optimize queries and data storage
3. Implement caching/pagination if not already
4. Consider upgrading if needed

---

## Cost Estimation for Upgrade

If you need to upgrade from free tier:

| Service | Plan | Cost | What You Get |
|---------|------|------|-------------|
| **Render** | Starter | $7/month | 512MB RAM, no sleep, custom domain |
| **Vercel** | Pro | $20/month | Unlimited bandwidth, team features |
| **Supabase** | Pro | $25/month | 8GB database, 100GB bandwidth, 200 connections |
| **Firebase** | Blaze | Pay-as-you-go | $0.05 per 100K phone auths |

**Total if upgrading all:** ~$52/month

**Recommended approach:**
- Start with free tier for all services
- Monitor usage closely
- Upgrade only the service that hits limits first
- Most demos/MVPs stay within free tier

---

## 🎯 Conclusion

The free tier is **perfect for:**
- ✅ Demos and presentations
- ✅ MVPs and prototypes
- ✅ Small to medium user bases (<100 daily users)
- ✅ Development and testing
- ✅ Portfolio projects

Consider upgrading when:
- ❌ Approaching 80% of any limit
- ❌ Need guaranteed uptime (no sleep)
- ❌ Need custom domain
- ❌ Scaling to hundreds of daily users
- ❌ Running in production with paying customers

**For your Sprint 4 demo:** Free tier is more than sufficient! 🎉
