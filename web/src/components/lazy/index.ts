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
export const LazyJobOpportunities = dynamic(
  () => import('@/components/jobs/JobOpportunities'),
  {
    loading: LoadingFallback,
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
 * Career Path Components
 */
export const LazyCareerPathSimulation = dynamic(
  () => import('@/components/careerPath/CareerPathSimulation'),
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

/**
 * Analytics Components (heavy charting libraries)
 */
export const LazyAnalyticsDashboard = dynamic(
  () => import('@/components/analytics/AnalyticsDashboard').catch(() => ({
    default: () => <div>Analytics not available</div>
  })),
  {
    loading: LoadingFallback,
  }
);

/**
 * Rich Text Editor (heavy dependency)
 */
export const LazyRichTextEditor = dynamic(
  () => import('@/components/ui/RichTextEditor').catch(() => ({
    default: () => <div>Editor loading...</div>
  })),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

/**
 * PDF Viewer (heavy dependency)
 */
export const LazyPDFViewer = dynamic(
  () => import('@/components/pdf/PDFViewer').catch(() => ({
    default: () => <div>PDF viewer not available</div>
  })),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

/**
 * Map Components (Leaflet is heavy)
 */
export const LazyMapView = dynamic(
  () => import('@/components/map/MapView').catch(() => ({
    default: () => <div>Map not available</div>
  })),
  {
    loading: LoadingFallback,
    ssr: false,
  }
);

/**
 * Charts Components (Recharts is heavy)
 */
export const LazyCharts = {
  LineChart: dynamic(() => import('recharts').then(mod => mod.LineChart), {
    loading: LoadingFallback,
    ssr: false,
  }),
  BarChart: dynamic(() => import('recharts').then(mod => mod.BarChart), {
    loading: LoadingFallback,
    ssr: false,
  }),
  PieChart: dynamic(() => import('recharts').then(mod => mod.PieChart), {
    loading: LoadingFallback,
    ssr: false,
  }),
};
