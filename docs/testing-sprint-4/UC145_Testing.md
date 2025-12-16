Manual Security Testing – UC‑145

1. Protected Endpoint / Auth & Session Check
- Endpoint: `GET /api/userProfiles/me`
- Scenario: Hit `https://job-buddy-backend.onrender.com/api/userProfiles/me` **in an incognito window with no login**.
- Result:
  ```json
  {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
  ```
- Summary: Auth‑protected user profile data **cannot be accessed without a valid session**. This matches expectations for locked‑down profile endpoints.

2. SQL Injection Checks
- Endpoint: `GET /api/job-opportunities/user/:userId`
- Payload URL:
  `https://job-buddy-backend.onrender.com/api/job-opportunities/user/nS7BRvqsHxdWLPBb2r134hnwqar2' OR 1=1 --`
- Result:
  ```json
  {
    "code": "FORBIDDEN",
    "message": "Not authorized to access these job opportunities"
  }
  ```
- Summary: The injected `' OR 1=1 --` is **treated as an invalid/unauthorized request** rather than expanding the query. We do **not** see other users’ data or a 500, which is what we want for a basic SQLi smoke test.

3. XSS Checks
- Payloads tried in a job description field:
  - `<script>alert(1)</script>`
  - `<img src=x onerror=alert(1)>`
- Observed behavior:
  - The exact strings are stored and rendered **as plain text**.
  - No alert dialog is triggered in the browser when viewing the job description.
- Summary: Job descriptions **escape or safely render HTML tags**, so simple stored XSS attempts are not executed and appear only as text. This is the desired behavior.

4. Overall Risk Summary / Next Steps
- Auth‑protected profile and job data requires a valid session; unauthenticated calls correctly return `401/UNAUTHORIZED` or `403/FORBIDDEN`.
- Basic SQLi and XSS probes behave safely and do not expose other users’ data or execute arbitrary script.
- Remaining follow‑ups (if there is extra time):
  - Run `npm audit` in `server/` and `web/` and document any critical runtime issues.
  - Add one or two more negative tests (e.g., long strings / malformed JSON) against key write endpoints to confirm robust validation.