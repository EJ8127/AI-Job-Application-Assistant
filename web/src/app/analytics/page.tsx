'use client';

/**
 * Analytics Page
 *
 * Analytics dashboard and privacy settings
 * Part of UC-146: Analytics Implementation and Tracking
 */

import AnalyticsDashboard from '@/components/analytics/AnalyticsDashboard';
import { SideBar } from '@/components/app-sidebar';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

export default function AnalyticsPage() {
  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto py-6 px-4">
          <AnalyticsDashboard />
        </div>
      </main>
    </SidebarProvider>
  );
}
