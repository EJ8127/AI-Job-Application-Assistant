# Security Audit Checklist

Complete security testing guide for UC-135 Production Security Hardening.

## Quick Test Checklist

- [ ] XSS Protection verified
- [ ] CSRF Protection verified
- [ ] SQL Injection prevention verified
- [ ] Security headers present
- [ ] Rate limiting functional
- [ ] Input sanitization working
- [ ] Session security validated

---

## 1. XSS (Cross-Site Scripting) Protection

### Frontend Testing

**Test 1: Input Sanitization**
```bash
# Try to inject script in a form field
Input: <script>alert('XSS')</script>
Expected: Script tags stripped or encoded
```

**Test 2: HTML Injection**
```bash
# Try to inject HTML in user profile
Input: <img src=x onerror=alert('XSS')>
Expected: Tag sanitized or removed
```

**Test 3: URL Injection**
```bash
# Try to inject JavaScript in URL
Input: javascript:alert('XSS')
Expected: Invalid URL rejected
```

### Verification Steps

1. Open browser DevTools (F12)
2. Navigate to any form (contact, job application, etc.)
3. Enter malicious script: `<script>alert('XSS')</script>`
4. Submit form
5. **Expected**: Alert does NOT appear, script is sanitized
6. Check Network tab to see sanitized value sent to server

### Backend Testing

```bash
# Test XSS protection on API
curl -X POST http://localhost:5000/api/test-endpoint \
  -H "Content-Type: application/json" \
  -d '{"name":"<script>alert(\"XSS\")</script>"}'

# Expected: Response shows sanitized value without script tags
```

---

## 2. CSRF (Cross-Site Request Forgery) Protection

### Get CSRF Token

```bash
# Obtain CSRF token
curl http://localhost:5000/api/csrf-token

# Response:
# {
#   "token": "abc123...",
#   "headerName": "x-csrf-token"
# }
```

### Test 1: Request Without CSRF Token (Should Fail)

```bash
# Try POST request without CSRF token
curl -X POST http://localhost:5000/api/some-protected-endpoint \
  -H "Content-Type: application/json" \
  -d '{"data":"test"}'

# Expected: 403 Forbidden or CSRF error
```

### Test 2: Request With CSRF Token (Should Succeed)

```bash
# Try POST request with CSRF token
curl -X POST http://localhost:5000/api/some-protected-endpoint \
  -H "Content-Type: application/json" \
  -H "x-csrf-token: YOUR_TOKEN_HERE" \
  -d '{"data":"test"}'

# Expected: 200 OK or appropriate response
```

### Frontend Verification

1. Open browser DevTools → Application → Cookies
2. Find `csrf-token` cookie
3. Open Network tab
4. Submit any form (POST request)
5. Check request headers for `x-csrf-token`
6. **Expected**: Token present in header, request succeeds

---

## 3. SQL Injection Prevention

### Test Queries

**Prisma automatically prevents SQL injection via parameterized queries.**

```bash
# Test 1: Union-based injection
curl "http://localhost:5000/api/job-opportunities?search=1' UNION SELECT * FROM users--"

# Expected: No SQL error, query sanitized

# Test 2: Boolean-based injection
curl "http://localhost:5000/api/job-opportunities?search=1' OR '1'='1"

# Expected: No unauthorized data returned

# Test 3: Time-based injection
curl "http://localhost:5000/api/job-opportunities?search=1'; WAITFOR DELAY '00:00:05'--"

# Expected: No delay, query rejected
```

### Verification

1. All database queries use Prisma ORM (parameterized)
2. No raw SQL queries with user input
3. Input sanitization middleware catches SQL keywords
4. Test with malicious SQL patterns - should return 400 Bad Request

---

## 4. Security Headers

### Test Security Headers

```bash
# Check security headers
curl -I http://localhost:5000/health

# Expected headers:
# Content-Security-Policy: default-src 'self'...
# Strict-Transport-Security: max-age=31536000; includeSubDomains
# X-Frame-Options: DENY
# X-Content-Type-Options: nosniff
# Referrer-Policy: strict-origin-when-cross-origin
# Permissions-Policy: geolocation=(), microphone=()...
# X-XSS-Protection: 1; mode=block
```

### Browser DevTools Verification

1. Open DevTools (F12)
2. Navigate to Network tab
3. Reload page
4. Click on any request (e.g., document)
5. Go to Headers tab
6. Scroll to Response Headers
7. **Verify presence of**:
   - ✅ `content-security-policy`
   - ✅ `strict-transport-security`
   - ✅ `x-frame-options`
   - ✅ `x-content-type-options`
   - ✅ `referrer-policy`
   - ✅ `permissions-policy`

### Screenshot for Demo

Take screenshot showing all security headers in DevTools.

---

## 5. Rate Limiting

### Test General Rate Limit

```bash
# Send 101 requests quickly (limit is 100 per 15 min)
for i in {1..101}; do
  curl http://localhost:5000/health
  echo "Request $i"
done

# Expected: First 100 succeed, 101st returns 429 Too Many Requests
```

### Test Auth Rate Limit

```bash
# Try 6 login attempts (limit is 5 per 15 min)
for i in {1..6}; do
  curl -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
  echo "Attempt $i"
  sleep 1
done

# Expected: 6th attempt returns 429 with "Too many login attempts"
```

### Verification

1. Response status: `429 Too Many Requests`
2. Response body includes retry information
3. Response headers include `Retry-After`

---

## 6. Session Security

### Check Session Cookie Settings

```bash
# Login and check cookie
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}' \
  -c cookies.txt -v

# Check cookies.txt for session token
cat cookies.txt
```

### Verify Cookie Attributes

1. **httpOnly**: ✅ Prevents JavaScript access
2. **secure**: ✅ HTTPS only (production)
3. **sameSite**: ✅ CSRF protection
4. **maxAge**: ✅ 7 days expiry

### Browser Verification

1. Open DevTools → Application → Cookies
2. Find `session` or `token` cookie
3. Verify attributes:
   - ✅ HttpOnly checked
   - ✅ Secure checked (production)
   - ✅ SameSite: Strict or Lax

---

## 7. Demo Preparation

### Screenshots to Capture

1. **XSS Protection**:
   - Form input with `<script>` tag
   - Network tab showing sanitized value

2. **CSRF Protection**:
   - CSRF token in cookie (Application tab)
   - CSRF token in request header (Network tab)

3. **Security Headers**:
   - Response headers showing all security headers
   - Highlight CSP, HSTS, X-Frame-Options

4. **Rate Limiting**:
   - 429 response after exceeding limit
   - Retry-After header

### Demo Script

```
1. "Let me demonstrate XSS protection..."
   - Enter <script> in form
   - Show sanitization in Network tab

2. "Now CSRF protection..."
   - Show CSRF token in cookies
   - Show token included in POST request

3. "Security headers in browser DevTools..."
   - Open Network tab
   - Show CSP, HSTS headers

4. "Rate limiting test..."
   - Run curl loop
   - Show 429 response
```

---

## 8. Automated Security Scan

### Using npm audit

```bash
# Check for dependency vulnerabilities
cd server && npm audit
cd ../web && npm audit

# Fix non-breaking vulnerabilities
npm audit fix
```

### Security Checklist

- [ ] No `console.log` with sensitive data in production
- [ ] Environment variables not committed
- [ ] JWT secret is strong (32+ characters)
- [ ] CORS origins properly configured
- [ ] File upload restrictions in place
- [ ] Error messages don't leak sensitive info
- [ ] HTTPS enforced in production

---

## Summary

All security measures implemented:
- ✅ XSS prevention (input sanitization)
- ✅ CSRF protection (double-submit cookie)
- ✅ SQL injection prevention (Prisma ORM)
- ✅ Security headers (Helmet.js)
- ✅ Rate limiting (express-rate-limit)
- ✅ Session security (httpOnly, secure, sameSite)
- ✅ Input validation (express-validator + xss)

**Status**: Production ready ✅
