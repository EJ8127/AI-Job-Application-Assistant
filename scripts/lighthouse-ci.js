/**
 * Lighthouse CI Configuration
 *
 * Automated performance auditing with Lighthouse.
 * Tests Core Web Vitals and performance metrics.
 *
 * Requirements:
 * - @lhci/cli installed globally: npm install -g @lhci/cli
 * - Frontend running on localhost:3000
 *
 * Usage:
 * node scripts/lighthouse-ci.js
 * OR
 * lhci autorun --config=scripts/lighthouse-ci.js
 *
 * Target Scores:
 * - Performance: 90+
 * - Accessibility: 90+
 * - Best Practices: 90+
 * - SEO: 90+
 */

module.exports = {
  ci: {
    collect: {
      // Number of runs per URL
      numberOfRuns: 3,

      // URLs to test
      url: [
        'http://localhost:3000',
        'http://localhost:3000/jobs',
        'http://localhost:3000/dashboard',
      ],

      // Lighthouse settings
      settings: {
        // Desktop configuration
        preset: 'desktop',

        // Throttling (simulated 4G)
        throttling: {
          rttMs: 40,
          throughputKbps: 10240,
          cpuSlowdownMultiplier: 1,
        },

        // Chrome flags
        chromeFlags: '--no-sandbox --disable-gpu',
      },
    },

    assert: {
      // Performance assertions
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['warn', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'categories:seo': ['warn', { minScore: 0.9 }],

        // Core Web Vitals
        'first-contentful-paint': ['warn', { maxNumericValue: 2000 }],
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['warn', { maxNumericValue: 300 }],

        // Performance metrics
        'speed-index': ['warn', { maxNumericValue: 3000 }],
        'interactive': ['warn', { maxNumericValue: 3500 }],
      },
    },

    upload: {
      // Disable upload to Lighthouse CI server
      target: 'temporary-public-storage',
    },
  },
};
