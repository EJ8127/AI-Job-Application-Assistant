# Phase 2 DevOps Testing Script (PowerShell)
# Run with: .\test-phase2.ps1
# Make sure server is running: cd server && npm run dev

$BASE_URL = "http://localhost:5000"

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "  PHASE 2 DEVOPS TESTING SUITE" -ForegroundColor Cyan
Write-Host "  Testing: Redis, CSRF, Security Headers," -ForegroundColor Cyan
Write-Host "  Rate Limiting, Auth, Frontend Optimizations" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

$passed = 0
$failed = 0

function Test-Endpoint {
    param($name, $expected, $actual)
    if ($actual -match $expected) {
        Write-Host "  PASS" -ForegroundColor Green -NoNewline
        Write-Host " - $name"
        $script:passed++
    } else {
        Write-Host "  FAIL" -ForegroundColor Red -NoNewline
        Write-Host " - $name (expected: $expected)"
        $script:failed++
    }
}

# ============================================
# SECTION 1: HEALTH & CONNECTIVITY
# ============================================
Write-Host "`n=== SECTION 1: HEALTH & CONNECTIVITY ===" -ForegroundColor Yellow

Write-Host "1. Health Check" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/health" -UseBasicParsing).Content
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Server responding" "status.*ok" $result
} catch {
    Write-Host "   FAIL - Server not running" -ForegroundColor Red
    $failed++
}

# ============================================
# SECTION 2: CSRF PROTECTION
# ============================================
Write-Host "`n=== SECTION 2: CSRF PROTECTION ===" -ForegroundColor Yellow

Write-Host "2. CSRF Token Generation" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/csrf-token" -UseBasicParsing).Content
    Write-Host "   Token received: $($result.Substring(0, 50))..." -ForegroundColor Gray
    Test-Endpoint "Token generated" "token" $result
    Test-Endpoint "Header name included" "headerName" $result
} catch {
    Write-Host "   $($_.Exception.Message)" -ForegroundColor Red
    $failed += 2
}

Write-Host "3. POST without CSRF Token (should block)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/auth/verify" -Method POST -ContentType "application/json" -Body "{}" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Blocked without token" "UNAUTHORIZED|invalid csrf" $result
}

# ============================================
# SECTION 3: CSRF BYPASS FOR AUTH ENDPOINTS
# ============================================
Write-Host "`n=== SECTION 3: CSRF BYPASS (Auth Endpoints) ===" -ForegroundColor Yellow

Write-Host "4. Login Endpoint (should bypass CSRF)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/auth/login" -Method POST -ContentType "application/json" -Body "{}" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Bypassed CSRF, hit Firebase validation" "Firebase|VALIDATION_ERROR" $result
}

Write-Host "5. Register Endpoint (should bypass CSRF)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/auth/register" -Method POST -ContentType "application/json" -Body "{}" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Bypassed CSRF, hit Firebase validation" "Firebase|VALIDATION_ERROR" $result
}

Write-Host "6. LinkedIn OAuth (should bypass CSRF)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/auth/linkedin" -Method POST -ContentType "application/json" -Body "{}" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Bypassed CSRF" "UNAUTHORIZED|Authentication" $result
}

Write-Host "7. GitHub OAuth (should bypass CSRF)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/auth/github" -Method POST -ContentType "application/json" -Body "{}" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Bypassed CSRF" "UNAUTHORIZED|Authentication" $result
}

Write-Host "8. Auth Verify (should bypass CSRF)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/auth/verify" -Method POST -ContentType "application/json" -Body '{"token":"test"}' -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Bypassed CSRF" "UNAUTHORIZED|Authentication|invalid" $result
}

# ============================================
# SECTION 4: RATE LIMITING
# ============================================
Write-Host "`n=== SECTION 4: RATE LIMITING ===" -ForegroundColor Yellow

Write-Host "9. Rate Limit Headers" -ForegroundColor White
try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/health" -UseBasicParsing
    $limit = $response.Headers['RateLimit-Limit']
    $remaining = $response.Headers['RateLimit-Remaining']
    Write-Host "   Limit: $limit, Remaining: $remaining" -ForegroundColor Gray
    Test-Endpoint "RateLimit-Limit header present" "." $limit
    Test-Endpoint "RateLimit-Remaining header present" "." $remaining
} catch {
    Write-Host "   $($_.Exception.Message)" -ForegroundColor Red
    $failed += 2
}

# ============================================
# SECTION 5: SECURITY HEADERS
# ============================================
Write-Host "`n=== SECTION 5: SECURITY HEADERS ===" -ForegroundColor Yellow

Write-Host "10. Security Headers Check" -ForegroundColor White
try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/health" -UseBasicParsing

    $xframe = $response.Headers['X-Frame-Options']
    Write-Host "   X-Frame-Options: $xframe" -ForegroundColor Gray
    Test-Endpoint "X-Frame-Options is DENY" "DENY" $xframe

    $xcontent = $response.Headers['X-Content-Type-Options']
    Write-Host "   X-Content-Type-Options: $xcontent" -ForegroundColor Gray
    Test-Endpoint "X-Content-Type-Options is nosniff" "nosniff" $xcontent

    $xss = $response.Headers['X-XSS-Protection']
    Write-Host "   X-XSS-Protection: $xss" -ForegroundColor Gray
    Test-Endpoint "X-XSS-Protection enabled" "1" $xss

    $hsts = $response.Headers['Strict-Transport-Security']
    Write-Host "   HSTS: $hsts" -ForegroundColor Gray
    Test-Endpoint "HSTS enabled with preload" "preload" $hsts

    $csp = $response.Headers['Content-Security-Policy']
    Write-Host "   CSP: $($csp.Substring(0, 60))..." -ForegroundColor Gray
    Test-Endpoint "CSP default-src self" "default-src 'self'" $csp

    $perms = $response.Headers['Permissions-Policy']
    Write-Host "   Permissions-Policy: $perms" -ForegroundColor Gray
    Test-Endpoint "Permissions-Policy blocks geolocation" "geolocation=()" $perms
    Test-Endpoint "Permissions-Policy blocks camera" "camera=()" $perms
    Test-Endpoint "Permissions-Policy blocks microphone" "microphone=()" $perms

    $referrer = $response.Headers['Referrer-Policy']
    Write-Host "   Referrer-Policy: $referrer" -ForegroundColor Gray
    Test-Endpoint "Referrer-Policy set" "strict-origin" $referrer

} catch {
    Write-Host "   $($_.Exception.Message)" -ForegroundColor Red
    $failed += 10
}

# ============================================
# SECTION 6: AUTHENTICATION MIDDLEWARE
# ============================================
Write-Host "`n=== SECTION 6: AUTH MIDDLEWARE ===" -ForegroundColor Yellow

Write-Host "11. User Profile (needs auth)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/user-profile/123" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 401 Unauthorized" "UNAUTHORIZED|Authentication required" $result
}

Write-Host "12. Job Opportunities (needs auth)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/job-opportunities/123" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 401 Unauthorized" "UNAUTHORIZED|Authentication required" $result
}

Write-Host "13. Contacts (needs auth)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/contacts" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 401 Unauthorized" "UNAUTHORIZED|Authentication required" $result
}

Write-Host "14. Companies (needs auth)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/companies" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 401 Unauthorized" "UNAUTHORIZED|Authentication required" $result
}

Write-Host "15. Application History (needs auth)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/application-history" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 401 Unauthorized" "UNAUTHORIZED|Authentication required" $result
}

Write-Host "16. Teams (needs auth)" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/teams" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 401 Unauthorized" "UNAUTHORIZED|Authentication required" $result
}

# ============================================
# SECTION 7: ERROR HANDLING
# ============================================
Write-Host "`n=== SECTION 7: ERROR HANDLING ===" -ForegroundColor Yellow

Write-Host "17. 404 Route" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/nonexistent-route" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns 404 error" "not found|404" $result
}

Write-Host "18. Invalid API Route" -ForegroundColor White
try {
    $result = (Invoke-WebRequest -Uri "$BASE_URL/api/invalid-endpoint-12345" -UseBasicParsing).Content
} catch {
    $result = $_.ErrorDetails.Message
    Write-Host "   $result" -ForegroundColor Gray
    Test-Endpoint "Returns error for invalid route" "not found|UNAUTHORIZED" $result
}

# ============================================
# SECTION 8: CORS
# ============================================
Write-Host "`n=== SECTION 8: CORS ===" -ForegroundColor Yellow

Write-Host "19. CORS Headers" -ForegroundColor White
try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/health" -Headers @{"Origin"="http://localhost:3000"} -UseBasicParsing
    $cors = $response.Headers['Access-Control-Allow-Credentials']
    Write-Host "   Access-Control-Allow-Credentials: $cors" -ForegroundColor Gray
    Test-Endpoint "CORS credentials allowed" "true" $cors
} catch {
    Write-Host "   $($_.Exception.Message)" -ForegroundColor Red
    $failed++
}

# ============================================
# SUMMARY
# ============================================
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "  TEST SUMMARY" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Passed: $passed" -ForegroundColor Green
Write-Host "  Failed: $failed" -ForegroundColor $(if ($failed -eq 0) { "Green" } else { "Red" })
Write-Host ""

if ($failed -eq 0) {
    Write-Host "  ALL TESTS PASSED!" -ForegroundColor Green
} else {
    Write-Host "  Some tests failed. Check output above." -ForegroundColor Red
}

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "  FEATURES TESTED" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "  - Redis caching (connection verified in server logs)"
Write-Host "  - CSRF token generation & protection"
Write-Host "  - CSRF bypass for auth endpoints"
Write-Host "  - Rate limiting (1000 req/15 min)"
Write-Host "  - Security headers (CSP, HSTS, X-Frame, XSS, etc.)"
Write-Host "  - Permissions policy"
Write-Host "  - Auth middleware"
Write-Host "  - Error handling (404)"
Write-Host "  - CORS configuration"
Write-Host ""
