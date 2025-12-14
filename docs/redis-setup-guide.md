# Redis Setup Guide (Upstash)

Complete guide to setting up Redis caching with Upstash for UC-136 Scalability.

## Why Upstash?

- ✅ **True free tier** (10K commands/day)
- ✅ **No credit card required**
- ✅ **10MB storage**
- ✅ **Global edge caching**
- ✅ **Serverless architecture**
- ✅ **Easy setup**

---

## Step-by-Step Setup

### 1. Create Upstash Account

1. Go to: https://upstash.com/
2. Click **"Sign Up"** (top right)
3. Choose sign-up method:
   - GitHub (recommended - fastest)
   - Google
   - Email

4. Complete sign-up process
5. Verify email (if using email signup)

### 2. Create Redis Database

1. After login, you'll see the dashboard
2. Click **"Create Database"** (green button)
3. Configure database:

   **Database Name**: `ats-candidates-cache`

   **Type**: `Regional` (free tier)

   **Region**: Choose closest to your backend
   - US East (N. Virginia) - `us-east-1`
   - US West (Oregon) - `us-west-2`
   - EU (Ireland) - `eu-west-1`

   **TLS**: ✅ Enabled (recommended)

   **Eviction**: `allkeys-lru` (default)

4. Click **"Create"**

### 3. Get Connection Credentials

After database is created:

1. You'll see database dashboard
2. Scroll to **"REST API"** section
3. Copy these values:

   ```
   UPSTASH_REDIS_REST_URL: https://your-db-xxxxx.upstash.io
   UPSTASH_REDIS_REST_TOKEN: AxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxQ==
   ```

### 4. Configure Environment Variables

#### For Local Development

1. Open your `.env` file in the `/server` directory
2. Add these lines:

   ```bash
   # Redis Configuration (Upstash)
   REDIS_URL=rediss://default:YOUR_TOKEN_HERE@your-db-xxxxx.upstash.io:6379
   CACHE_TTL=300
   ```

   **Note**: Replace `YOUR_TOKEN_HERE` with your actual token!

#### Alternative Format

Upstash also provides connection string in different formats:

**Format 1** (Redis URI):
```bash
REDIS_URL=rediss://default:AxxxQ==@your-db.upstash.io:6379
```

**Format 2** (Redis URL from dashboard):
```bash
REDIS_URL=redis://default:AxxxQ==@your-db.upstash.io:6379
```

Use **Format 1** (with `rediss://` for TLS) for production.

### 5. Test Connection

Start your backend server:

```bash
cd server
npm run dev
```

Look for these messages in console:

```
✓ Redis connecting...
✓ Redis ping successful
✓ Redis connected successfully
```

If you see errors:
```
✗ Redis error: Connection timeout
⚠ Application will run without caching
```

Check:
- URL format is correct
- Token is correct (no extra spaces)
- Network allows connections to Upstash

---

## Environment Variables Reference

Add to `/server/.env`:

```bash
# ==============================================================================
# REDIS CACHING (Upstash)
# ==============================================================================
# Redis connection URL
# Format: rediss://default:TOKEN@host.upstash.io:6379
REDIS_URL=rediss://default:YOUR_TOKEN@your-db.upstash.io:6379

# Cache TTL (time to live) in seconds
# Default: 300 (5 minutes)
CACHE_TTL=300

# Database Pool Configuration
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_CONNECTION_TIMEOUT=10000
```

---

## Production Deployment

### Render.com

1. Go to Render dashboard
2. Select your backend service
3. Click **"Environment"** tab
4. Add environment variables:
   - `REDIS_URL`: Your Upstash connection string
   - `CACHE_TTL`: `300`
5. Click **"Save Changes"**
6. Service will auto-redeploy

### Vercel (for Next.js frontend)

Upstash is **backend only** - frontend doesn't need Redis URL.

---

## Testing Cache

### 1. Test Cache Hit/Miss

```bash
# First request (cache MISS)
curl http://localhost:5000/api/job-opportunities \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -v

# Look for header: X-Cache: MISS

# Second request (cache HIT)
curl http://localhost:5000/api/job-opportunities \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -v

# Look for header: X-Cache: HIT
```

### 2. Monitor Cache Usage

**Upstash Dashboard**:
1. Go to https://console.upstash.com/
2. Click on your database
3. View **"Metrics"** tab
4. See:
   - Commands per second
   - Storage usage
   - Hit/miss ratio

### 3. Manual Cache Operations

Use Redis CLI (optional):

```bash
# Install Redis CLI
brew install redis

# Connect to Upstash
redis-cli -u rediss://default:YOUR_TOKEN@your-db.upstash.io:6379

# Check all keys
KEYS *

# Get a key
GET "user:123:profile"

# Delete a key
DEL "user:123:profile"

# Flush all cache
FLUSHALL
```

---

## Caching Strategy

### What Gets Cached

1. **User Profiles** - 15 minutes
2. **Job Listings** - 5 minutes
3. **Company Data** - 1 hour
4. **Static Content** - 24 hours

### Cache Keys Pattern

```
user:{userId}:profile
user:{userId}:applications
job:{jobId}
jobs:list:{page}:{limit}
company:{companyId}
team:{teamId}:members
```

### Cache Invalidation

Cache is automatically invalidated when:
- User updates profile → `user:{userId}:*` deleted
- New job created → `jobs:list:*` deleted
- Application submitted → User applications cache cleared

---

## Free Tier Limits

**Upstash Free Tier**:
- ✅ 10,000 commands per day
- ✅ 10 MB storage
- ✅ 1 database
- ✅ Unlimited requests (within command limit)

**What counts as a command?**
- GET, SET, DEL, EXISTS = 1 command each
- KEYS, FLUSHALL = 1 command

**Estimated usage** (50 concurrent users):
- ~5,000 commands/day
- ~2 MB storage
- Well within free tier ✅

---

## Troubleshooting

### Issue 1: Connection Timeout

**Error**: `Redis error: Connection timeout`

**Solutions**:
1. Check firewall allows outbound HTTPS (port 6379)
2. Verify Upstash URL is correct
3. Try without TLS: `redis://` instead of `rediss://`

### Issue 2: Authentication Failed

**Error**: `WRONGPASS invalid username-password pair`

**Solutions**:
1. Regenerate token in Upstash dashboard
2. Copy token carefully (no spaces)
3. Ensure token is in `.env` file

### Issue 3: Application Works Without Redis

**Message**: `⚠ Redis is not configured. Caching is disabled.`

**This is normal!** Application gracefully degrades without Redis.
- Features work normally
- No caching benefit
- Check `REDIS_URL` in `.env`

---

## Monitoring Performance

### Check Cache Hit Rate

Ideal: **70%+ cache hit rate**

In Upstash dashboard:
1. Go to Metrics
2. Look for "Hit Rate"
3. **Good**: 70-90% hits
4. **Poor**: <50% hits (adjust TTL)

### Optimize Cache TTL

Current TTLs:
```typescript
// Short (5 min) - frequently changing
jobs:list → 300 seconds

// Medium (15 min) - moderate changes
user:profile → 900 seconds

// Long (1 hour) - rarely changes
company:data → 3600 seconds
```

Adjust in `/server/.env`:
```bash
CACHE_TTL=300  # Default for all cached items
```

---

## Alternative: Redis Cloud (Not Recommended)

If Upstash doesn't work, use Redis Cloud:

1. Go to: https://redis.com/try-free/
2. Sign up (requires credit card)
3. Create 30MB free database
4. Get connection string
5. Add to `.env` as `REDIS_URL`

**Why not recommended**: Requires credit card, slower setup.

---

## Summary

✅ **Setup Complete When**:
- Upstash account created
- Database created
- `REDIS_URL` in `.env`
- Server starts with "Redis connected successfully"
- Cache headers show HIT/MISS

✅ **Demo Ready**:
- Show Upstash dashboard (metrics)
- Show Redis connection logs
- Show X-Cache header in Network tab
- Show cache performance improvement

**Next**: Run load tests with caching enabled!
