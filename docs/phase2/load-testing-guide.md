# Load Testing Guide

Complete guide for load testing with k6 for UC-136 Scalability verification.

## Target Metrics

- ✅ **50 concurrent users** handled successfully
- ✅ **Response time < 500ms** (p95)
- ✅ **Error rate < 1%**
- ✅ **Database connections stable**
- ✅ **No memory leaks**

---

## 1. Installing k6

### macOS

```bash
brew install k6
```

### Linux (Ubuntu/Debian)

```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### Windows

Download from: https://k6.io/docs/get-started/installation/

Or using Chocolatey:
```bash
choco install k6
```

### Docker (Alternative)

```bash
docker pull grafana/k6
```

---

## 2. Running Load Tests

### Quick Start

```bash
# 1. Start your backend server
cd server
npm run dev

# 2. In another terminal, run k6 test
cd ..
k6 run scripts/load-test.js
```

### Custom Configuration

```bash
# Set custom API URL
k6 run --env API_URL=http://localhost:5000 scripts/load-test.js

# Increase virtual users
k6 run --vus 100 --duration 5m scripts/load-test.js

# Save results to file
k6 run scripts/load-test.js --out json=results.json
```

---

## 3. Understanding Test Stages

The load test has 5 stages:

```javascript
Stage 1: 30s  → Ramp up to 10 users    (warm-up)
Stage 2: 1m   → Ramp up to 25 users    (gradual increase)
Stage 3: 2m   → Ramp up to 50 users    (target load)
Stage 4: 2m   → Stay at 50 users       (sustained load)
Stage 5: 30s  → Ramp down to 0         (cooldown)
```

**Total Duration**: ~6 minutes

---

## 4. Test Scenarios

### Scenario 1: Health Check
- Tests server availability
- Target: < 200ms response

### Scenario 2: Browse Jobs
- Lists job opportunities
- Target: < 500ms response
- Tests database queries

### Scenario 3: User Profile
- Fetches user profile data
- Target: < 500ms response
- Tests authentication

### Scenario 4: Search
- Searches jobs with queries
- Target: < 600ms response
- Tests search performance

---

## 5. Reading Test Results

### Sample Output

```
     ✓ health check status 200
     ✓ health check response time < 200ms
     ✓ job opportunities status 200 or 401
     ✓ job opportunities response time < 500ms

     checks.........................: 98.50% ✓ 11820  ✗ 180
     data_received..................: 24 MB  4.0 kB/s
     data_sent......................: 1.2 MB 200 B/s
     http_req_duration..............: avg=187ms min=23ms med=156ms max=1.2s p(95)=421ms
     http_req_failed................: 0.50%  ✓ 60     ✗ 11940
     http_reqs......................: 12000  2000/s
     iterations.....................: 3000   500/s
     vus............................: 50     min=0    max=50
```

### Key Metrics Explained

**✅ Checks**: Test assertions passed
- Target: > 95% pass rate
- Result: 98.50% ✅

**✅ http_req_duration**: Response time
- `avg`: Average response time
- `p(95)`: 95th percentile (most important)
- Target: p(95) < 500ms
- Result: 421ms ✅

**✅ http_req_failed**: Error rate
- Target: < 1%
- Result: 0.50% ✅

**✅ http_reqs**: Requests per second
- Shows throughput
- Higher = better

**✅ vus**: Virtual users
- Should reach 50 during peak

---

## 6. Performance Thresholds

### Configured Thresholds

```javascript
thresholds: {
  'http_req_duration': ['p(95)<500'],  // 95% under 500ms
  'http_req_failed': ['rate<0.01'],    // <1% errors
}
```

### Pass/Fail Criteria

**✅ PASS**: All thresholds met
**❌ FAIL**: Any threshold exceeded

If test fails:
1. Check error messages
2. Review server logs
3. Optimize slow endpoints
4. Increase database pool size
5. Enable Redis caching

---

## 7. Advanced Testing

### Custom Scenarios

```bash
# Test specific endpoint
k6 run --env ENDPOINT=/api/job-opportunities scripts/load-test.js

# Stress test (push to limits)
k6 run --vus 200 --duration 10m scripts/load-test.js

# Spike test (sudden load)
k6 run --stage 0s:100,1m:100,30s:0 scripts/load-test.js
```

### Output Formats

```bash
# JSON output for analysis
k6 run scripts/load-test.js --out json=results.json

# CSV output
k6 run scripts/load-test.js --out csv=results.csv

# InfluxDB (for monitoring dashboard)
k6 run scripts/load-test.js --out influxdb=http://localhost:8086/k6
```

---

## 8. Monitoring During Tests

### Server Monitoring

**Terminal 1**: Server logs
```bash
cd server
npm run dev

# Watch for:
# - Database connection warnings
# - Memory usage
# - Error messages
```

**Terminal 2**: k6 test
```bash
k6 run scripts/load-test.js
```

### Database Monitoring

```bash
# Check active connections (PostgreSQL)
psql $DATABASE_URL -c "SELECT count(*) FROM pg_stat_activity;"

# Monitor queries
psql $DATABASE_URL -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"
```

### Redis Monitoring

**Upstash Dashboard**:
1. Go to https://console.upstash.com/
2. Click your database
3. View real-time metrics during test

---

## 9. Analyzing Results

### Response Time Percentiles

**Good Performance**:
```
p(50) = 120ms  ← 50% of requests
p(90) = 280ms  ← 90% of requests
p(95) = 420ms  ← 95% of requests ✅ (< 500ms target)
p(99) = 890ms  ← 99% of requests
```

**Poor Performance**:
```
p(50) = 450ms
p(90) = 1200ms
p(95) = 2100ms ❌ (exceeds 500ms target)
p(99) = 5000ms
```

### Common Bottlenecks

1. **Database queries** (slow queries)
   - Solution: Add indexes, use caching

2. **No connection pooling**
   - Solution: Configure pool in `database.pool.ts`

3. **Memory leaks**
   - Solution: Review async/await usage

4. **CPU saturation**
   - Solution: Optimize algorithms, add caching

---

## 10. Demo Preparation

### Screenshots to Capture

1. **k6 Test Running**:
   - Terminal showing test progress
   - Virtual users count increasing

2. **Test Results Summary**:
   - Final metrics table
   - All checks passing (green ✓)
   - p(95) < 500ms highlighted

3. **Server Logs**:
   - Show stable performance
   - No error messages
   - Redis cache hits

4. **Monitoring Dashboard** (optional):
   - Upstash metrics during test
   - CPU/Memory usage

### Demo Script

```
1. "Let me demonstrate load testing with 50 concurrent users..."
   - Run: k6 run scripts/load-test.js
   - Show test stages progressing

2. "As you can see, virtual users ramping up to 50..."
   - Point to 'vus' metric

3. "Response times staying under 500ms..."
   - Highlight p(95) metric
   - Show < 500ms ✅

4. "Error rate well below 1%..."
   - Show http_req_failed: 0.5%

5. "All thresholds passing..."
   - Show green ✓ for all checks
```

---

## 11. Test Scenarios by User Load

### Light Load (10 users)
```bash
k6 run --vus 10 --duration 2m scripts/load-test.js
```
**Expected**: All metrics excellent

### Medium Load (25 users)
```bash
k6 run --vus 25 --duration 3m scripts/load-test.js
```
**Expected**: Metrics still good

### Target Load (50 users)
```bash
k6 run scripts/load-test.js
```
**Expected**: Meets all thresholds

### Stress Test (100 users)
```bash
k6 run --vus 100 --duration 5m scripts/load-test.js
```
**Expected**: May exceed thresholds, identifies limits

---

## 12. Optimizations for Better Results

### Before Testing

- [ ] Enable Redis caching
- [ ] Configure database pooling
- [ ] Build production version
- [ ] Close unnecessary processes
- [ ] Use production database

### Configuration

```bash
# .env settings for optimal performance
DB_POOL_MIN=5
DB_POOL_MAX=10
REDIS_URL=<your-upstash-url>
CACHE_TTL=300
```

### After First Run

If results poor:
1. Enable caching → Retest
2. Increase DB pool → Retest
3. Add indexes → Retest
4. Optimize queries → Retest

---

## 13. Reporting Results

### Create Performance Report

```markdown
## Load Test Results

**Date**: 2024-XX-XX
**Configuration**: 50 concurrent users, 6 minute test

### Metrics
- ✅ Response Time (p95): 421ms (target: <500ms)
- ✅ Error Rate: 0.50% (target: <1%)
- ✅ Throughput: 2000 req/s
- ✅ Virtual Users: 50 (sustained)

### Thresholds
- ✅ http_req_duration p(95)<500ms: PASSED
- ✅ http_req_failed rate<0.01: PASSED

### Conclusion
Application handles 50 concurrent users with sub-500ms response times.
Production ready for estimated user load.
```

---

## 14. Troubleshooting

### Issue 1: High Error Rate (>1%)

**Causes**:
- Server crashes
- Database connection limit
- Timeout errors

**Solutions**:
1. Check server logs for errors
2. Increase database pool size
3. Add error handling
4. Use Redis to reduce DB load

### Issue 2: Slow Response Times (>500ms)

**Causes**:
- Slow database queries
- No caching
- CPU/memory limits

**Solutions**:
1. Enable Redis caching
2. Add database indexes
3. Optimize N+1 queries
4. Use connection pooling

### Issue 3: k6 Errors

**Error**: `connection refused`
**Solution**: Start backend server first

**Error**: `script not found`
**Solution**: Run from project root directory

---

## Summary

✅ **Load Test Setup**:
- k6 installed
- Test script configured
- 50 concurrent users scenario
- 6-minute test duration

✅ **Success Criteria**:
- p(95) response time < 500ms
- Error rate < 1%
- All checks passing
- Stable under sustained load

✅ **Demo Ready**:
- Run test successfully
- Show passing metrics
- Highlight sub-500ms response times
- Display error rate < 1%

**Next**: Document scaling strategies!
