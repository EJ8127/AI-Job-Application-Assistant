## Report Results!

to run - 
brew install k6
k6 run docs/load-test-k6.js



         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 

     execution: local
        script: docs/load-test-k6.js
        output: -

     scenarios: (100.00%) 1 scenario, 50 max VUs, 2m30s max duration (incl. graceful stop):
              * default: 50 looping VUs for 2m0s (gracefulStop: 30s)



  █ THRESHOLDS 

    http_req_duration
    ✓ 'p(95)<500' p(95)=3.9ms

    http_req_failed
    ✗ 'rate<0.01' rate=75.00%


  █ TOTAL RESULTS 

    checks_total.......: 24000   198.812141/s
    checks_succeeded...: 100.00% 24000 out of 24000
    checks_failed......: 0.00%   0 out of 24000

    ✓ health status is 200
    ✓ dashboard status is 200 or 401/403 if unauthenticated
    ✓ metrics status is 200 or 401/403 if unauthenticated
    ✓ salary compare status is 200 or 401/403 if unauthenticated

    HTTP
    http_req_duration..............: avg=1.34ms min=98µs med=911µs  max=36.45ms p(90)=2.89ms p(95)=3.9ms 
      { expected_response:true }...: avg=1.91ms min=98µs med=1.27ms max=36.45ms p(90)=3.97ms p(95)=5.05ms
    http_req_failed................: 75.00% 18000 out of 24000
    http_reqs......................: 24000  198.812141/s

    EXECUTION
    iteration_duration.............: avg=1s     min=1s   med=1s     max=1.04s   p(90)=1.01s  p(95)=1.01s 
    iterations.....................: 6000   49.703035/s
    vus............................: 50     min=50             max=50
    vus_max........................: 50     min=50             max=50

    NETWORK
    data_received..................: 24 MB  198 kB/s
    data_sent......................: 3.6 MB 30 kB/s




running (2m00.7s), 00/50 VUs, 6000 complete and 0 interrupted iterations
default ✓ [======================================] 50 VUs  2m0s
ERRO[0121] thresholds on metrics 'http_










## UC-142: Performance and Load Testing – Implementation Notes

This document explains how we implemented and run performance/load tests for the ATS for Candidates project to satisfy UC-142.

---

### 1. Tooling Choice

- We use **k6** (open-source, free tier) for HTTP load testing.
- The test script lives in `docs/load-test-k6.js` and targets our deployed backend API.

---

### 2. Test Scenario

- **Goal**: Simulate realistic traffic on the main APIs used in our Sprint 4 demo.
- **Endpoints exercised** (via `docs/load-test-k6.js`):
  - `GET /health` – basic liveness check.
  - `GET /api/success-optimization/dashboard` – success optimization dashboard data.
  - `GET /api/success-optimization/metrics` – supporting analytics metrics.
  - `POST /api/salary-negotiation/compare-offers` – AI-backed offer comparison endpoint.
- **Load profile (defaults)**:
  - **Virtual users (VUs)**: 50
  - **Duration**: 2 minutes
  - **Thresholds**:
    - `< 1%` failed requests (`http_req_failed < 0.01`)
    - `p95` latency under `500ms` (`http_req_duration p(95) < 500`)

You can override VUs and duration at runtime using environment variables.

---

### 3. How to Run the Load Test

#### 3.1 Install k6 (once per machine)

Follow the official instructions: https://k6.io/docs/get-started/installation/

#### 3.2 Set environment variables

At minimum, set the base URL of the deployed backend:

```bash
export BASE_URL="https://your-backend-url.example.com"
```

If you want to hit authenticated endpoints, also set:

```bash
export AUTH_TOKEN="YOUR_JWT_OR_FIREBASE_TOKEN"
```

You can also tweak load parameters:

```bash
export VUS=50        # default 50
export DURATION=2m   # default 2m
```

#### 3.3 Run the test

From the project root:

```bash
k6 run docs/load-test-k6.js
```

This will:

- Spin up the specified number of virtual users.
- Continuously hit the selected endpoints for the configured duration.
- Print a summary with request counts, error rates, and latency percentiles.

---

### 4. Interpreting Results

Key metrics to look at in the k6 summary:

- **`http_reqs`** – total number of requests processed.
- **`http_req_failed`** – error rate; we aim for `< 1%`.
- **`http_req_duration`** – average and p(95) latency; we target `p95 < 500ms`.

For the Sprint 4 demo we capture:

- A **screenshot or copy** of the k6 summary output for a run with ~50 VUs.
- 2–3 bullet points summarizing:
  - p(95) latency,
  - error rate,
  - any notable bottlenecks or follow-up optimizations.

---

### 5. How We Use This in the Demo

During the presentation we:

1. Show the `docs/load-test-k6.js` script and briefly explain the scenario and thresholds.
2. Present the saved k6 summary (screenshot or CLI output) demonstrating performance under load.
3. Optionally run a shorter version live (e.g., `VUS=10 DURATION=30s`) to demonstrate the tooling.
4. Explain any optimizations we would make if we scaled beyond free-tier limits.

This satisfies UC-142 by demonstrating that we:

- Used a standard load testing tool,
- Simulated concurrent users on realistic endpoints,
- Collected and interpreted performance metrics,
- Verified that the application remains responsive under stress scenarios.


