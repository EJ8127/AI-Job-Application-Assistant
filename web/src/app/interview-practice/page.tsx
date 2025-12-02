'use client'

import { SideBar } from "@/components/app-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';
import InterviewResponsePractice from "@/components/jobs/InterviewResponsePractice";

export default function InterviewPracticePage() {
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
      <main className="flex-1 flex flex-col min-h-screen">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <SidebarTrigger />
          </div>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="container mx-auto max-w-7xl">
            <InterviewResponsePractice />
          </div>
        </div>
      </main>
    </SidebarProvider>
  )
}

