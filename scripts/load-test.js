/**
 * K6 Load Testing Script (Authenticated + CSRF)
 *
 * - Cookie-based JWT authentication
 * - CSRF-protected endpoints
 * - Per-VU session isolation
 *
 * Run:
 *   k6 run scripts/load-test.js
 */

import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";
import { CookieJar } from "k6/http";

/* =======================
   Custom Metrics
======================= */
const errorRate = new Rate("errors");
const apiResponseTime = new Trend("api_response_time");

/* =======================
   Configuration
======================= */
export const options = {
  stages: [
    { duration: "30s", target: 10 },
    { duration: "1m", target: 25 },
    { duration: "2m", target: 50 },
    { duration: "2m", target: 50 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<500"],
    http_req_failed: ["rate<0.01"],
    errors: ["rate<0.01"],
  },
};

const BASE_URL = __ENV.API_URL || "http://localhost:5000";

/* =======================
   Per-VU State
======================= */
const jar = new CookieJar();
let csrfToken = null;
let initialized = false;

/* =======================
   Auth + CSRF Bootstrap
======================= */
function initSession() {
  if (initialized) return;

  // 1️⃣ Fetch CSRF token (sets CSRF cookie)
  const csrfRes = http.get(`${BASE_URL}/api/csrf-token`, { jar });

  csrfToken = csrfRes.json("token");

  check(csrfRes, {
    "csrf token fetched": (r) => r.status === 200 && csrfToken,
  });

  // 2️⃣ Login (cookie-based JWT auth)
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: "jobbuddy.team@gmail.com",
      password: "CS490project",
    }),
    {
      jar,
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  check(loginRes, {
    "login succeeded": (r) => r.status === 200,
  });

  initialized = true;
}

/* =======================
   Test Scenarios
======================= */
export default function () {
  initSession();

  testHealthCheck();
  sleep(1);

  testJobOpportunities();
  sleep(2);

  testUserProfile();
  sleep(1);
}

/* =======================
   Endpoint Tests
======================= */
function testHealthCheck() {
  const res = http.get(`${BASE_URL}/health`);

  const success = check(res, {
    "health status 200": (r) => r.status === 200,
    "health < 200ms": (r) => r.timings.duration < 200,
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}

function testJobOpportunities() {
  const res = http.get(
    `${BASE_URL}/api/job-opportunities/user/EPmyzn6vmzP3qUlhA9BqAm1PEdG3`,
    {
      jar,
      headers: {
        Accept: "application/json",
        "x-csrf-token": csrfToken,
      },
    }
  );

  const success = check(res, {
    "jobs status 200": (r) => r.status === 200,
    "jobs < 500ms": (r) => r.timings.duration < 500,
    "jobs valid JSON": (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch {
        return false;
      }
    },
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}

function testUserProfile() {
  const res = http.get(`${BASE_URL}/api/users/me`, {
    jar,
    headers: {
      Accept: "application/json",
      "x-csrf-token": csrfToken,
    },
  });

  const success = check(res, {
    "profile status 200": (r) => r.status === 200,
    "profile < 500ms": (r) => r.timings.duration < 500,
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}


/* =======================
   Teardown
======================= */
export function teardown() {
  console.log("Load test completed.");
}
