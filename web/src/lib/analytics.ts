/**
 * Analytics Service
 *
 * PostHog analytics integration with GDPR-compliant tracking
 * Part of UC-146: Analytics Implementation and Tracking
 */

import posthog from 'posthog-js';

// PostHog configuration
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY || '';
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com';

// Check if analytics is enabled (requires API key and user consent)
let isInitialized = false;

/**
 * Initialize PostHog analytics
 * Should be called once on app startup
 */
export const initializeAnalytics = () => {
  if (typeof window === 'undefined') return; // Server-side check
  if (!POSTHOG_KEY) {
    console.warn('PostHog API key not configured');
    return;
  }
  if (isInitialized) return;

  try {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      loaded: (posthog) => {
        // Check if user has given consent
        const consent = getAnalyticsConsent();
        if (!consent) {
          posthog.opt_out_capturing();
        }
      },
      capture_pageview: false, // We'll manually capture pageviews
      capture_pageleave: true,
      autocapture: false, // Manual tracking for better control
    });
    isInitialized = true;
  } catch (error) {
    console.error('Failed to initialize analytics:', error);
  }
};

/**
 * Get analytics consent status from localStorage
 */
export const getAnalyticsConsent = (): boolean => {
  if (typeof window === 'undefined') return false;
  const consent = localStorage.getItem('analytics_consent');
  return consent === 'true';
};

/**
 * Set analytics consent
 */
export const setAnalyticsConsent = (consent: boolean) => {
  if (typeof window === 'undefined') return;

  localStorage.setItem('analytics_consent', consent.toString());

  if (consent) {
    posthog.opt_in_capturing();
  } else {
    posthog.opt_out_capturing();
  }
};

/**
 * Identify user for analytics
 */
export const identifyUser = (userId: string, properties?: Record<string, any>) => {
  if (!isInitialized || !getAnalyticsConsent()) return;

  try {
    posthog.identify(userId, properties);
  } catch (error) {
    console.error('Failed to identify user:', error);
  }
};

/**
 * Reset user identity (on logout)
 */
export const resetUser = () => {
  if (!isInitialized) return;

  try {
    posthog.reset();
  } catch (error) {
    console.error('Failed to reset user:', error);
  }
};

/**
 * Track custom event
 */
export const trackEvent = (eventName: string, properties?: Record<string, any>) => {
  if (!isInitialized || !getAnalyticsConsent()) return;

  try {
    posthog.capture(eventName, properties);
  } catch (error) {
    console.error('Failed to track event:', error);
  }
};

/**
 * Track page view
 */
export const trackPageView = (pageName?: string) => {
  if (!isInitialized || !getAnalyticsConsent()) return;

  try {
    posthog.capture('$pageview', {
      $current_url: window.location.href,
      page_name: pageName,
    });
  } catch (error) {
    console.error('Failed to track page view:', error);
  }
};

/**
 * Set user properties
 */
export const setUserProperties = (properties: Record<string, any>) => {
  if (!isInitialized || !getAnalyticsConsent()) return;

  try {
    posthog.people.set(properties);
  } catch (error) {
    console.error('Failed to set user properties:', error);
  }
};

/**
 * Common event tracking functions
 */
export const analytics = {
  // Job tracking
  jobViewed: (jobId: string, jobTitle: string, company: string) => {
    trackEvent('job_viewed', { job_id: jobId, job_title: jobTitle, company });
  },

  jobApplied: (jobId: string, jobTitle: string, company: string) => {
    trackEvent('job_applied', { job_id: jobId, job_title: jobTitle, company });
  },

  jobSaved: (jobId: string, jobTitle: string, company: string) => {
    trackEvent('job_saved', { job_id: jobId, job_title: jobTitle, company });
  },

  // Resume tracking
  resumeCreated: (resumeId: string, templateType: string) => {
    trackEvent('resume_created', { resume_id: resumeId, template_type: templateType });
  },

  resumeDownloaded: (resumeId: string, format: string) => {
    trackEvent('resume_downloaded', { resume_id: resumeId, format });
  },

  resumeEdited: (resumeId: string) => {
    trackEvent('resume_edited', { resume_id: resumeId });
  },

  // Cover letter tracking
  coverLetterCreated: (letterId: string) => {
    trackEvent('cover_letter_created', { letter_id: letterId });
  },

  coverLetterDownloaded: (letterId: string, format: string) => {
    trackEvent('cover_letter_downloaded', { letter_id: letterId, format });
  },

  // Contact tracking
  contactAdded: (contactType: string) => {
    trackEvent('contact_added', { contact_type: contactType });
  },

  contactInteraction: (contactId: string, interactionType: string) => {
    trackEvent('contact_interaction', { contact_id: contactId, interaction_type: interactionType });
  },

  // Interview prep tracking
  interviewQuestionViewed: (category: string) => {
    trackEvent('interview_question_viewed', { category });
  },

  interviewPrepCompleted: (category: string, questionsAnswered: number) => {
    trackEvent('interview_prep_completed', { category, questions_answered: questionsAnswered });
  },

  // Networking tracking
  networkingEventAdded: (eventType: string) => {
    trackEvent('networking_event_added', { event_type: eventType });
  },

  networkingEventAttended: (eventId: string) => {
    trackEvent('networking_event_attended', { event_id: eventId });
  },

  // User onboarding
  onboardingStarted: () => {
    trackEvent('onboarding_started');
  },

  onboardingCompleted: () => {
    trackEvent('onboarding_completed');
  },

  onboardingStepCompleted: (step: string) => {
    trackEvent('onboarding_step_completed', { step });
  },

  // Feature usage
  featureUsed: (featureName: string, metadata?: Record<string, any>) => {
    trackEvent('feature_used', { feature_name: featureName, ...metadata });
  },

  // Error tracking
  errorOccurred: (errorType: string, errorMessage: string, context?: string) => {
    trackEvent('error_occurred', { error_type: errorType, error_message: errorMessage, context });
  },
};

export default analytics;
