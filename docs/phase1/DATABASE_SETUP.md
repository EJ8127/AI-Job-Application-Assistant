# 🗄️ Database Setup Guide

This guide covers setting up, migrating, and maintaining the PostgreSQL database for the ATS Candidates application.

## 📋 Table of Contents

1. [Database Overview](#database-overview)
2. [Development Database Setup](#development-database-setup)
3. [Production Database Setup](#production-database-setup)
4. [Database Migrations](#database-migrations)
5. [Database Seeding](#database-seeding)
6. [Connection Pooling](#connection-pooling)
7. [Backup and Restore](#backup-and-restore)
8. [Troubleshooting](#troubleshooting)

---

## Database Overview

### Technology Stack

- **Database:** PostgreSQL 15+
- **ORM:** Prisma
- **Hosting:** Supabase (free tier)
- **Connection Pooling:** PgBouncer (via Supabase)

### Database Architecture

The application uses a single PostgreSQL database with the following main tables:
- `user_profiles` - Core user profile data
- `work_experiences` - Work history
- `education` - Education history
- `skills` - User skills
- `job_opportunities` - Job applications
- `team_*` tables - Team collaboration features
- And many more...

See `server/prisma/schema.prisma` for the complete schema.

---

## Development Database Setup

### Option 1: Supabase (Recommended)

**Step 1: Create Development Project**

1. Go to https://supabase.com/dashboard
2. Click **"New Project"**
3. Fill in:
   - **Name:** `ats-candidates-development`
   - **Database Password:** Save this password!
   - **Region:** Choose closest to you
   - **Pricing Plan:** Free
4. Click **"Create new project"**

**Step 2: Get Connection String**

1. Go to **Project Settings** → **Database**
2. Find **Connection Pooling** section
3. Select **Transaction** mode
4. Copy the connection string:
   ```
   postgresql://postgres.[PROJECT]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true
   ```

**Step 3: Configure Environment**

Create `server/.env`:

```bash
DATABASE_URL="postgresql://postgres.[PROJECT]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true"
```

### Option 2: Local PostgreSQL

**Step 1: Install PostgreSQL**

```bash
# macOS
brew install postgresql@15
brew services start postgresql@15

# Ubuntu/Debian
sudo apt-get install postgresql-15

# Windows
# Download from: https://www.postgresql.org/download/windows/
```

**Step 2: Create Database**

```bash
# Connect to PostgreSQL
psql postgres

# Create database
CREATE DATABASE ats_candidates_dev;

# Create user (optional)
CREATE USER ats_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE ats_candidates_dev TO ats_user;
```

**Step 3: Configure Environment**

Create `server/.env`:

```bash
DATABASE_URL="postgresql://ats_user:your_password@localhost:5432/ats_candidates_dev"
```

---

## Production Database Setup

### Step 1: Create Production Supabase Project

1. Go to https://supabase.com/dashboard
2. Click **"New Project"**
3. Fill in:
   - **Name:** `ats-candidates-production`
   - **Database Password:** **STRONG PASSWORD** (save securely!)
   - **Region:** Choose closest to your users
   - **Pricing Plan:** Free
4. Wait for project creation (~2 minutes)

### Step 2: Get Production Connection String

1. Go to **Project Settings** → **Database**
2. Scroll to **Connection Pooling**
3. **Important:** Select **Transaction** mode (not Session mode)
4. Copy the connection string:
   ```
   postgresql://postgres.[PROJECT]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true
   ```

### Step 3: Configure Connection Pooling

**Why Connection Pooling?**
- Free tier: 60 concurrent connections
- Multiple app instances need to share connections
- PgBouncer manages connection pooling automatically

**Connection String Format:**
```
postgresql://postgres.[PROJECT]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true
                                                  ^^^^              ^^^^^^^^^^^^^^
                                                  Port 6543         Enable pooling
```

⚠️ **Critical:** Use port **6543** with `?pgbouncer=true`, not port 5432!

---

## Database Migrations

### Understanding Prisma Migrations

Migrations track database schema changes over time. Each migration is a SQL file that describes how to transform the database schema.

### Creating Migrations (Development)

When you modify `server/prisma/schema.prisma`:

```bash
cd server

# Create a new migration
npm run prisma:migrate

# Prisma will prompt for migration name
# Example: "add_user_avatar_field"
```

This creates:
- Migration SQL file in `server/prisma/migrations/`
- Updates the database
- Regenerates Prisma Client

### Applying Migrations (Production)

**Option A: From Local Machine**

```bash
cd server

# Set production database URL
export DATABASE_URL="your-production-connection-string"

# Deploy migrations
npm run prisma:migrate:deploy

# Verify
npm run prisma:migrate:status
```

**Option B: From Render.com Dashboard**

1. Go to Render dashboard
2. Select your service
3. Go to **"Shell"** tab
4. Run:
   ```bash
   cd /app
   npx prisma migrate deploy
   ```

**Option C: Automatic on Deploy**

Modify `render.yaml` build command:

```yaml
buildCommand: npm install && npx prisma generate && npx prisma migrate deploy && npm run build
```

### Migration Commands

```bash
# Development: Create and apply migration
npm run prisma:migrate

# Production: Apply existing migrations
npm run prisma:migrate:deploy

# Check migration status
npm run prisma:migrate:status

# Reset database (⚠️ DESTRUCTIVE - dev only)
npm run prisma:reset

# Push schema without migrations (quick dev)
npm run db:push
```

### Best Practices

1. **Always create migrations in development first**
2. **Test migrations on staging before production**
3. **Never edit migration files manually**
4. **Commit migrations to git**
5. **Review migration SQL before applying to production**

---

## Database Seeding

### What is Seeding?

Seeding populates the database with initial reference data needed for the application to function.

### Running the Seed Script

```bash
cd server

# Development
npm run prisma:seed

# Production (set DATABASE_URL first)
DATABASE_URL="your-production-url" npm run prisma:seed
```

### What Gets Seeded

The seed script in `server/prisma/seed.ts` includes:

- ✅ Reference data lists (industries, job titles, skills)
- ❌ Not user data (privacy concerns)
- ❌ Not test data (use separate test scripts)

### Custom Seeding

Edit `server/prisma/seed.ts` to add your own seed data:

```typescript
// Example: Seed industries lookup table
await prisma.industry.createMany({
  data: INDUSTRIES.map(name => ({ name })),
  skipDuplicates: true, // Idempotent
});
```

---

## Connection Pooling

### Why Connection Pooling?

- **Free tier limit:** Supabase allows 60 concurrent connections
- **Multiple instances:** Each backend instance needs connections
- **Efficiency:** Reusing connections is faster than creating new ones

### Supabase Connection Pooling (PgBouncer)

Supabase provides built-in connection pooling via PgBouncer.

**Two Modes:**

1. **Transaction Mode (Recommended)**
   - Port: 6543
   - Best for serverless/short-lived connections
   - Prisma compatible
   ```
   postgresql://...@host:6543/postgres?pgbouncer=true
   ```

2. **Session Mode (Not recommended)**
   - Port: 5432
   - Persistent connections
   - Uses more connection slots

### Application-Level Configuration

Configure pool size in environment variables:

```bash
# Minimum connections (kept alive)
DB_POOL_MIN=2

# Maximum connections per instance
DB_POOL_MAX=10

# Connection timeout
DB_CONNECTION_TIMEOUT=10000
```

### Calculating Pool Size

**Formula:**
```
Total Connections Needed = (Backend Instances × DB_POOL_MAX)
```

**Example:**
- Free tier limit: 60 connections
- Backend instances: 3
- Max pool per instance: 10
- Total usage: 3 × 10 = 30 connections ✅

**Recommendations:**
- Single instance: DB_POOL_MAX=10
- Multiple instances: DB_POOL_MAX=5-7
- Always leave headroom for admin connections

### Monitoring Connections

**Supabase Dashboard:**
1. Go to **Database** → **Settings**
2. View **Connection count** graph
3. Alert when approaching limit

**SQL Query:**
```sql
SELECT count(*) FROM pg_stat_activity;
```

---

## Backup and Restore

### Automatic Backups (Supabase)

**Free Tier:**
- Daily automatic backups
- 7-day retention
- Point-in-time recovery (last 7 days)

**Accessing Backups:**
1. Supabase Dashboard → **Database** → **Backups**
2. Select backup date
3. Restore with one click

### Manual Backups

**Export Database:**

```bash
# Using pg_dump
pg_dump "postgresql://..." > backup.sql

# Compressed backup
pg_dump "postgresql://..." | gzip > backup.sql.gz
```

**Schedule Backups (Cron):**

```bash
# Add to crontab
0 2 * * * pg_dump "postgresql://..." | gzip > /backups/ats-$(date +\%Y\%m\%d).sql.gz
```

### Restore from Backup

```bash
# From SQL file
psql "postgresql://..." < backup.sql

# From compressed file
gunzip -c backup.sql.gz | psql "postgresql://..."
```

### Production Backup Strategy

1. **Rely on Supabase automatic backups** (free tier: 7 days)
2. **Manual weekly backups** for long-term retention
3. **Test restore process** regularly
4. **Store backups securely** (encrypted, off-site)

### Backup Before Major Changes

```bash
# Before migrations or schema changes
pg_dump "postgresql://..." > backup-before-migration.sql

# Then proceed with migration
npm run prisma:migrate:deploy
```

---

## Troubleshooting

### Common Issues

**1. Connection Refused**

```
Error: connect ECONNREFUSED
```

**Solutions:**
- Check DATABASE_URL is correct
- Verify Supabase project is active (not paused)
- Check network/firewall settings
- Verify you're using port 6543 (not 5432)

**2. Too Many Connections**

```
Error: remaining connection slots are reserved
```

**Solutions:**
- Reduce DB_POOL_MAX in environment variables
- Check for connection leaks (use `await prisma.$disconnect()`)
- Verify PgBouncer is enabled (`?pgbouncer=true`)
- Consider upgrading Supabase tier (if needed)

**3. Migration Fails**

```
Error: P3009 Migration failed
```

**Solutions:**
- Check migration SQL for syntax errors
- Verify database state matches expected state
- Review `prisma migrate status`
- Manually fix database schema if needed
- Create new migration to fix issues

**4. Schema Out of Sync**

```
Error: Prisma schema is not in sync with database
```

**Solutions:**
```bash
# Regenerate Prisma Client
npm run prisma:generate

# Or reset migrations (dev only)
npm run prisma:reset
```

**5. SSL Connection Error**

```
Error: SSL connection required
```

**Solutions:**
- Add `?sslmode=require` to DATABASE_URL
- For Supabase, this is handled automatically

### Getting Help

- Check Supabase status: https://status.supabase.com/
- Prisma docs: https://www.prisma.io/docs
- See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)

### Useful Database Commands

```bash
# Check Prisma version
npx prisma --version

# View database schema
npx prisma db pull

# Open Prisma Studio (GUI)
npm run prisma:studio

# Validate Prisma schema
npx prisma validate

# Format Prisma schema
npx prisma format
```

---

## Database Health Monitoring

### Health Check Endpoint

Test database connectivity:

```bash
curl https://your-backend.onrender.com/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "2025-12-11T..."
}
```

### Application Monitoring

The backend includes database health checks:

```typescript
import { getDatabaseStatus } from './config/database';

const status = await getDatabaseStatus();
console.log(status);
// { connected: true, latency: 45 }
```

---

## 🎉 Summary

- ✅ Use Supabase for both development and production
- ✅ Enable connection pooling (port 6543 + pgbouncer=true)
- ✅ Run migrations with `prisma migrate deploy` in production
- ✅ Seed reference data with `npm run prisma:seed`
- ✅ Monitor connection usage to stay within free tier limits
- ✅ Rely on Supabase automatic backups (7-day retention)
- ✅ Test restore process regularly

For deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).
