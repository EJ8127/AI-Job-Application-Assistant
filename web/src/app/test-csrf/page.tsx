"use client";

import { useState } from "react";
import { apiClient, getCSRFHeaders } from "@/lib/api";

/**
 * Comprehensive CSRF Test Page
 *
 * Tests CSRF protection across all major endpoint categories.
 *
 * HOW TO USE:
 * 1. Make sure you're logged in to the app
 * 2. Navigate to /test-csrf
 * 3. Click "Run All Tests" or individual category buttons
 * 4. Verify results:
 *    - "PASS" = endpoint works correctly with CSRF
 *    - "FAIL" = security issue or configuration problem
 *    - "WARN" = works but needs attention
 *    - "SKIP" = requires auth or specific state
 */

interface TestResult {
  name: string;
  category: string;
  status: "pending" | "pass" | "fail" | "warning" | "skip";
  message?: string;
  details?: string;
}

type TestCategory =
  | "core"
  | "profile"
  | "resume"
  | "jobs"
  | "certifications"
  | "teams"
  | "networking"
  | "security";

const CATEGORY_LABELS: Record<TestCategory, string> = {
  core: "Core CSRF Tests",
  profile: "Profile & User Data",
  resume: "Resumes & Cover Letters",
  jobs: "Jobs & Applications",
  certifications: "Certifications & Skills",
  teams: "Teams & Collaboration",
  networking: "Networking & Contacts",
  security: "Security Validation",
};

export default function TestCSRFPage() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [testing, setTesting] = useState(false);
  const [activeCategories, setActiveCategories] = useState<Set<TestCategory>>(new Set());

  const updateResult = (
    name: string,
    category: string,
    status: "pass" | "fail" | "warning" | "skip",
    message?: string,
    details?: string
  ) => {
    setResults((prev) => {
      const existing = prev.find((r) => r.name === name);
      if (existing) {
        return prev.map((r) =>
          r.name === name ? { ...r, status, message, details } : r
        );
      }
      return [...prev, { name, category, status, message, details }];
    });
  };

  const addPending = (name: string, category: string) => {
    setResults((prev) => [...prev, { name, category, status: "pending" }]);
  };

  // Helper to interpret response status
  const interpretResponse = (
    name: string,
    category: string,
    status: number,
    error?: any
  ) => {
    const code = error?.code;
    const message = error?.message;

    // 400/422 = validation error (CSRF passed!)
    // 401 = not logged in
    // 403 with CSRF code = CSRF rejected
    // 403 without CSRF = authorization issue (CSRF passed)
    // 404 = endpoint not found or resource missing (CSRF passed)
    // 500 = server error

    if (status === 400 || status === 422 || code === "VALIDATION_ERROR" || code === "BAD_REQUEST") {
      updateResult(name, category, "pass", "CSRF accepted (validation error)", `Status: ${status}`);
    } else if (status === 403 && (code === "CSRF_ERROR" || message?.toLowerCase().includes("csrf"))) {
      updateResult(name, category, "fail", "CSRF token rejected", JSON.stringify(error, null, 2));
    } else if (status === 403) {
      updateResult(name, category, "pass", "CSRF accepted (authorization error)", `Status: ${status}`);
    } else if (status === 401 || message === "Unauthorized") {
      updateResult(name, category, "skip", "Not logged in", "Log in to test this endpoint");
    } else if (status === 404) {
      updateResult(name, category, "pass", "CSRF accepted (resource not found)", `Status: ${status}`);
    } else if (status === 500) {
      updateResult(name, category, "warning", "Server error", JSON.stringify(error, null, 2));
    } else if (status >= 200 && status < 300) {
      updateResult(name, category, "pass", "Request succeeded", `Status: ${status}`);
    } else {
      updateResult(name, category, "warning", `Unexpected: ${message}`, JSON.stringify(error, null, 2));
    }
  };

  // ==================== CORE CSRF TESTS ====================

  const testCsrfTokenEndpoint = async () => {
    const name = "GET /api/csrf-token";
    const category = "core";
    addPending(name, category);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
      const res = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: "include" });
      const data = await res.json();

      if (res.ok && data.token && data.headerName) {
        updateResult(name, category, "pass", "Token endpoint works", `Header: ${data.headerName}`);
      } else {
        updateResult(name, category, "fail", "Invalid token response", JSON.stringify(data));
      }
    } catch (e: any) {
      updateResult(name, category, "fail", "Request failed", e?.message);
    }
  };

  const testGetCSRFHeaders = async () => {
    const name = "getCSRFHeaders() helper";
    const category = "core";
    addPending(name, category);
    try {
      const headers = await getCSRFHeaders();
      const entries = Object.entries(headers);

      if (entries.length > 0 && entries[0][1]) {
        updateResult(name, category, "pass", `Token: ${entries[0][0]}`, `Value: ${entries[0][1].substring(0, 20)}...`);
      } else {
        updateResult(name, category, "fail", "No token returned", JSON.stringify(headers));
      }
    } catch (e: any) {
      updateResult(name, category, "fail", "Failed to get headers", e?.message);
    }
  };

  const testApiClientGet = async () => {
    const name = "apiClient.fetch GET /users/me";
    const category = "core";
    addPending(name, category);
    try {
      await apiClient.fetch("/users/me");
      updateResult(name, category, "pass", "GET works (no CSRF needed)");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testApiClientPost = async () => {
    const name = "apiClient.fetch POST (auto CSRF)";
    const category = "core";
    addPending(name, category);
    try {
      await apiClient.fetch("/certifications", {
        method: "POST",
        body: JSON.stringify({ name: "" }),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testDirectFetchWithCSRF = async () => {
    const name = "Direct fetch WITH CSRF (FormData)";
    const category = "core";
    addPending(name, category);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
      const csrfHeaders = await getCSRFHeaders();

      const res = await fetch(`${API_BASE_URL}/certifications/upload-badge`, {
        method: "POST",
        credentials: "include",
        headers: csrfHeaders,
        body: new FormData(),
      });

      interpretResponse(name, category, res.status, await res.json().catch(() => ({})));
    } catch (e: any) {
      updateResult(name, category, "fail", "Network error", e?.message);
    }
  };

  const testDirectFetchWithoutCSRF = async () => {
    const name = "Direct fetch WITHOUT CSRF (should reject)";
    const category = "security";
    addPending(name, category);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

      const res = await fetch(`${API_BASE_URL}/certifications/upload-badge`, {
        method: "POST",
        credentials: "include",
        body: new FormData(),
      });

      if (res.status === 403) {
        updateResult(name, category, "pass", "Correctly rejected (403)", "CSRF protection working!");
      } else if (res.status === 400 || res.status === 422) {
        updateResult(name, category, "fail", "SECURITY ISSUE: Accepted without CSRF!", "Request bypassed protection");
      } else if (res.status === 401) {
        updateResult(name, category, "skip", "Not logged in", "Log in to test");
      } else {
        updateResult(name, category, "warning", `Unexpected: ${res.status}`);
      }
    } catch (e: any) {
      updateResult(name, category, "fail", "Network error", e?.message);
    }
  };

  // ==================== PROFILE TESTS ====================

  const testUserProfilePatch = async () => {
    const name = "PATCH /user-profiles/:id";
    const category = "profile";
    addPending(name, category);
    try {
      await apiClient.fetch("/user-profiles/test-invalid-id", {
        method: "PATCH",
        body: JSON.stringify({ bio: "test" }),
      });
      updateResult(name, category, "pass", "PATCH accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testWorkExperiencePost = async () => {
    const name = "POST /work-experiences";
    const category = "profile";
    addPending(name, category);
    try {
      await apiClient.fetch("/work-experiences", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testEducationPost = async () => {
    const name = "POST /educations";
    const category = "profile";
    addPending(name, category);
    try {
      await apiClient.fetch("/educations", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  // ==================== RESUME TESTS ====================

  const testResumePost = async () => {
    const name = "POST /resumes";
    const category = "resume";
    addPending(name, category);
    try {
      await apiClient.fetch("/resumes", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testResumePatch = async () => {
    const name = "PATCH /resumes/:id";
    const category = "resume";
    addPending(name, category);
    try {
      await apiClient.fetch("/resumes/test-invalid-id", {
        method: "PATCH",
        body: JSON.stringify({ title: "test" }),
      });
      updateResult(name, category, "pass", "PATCH accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testCoverLetterPost = async () => {
    const name = "POST /cover-letters";
    const category = "resume";
    addPending(name, category);
    try {
      await apiClient.fetch("/cover-letters", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  // ==================== JOBS TESTS ====================

  const testJobOpportunityPost = async () => {
    const name = "POST /job-opportunities";
    const category = "jobs";
    addPending(name, category);
    try {
      await apiClient.fetch("/job-opportunities", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testJobOpportunityPatch = async () => {
    const name = "PATCH /job-opportunities/:id";
    const category = "jobs";
    addPending(name, category);
    try {
      await apiClient.fetch("/job-opportunities/test-invalid-id", {
        method: "PATCH",
        body: JSON.stringify({ title: "test" }),
      });
      updateResult(name, category, "pass", "PATCH accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testApplicationHistoryPost = async () => {
    const name = "POST /application-history";
    const category = "jobs";
    addPending(name, category);
    try {
      await apiClient.fetch("/application-history", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testInterviewPost = async () => {
    const name = "POST /interviews";
    const category = "jobs";
    addPending(name, category);
    try {
      await apiClient.fetch("/interviews", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  // ==================== CERTIFICATIONS TESTS ====================

  const testCertificationPost = async () => {
    const name = "POST /certifications";
    const category = "certifications";
    addPending(name, category);
    try {
      await apiClient.fetch("/certifications", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testCertificationPatch = async () => {
    const name = "PATCH /certifications/:id";
    const category = "certifications";
    addPending(name, category);
    try {
      await apiClient.fetch("/certifications/test-invalid-id", {
        method: "PATCH",
        body: JSON.stringify({ name: "test" }),
      });
      updateResult(name, category, "pass", "PATCH accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testSkillPost = async () => {
    const name = "POST /skills";
    const category = "certifications";
    addPending(name, category);
    try {
      await apiClient.fetch("/skills", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testSpecialProjectPost = async () => {
    const name = "POST /special-projects";
    const category = "certifications";
    addPending(name, category);
    try {
      await apiClient.fetch("/special-projects", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  // ==================== TEAMS TESTS ====================

  const testTeamPost = async () => {
    const name = "POST /teams";
    const category = "teams";
    addPending(name, category);
    try {
      await apiClient.fetch("/teams", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testTeamPut = async () => {
    const name = "PUT /teams/:id";
    const category = "teams";
    addPending(name, category);
    try {
      await apiClient.fetch("/teams/test-invalid-id", {
        method: "PUT",
        body: JSON.stringify({ name: "test" }),
      });
      updateResult(name, category, "pass", "PUT accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testTeamInvitationPost = async () => {
    const name = "POST /team-invitations";
    const category = "teams";
    addPending(name, category);
    try {
      await apiClient.fetch("/team-invitations", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  // ==================== NETWORKING TESTS ====================

  const testProfessionalContactPost = async () => {
    const name = "POST /professional-contacts";
    const category = "networking";
    addPending(name, category);
    try {
      await apiClient.fetch("/professional-contacts", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testNetworkingEventPost = async () => {
    const name = "POST /networking-events";
    const category = "networking";
    addPending(name, category);
    try {
      await apiClient.fetch("/networking-events", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  const testReferralRequestPost = async () => {
    const name = "POST /referral-requests";
    const category = "networking";
    addPending(name, category);
    try {
      await apiClient.fetch("/referral-requests", {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateResult(name, category, "pass", "POST accepted");
    } catch (e: any) {
      interpretResponse(name, category, e?.status, e);
    }
  };

  // ==================== SECURITY VALIDATION TESTS ====================

  const testDeleteWithoutCSRF = async () => {
    const name = "DELETE without CSRF (should reject)";
    const category = "security";
    addPending(name, category);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

      const res = await fetch(`${API_BASE_URL}/certifications/test-id`, {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      if (res.status === 403) {
        updateResult(name, category, "pass", "Correctly rejected (403)", "DELETE protection working!");
      } else if (res.status === 401) {
        updateResult(name, category, "skip", "Not logged in");
      } else {
        updateResult(name, category, "warning", `Status: ${res.status}`);
      }
    } catch (e: any) {
      updateResult(name, category, "fail", "Network error", e?.message);
    }
  };

  const testPutWithoutCSRF = async () => {
    const name = "PUT without CSRF (should reject)";
    const category = "security";
    addPending(name, category);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

      const res = await fetch(`${API_BASE_URL}/users/me`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "hacker" }),
      });

      if (res.status === 403) {
        updateResult(name, category, "pass", "Correctly rejected (403)", "PUT protection working!");
      } else if (res.status === 401) {
        updateResult(name, category, "skip", "Not logged in");
      } else {
        updateResult(name, category, "warning", `Status: ${res.status}`);
      }
    } catch (e: any) {
      updateResult(name, category, "fail", "Network error", e?.message);
    }
  };

  const testPatchWithoutCSRF = async () => {
    const name = "PATCH without CSRF (should reject)";
    const category = "security";
    addPending(name, category);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

      const res = await fetch(`${API_BASE_URL}/certifications/test-id`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "hacker" }),
      });

      if (res.status === 403) {
        updateResult(name, category, "pass", "Correctly rejected (403)", "PATCH protection working!");
      } else if (res.status === 401) {
        updateResult(name, category, "skip", "Not logged in");
      } else {
        updateResult(name, category, "warning", `Status: ${res.status}`);
      }
    } catch (e: any) {
      updateResult(name, category, "fail", "Network error", e?.message);
    }
  };

  // ==================== TEST RUNNERS ====================

  const runCoreTests = async () => {
    await testCsrfTokenEndpoint();
    await testGetCSRFHeaders();
    await testApiClientGet();
    await testApiClientPost();
    await testDirectFetchWithCSRF();
  };

  const runProfileTests = async () => {
    await testUserProfilePatch();
    await testWorkExperiencePost();
    await testEducationPost();
  };

  const runResumeTests = async () => {
    await testResumePost();
    await testResumePatch();
    await testCoverLetterPost();
  };

  const runJobsTests = async () => {
    await testJobOpportunityPost();
    await testJobOpportunityPatch();
    await testApplicationHistoryPost();
    await testInterviewPost();
  };

  const runCertificationTests = async () => {
    await testCertificationPost();
    await testCertificationPatch();
    await testSkillPost();
    await testSpecialProjectPost();
  };

  const runTeamsTests = async () => {
    await testTeamPost();
    await testTeamPut();
    await testTeamInvitationPost();
  };

  const runNetworkingTests = async () => {
    await testProfessionalContactPost();
    await testNetworkingEventPost();
    await testReferralRequestPost();
  };

  const runSecurityTests = async () => {
    await testDirectFetchWithoutCSRF();
    await testDeleteWithoutCSRF();
    await testPutWithoutCSRF();
    await testPatchWithoutCSRF();
  };

  const categoryRunners: Record<TestCategory, () => Promise<void>> = {
    core: runCoreTests,
    profile: runProfileTests,
    resume: runResumeTests,
    jobs: runJobsTests,
    certifications: runCertificationTests,
    teams: runTeamsTests,
    networking: runNetworkingTests,
    security: runSecurityTests,
  };

  const runCategoryTests = async (category: TestCategory) => {
    setActiveCategories((prev) => new Set([...prev, category]));
    await categoryRunners[category]();
    setActiveCategories((prev) => {
      const next = new Set(prev);
      next.delete(category);
      return next;
    });
  };

  const runAllTests = async () => {
    setTesting(true);
    setResults([]);

    await runCoreTests();
    await runProfileTests();
    await runResumeTests();
    await runJobsTests();
    await runCertificationTests();
    await runTeamsTests();
    await runNetworkingTests();
    await runSecurityTests();

    setTesting(false);
  };

  const passCount = results.filter((r) => r.status === "pass").length;
  const failCount = results.filter((r) => r.status === "fail").length;
  const warnCount = results.filter((r) => r.status === "warning").length;
  const skipCount = results.filter((r) => r.status === "skip").length;

  const categories = Object.keys(CATEGORY_LABELS) as TestCategory[];
  const groupedResults = categories.reduce((acc, cat) => {
    acc[cat] = results.filter((r) => r.category === cat);
    return acc;
  }, {} as Record<TestCategory, TestResult[]>);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Comprehensive CSRF Protection Test</h1>

      <div className="mb-6 p-4 bg-blue-50 rounded-lg text-sm">
        <p className="font-semibold mb-2">Test Coverage:</p>
        <ul className="list-disc ml-4 space-y-1">
          <li><strong>Core:</strong> CSRF token, apiClient, direct fetch</li>
          <li><strong>Profile:</strong> User profiles, work experience, education</li>
          <li><strong>Resume:</strong> Resumes, cover letters</li>
          <li><strong>Jobs:</strong> Job opportunities, applications, interviews</li>
          <li><strong>Certifications:</strong> Certifications, skills, projects</li>
          <li><strong>Teams:</strong> Team management, invitations</li>
          <li><strong>Networking:</strong> Contacts, events, referrals</li>
          <li><strong>Security:</strong> Validates requests WITHOUT CSRF are rejected</li>
        </ul>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={runAllTests}
          disabled={testing}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {testing ? "Running..." : "Run All Tests"}
        </button>
        <button
          onClick={() => setResults([])}
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
        >
          Clear Results
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => runCategoryTests(cat)}
            disabled={activeCategories.has(cat)}
            className={`px-3 py-1 text-sm rounded border ${
              activeCategories.has(cat)
                ? "bg-yellow-100 border-yellow-300"
                : "bg-white border-gray-300 hover:bg-gray-50"
            }`}
          >
            {activeCategories.has(cat) ? "Running..." : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {results.length > 0 && (
        <div className="mb-6 p-3 bg-gray-100 rounded flex flex-wrap gap-4">
          <span><strong>Total: {results.length}</strong></span>
          <span className="text-green-600">{passCount} PASS</span>
          <span className="text-yellow-600">{warnCount} WARN</span>
          <span className="text-gray-500">{skipCount} SKIP</span>
          <span className="text-red-600">{failCount} FAIL</span>
        </div>
      )}

      {categories.map((cat) => {
        const catResults = groupedResults[cat];
        if (catResults.length === 0) return null;

        return (
          <div key={cat} className="mb-6">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
              {CATEGORY_LABELS[cat]}
              <span className="text-sm font-normal text-gray-500">
                ({catResults.filter((r) => r.status === "pass").length}/{catResults.length} pass)
              </span>
            </h2>
            <div className="space-y-2">
              {catResults.map((result, i) => (
                <div
                  key={i}
                  className={`p-3 rounded border ${
                    result.status === "pass"
                      ? "bg-green-50 border-green-200"
                      : result.status === "fail"
                      ? "bg-red-50 border-red-200"
                      : result.status === "warning"
                      ? "bg-yellow-50 border-yellow-200"
                      : result.status === "skip"
                      ? "bg-gray-50 border-gray-200"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-xs px-2 py-0.5 rounded ${
                        result.status === "pass"
                          ? "bg-green-200 text-green-800"
                          : result.status === "fail"
                          ? "bg-red-200 text-red-800"
                          : result.status === "warning"
                          ? "bg-yellow-200 text-yellow-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {result.status.toUpperCase()}
                    </span>
                    <span className="font-medium text-sm">{result.name}</span>
                  </div>
                  {result.message && (
                    <p
                      className={`text-sm mt-1 ml-16 ${
                        result.status === "fail"
                          ? "text-red-600"
                          : result.status === "warning"
                          ? "text-yellow-700"
                          : result.status === "skip"
                          ? "text-gray-500"
                          : "text-green-700"
                      }`}
                    >
                      {result.message}
                    </p>
                  )}
                  {result.details && (
                    <pre className="text-xs mt-1 ml-16 text-gray-500 whitespace-pre-wrap">
                      {result.details}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <div className="mt-8 p-4 bg-gray-50 rounded-lg text-sm">
        <p className="font-semibold mb-2">Direct fetch files (verified safe):</p>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left border-b">
              <th className="py-1">File</th>
              <th className="py-1">Function</th>
              <th className="py-1">Method</th>
              <th className="py-1">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>company.api.ts</td><td>exportCompanyNews</td><td>GET</td><td className="text-green-600">No CSRF needed</td></tr>
            <tr><td>company.api.ts</td><td>exportJobMatchAnalysis</td><td>GET</td><td className="text-green-600">No CSRF needed</td></tr>
            <tr><td>company.api.ts</td><td>exportCompanyProfile</td><td>GET</td><td className="text-green-600">No CSRF needed</td></tr>
            <tr><td>certification.api.ts</td><td>uploadBadgeImage</td><td>POST</td><td className="text-green-600">Uses getCSRFHeaders</td></tr>
            <tr><td>JobLocationMap.tsx</td><td>nominatim search</td><td>GET</td><td className="text-green-600">External API</td></tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 p-4 bg-yellow-50 rounded-lg text-sm">
        <p className="font-semibold mb-2">Expected Results:</p>
        <ul className="list-disc ml-4 space-y-1">
          <li><strong className="text-green-600">PASS:</strong> CSRF token accepted or correctly validated</li>
          <li><strong className="text-yellow-600">WARN:</strong> Unexpected response (investigate)</li>
          <li><strong className="text-gray-500">SKIP:</strong> Requires login or specific state</li>
          <li><strong className="text-red-600">FAIL:</strong> Security issue - CSRF not working!</li>
        </ul>
        <p className="mt-2"><strong>Security tests should PASS</strong> by showing 403 rejection for requests without CSRF tokens.</p>
      </div>
    </div>
  );
}
