'use client'

import { SideBar } from "@/components/app-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';
import InterviewPreparationDashboard from "@/components/jobs/InterviewPreparationDashboard";

export default function InterviewAnalyticsPage({ children }: { children?: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }

  if (!user) {
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
    return null;
  }

  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <SidebarTrigger />
          </div>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="container mx-auto max-w-7xl">
            <InterviewPreparationDashboard />
          </div>
        </div>
      </main>
    </SidebarProvider>
  )
}