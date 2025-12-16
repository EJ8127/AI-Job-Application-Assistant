import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Simple k6 load test for UC-142 (Performance and Load Testing).
 *
 * Usage:
 *   - Install k6: https://k6.io/docs/get-started/installation/
 *   - Ensure your backend is deployed and accessible.
 *   - Set BASE_URL (and AUTH_TOKEN if needed) when running:
 *       BASE_URL=https://your-api.example.com k6 run docs/load-test-k6.js
 *
 */

// Load profile: ~50 virtual users for 2 minutes by default.
export const options = {
  vus: __ENV.VUS ? parseInt(__ENV.VUS, 10) : 50,
  duration: __ENV.DURATION || '2m',
  thresholds: {
    http_req_failed: ['rate<0.01'], // <1% errors
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5001';
const API_URL = `${BASE_URL.replace(/\/$/, '')}/api`;

// If you want authenticated tests, set AUTH_TOKEN in the environment.
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';

function authHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (AUTH_TOKEN) {
    headers['Authorization'] = `Bearer ${AUTH_TOKEN}`;
  }

  return headers;
}

export default function () {
  // 1. Health check (unprotected)
  const healthRes = http.get(`${BASE_URL}/health`);
  check(healthRes, {
    'health status is 200': (r) => r.status === 200,
  });

  // 2. Example analytics / dashboard-style endpoint(s)
  //    Adjust these paths to match the routes you care about most in the demo.
  const dashboardRes = http.get(`${API_URL}/success-optimization/dashboard`, {
    headers: authHeaders(),
  });
  check(dashboardRes, {
    'dashboard status is 200 or 401/403 if unauthenticated':
      (r) => [200, 401, 403].includes(r.status),
  });

  const metricsRes = http.get(`${API_URL}/success-optimization/metrics`, {
    headers: authHeaders(),
  });
  check(metricsRes, {
    'metrics status is 200 or 401/403 if unauthenticated':
      (r) => [200, 401, 403].includes(r.status),
  });

  // 3. Optional: add an endpoint that involves heavier work (e.g., salary negotiation AI).
  const salaryBody = JSON.stringify({
    title: 'Software Engineer',
    location: 'Remote',
    currentSalary: 100000,
    targetSalary: 120000,
  });

  const salaryRes = http.post(
    `${API_URL}/salary-negotiation/compare-offers`,
    salaryBody,
    { headers: authHeaders() },
  );

  check(salaryRes, {
    'salary compare status is 200 or 401/403 if unauthenticated':
      (r) => [200, 401, 403].includes(r.status),
  });

  // Small think time so we are not just hammering as fast as possible.
  sleep(1);
}


