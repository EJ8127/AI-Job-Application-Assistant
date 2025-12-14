/**
 * K6 Load Testing Script
 *
 * Tests application performance under load.
 * Simulates 50 concurrent users with realistic usage patterns.
 *
 * Requirements:
 * - k6 installed (brew install k6 or download from k6.io)
 * - Backend server running
 *
 * Usage:
 * k6 run scripts/load-test.js
 *
 * Target Metrics:
 * - 50 concurrent users
 * - Response time < 500ms (p95)
 * - Error rate < 1%
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const apiResponseTime = new Trend('api_response_time');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 25 },   // Ramp up to 25 users
    { duration: '2m', target: 50 },   // Ramp up to 50 users
    { duration: '2m', target: 50 },   // Stay at 50 users
    { duration: '30s', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95% of requests < 500ms
    http_req_failed: ['rate<0.01'],    // Error rate < 1%
    errors: ['rate<0.01'],             // Custom error rate < 1%
  },
};

// Configuration
const BASE_URL = __ENV.API_URL || 'http://localhost:5000';

// Test scenarios
export default function () {
  // Scenario 1: Health check
  testHealthCheck();
  sleep(1);

  // Scenario 2: Browse job opportunities
  testJobOpportunities();
  sleep(2);

  // Scenario 3: User profile access
  testUserProfile();
  sleep(1);

  // Scenario 4: Search functionality
  testSearch();
  sleep(2);
}

/**
 * Test health endpoint
 */
function testHealthCheck() {
  const res = http.get(`${BASE_URL}/health`);

  const success = check(res, {
    'health check status 200': (r) => r.status === 200,
    'health check response time < 200ms': (r) => r.timings.duration < 200,
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}

/**
 * Test job opportunities listing
 */
function testJobOpportunities() {
  const res = http.get(`${BASE_URL}/api/job-opportunities`, {
    headers: {
      'Accept': 'application/json',
    },
  });

  const success = check(res, {
    'job opportunities status 200 or 401': (r) => [200, 401].includes(r.status),
    'job opportunities response time < 500ms': (r) => r.timings.duration < 500,
    'job opportunities valid JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}

/**
 * Test user profile endpoint
 */
function testUserProfile() {
  const res = http.get(`${BASE_URL}/api/users/profile`, {
    headers: {
      'Accept': 'application/json',
    },
  });

  const success = check(res, {
    'profile endpoint responds': (r) => [200, 401, 404].includes(r.status),
    'profile response time < 500ms': (r) => r.timings.duration < 500,
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}

/**
 * Test search functionality
 */
function testSearch() {
  const searchQueries = ['software', 'engineer', 'manager', 'developer', 'analyst'];
  const query = searchQueries[Math.floor(Math.random() * searchQueries.length)];

  const res = http.get(`${BASE_URL}/api/job-opportunities?search=${query}`, {
    headers: {
      'Accept': 'application/json',
    },
  });

  const success = check(res, {
    'search responds': (r) => [200, 401].includes(r.status),
    'search response time < 600ms': (r) => r.timings.duration < 600,
  });

  errorRate.add(!success);
  apiResponseTime.add(res.timings.duration);
}

/**
 * Test setup (runs once at start)
 */
export function setup() {
  console.log('Starting load test...');
  console.log(`Target: ${BASE_URL}`);
  console.log('Simulating 50 concurrent users');
  console.log('Duration: ~6 minutes');
}

/**
 * Test teardown (runs once at end)
 */
export function teardown(data) {
  console.log('Load test completed!');
  console.log('Check results above for performance metrics');
}
