/**
 * Lazy Loaded Components
 *
 * Centralized dynamic imports for code splitting.
 * Reduces initial bundle size and improves page load performance.
 *
 * Usage:
 * import { LazyContactManagement } from '@/components/lazy';
 * <Suspense fallback={<Loading />}><LazyContactManagement /></Suspense>
 */

import dynamic from 'next/dynamic';

/**
 * Loading component fallback
 */
const LoadingFallback = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
  </div>
);

/**
 * Contact Management Components
 */
export const LazyContactManagement = dynamic(
  () => import('@/components/contacts/ContactManagement'),
  {
    loading: LoadingFallback,
    ssr: false, // Disable SSR for client-only components
  }
);

/**
 * Job Components
 */
export const LazyJobOpportunitiesManager = dynamic(
  () => import('@/components/jobs/jobManagement'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

export const LazyInterviewPreparationDashboard = dynamic(
  () => import('@/components/jobs/InterviewPreparationDashboard'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

export const LazyInterviewResponsePractice = dynamic(
  () => import('@/components/jobs/InterviewResponsePractice'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

export const LazyJobDeadlinesCalendar = dynamic(
  () => import('@/components/jobs/JobDeadlinesCalender'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

/**
 * Networking Components
 */
export const LazyNetworkingEventsList = dynamic(
  () => import('@/components/networking/NetworkingEventsList'),
  {
    loading: LoadingFallback,
  }
);

/**
 * Project Portfolio Components
 */
export const LazyProjectPortfolio = dynamic(
  () => import('@/components/ProjectPortfolio'),
  {
    loading: LoadingFallback,
  }
);

/**
 * Team Components
 */
export const LazyTeamDashboard = dynamic(
  () => import('@/components/teams/TeamDashboard'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

export const LazyTeamTasks = dynamic(
  () => import('@/components/teams/TeamTasks'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

export const LazyTeamAnalytics = dynamic(
  () => import('@/components/teams/TeamAnalytics'),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

/**
 * LinkedIn Components
 */
export const LazyLinkedInIntegration = dynamic(
  () => import('@/components/linkedin/LinkedInIntegration'),
  {
    loading: LoadingFallback,
  }
);
