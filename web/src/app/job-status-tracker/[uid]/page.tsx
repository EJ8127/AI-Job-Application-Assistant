'use client'

import { SideBar } from "@/components/app-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import JobApplicationPipeline from "@/components/jobs/jobPipeline";
import MultiPlatformApplicationsDashboard from "@/components/jobs/MultiPlatformApplicationsDashboard";

export default function JobStatusTrackerPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const params = useParams();
  const urlUid = params.uid as string;
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleApplicationAdded = useCallback(() => {
    setRefreshTrigger(prev => prev + 1);
  }, []);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push('/');
      return;
    }

    if (user.uid !== urlUid) {
      router.push(`/job-status-tracker/${user.uid}`);
      return;
    }
  }, [user, loading, urlUid, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }

  if (!user || user.uid !== urlUid) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Redirecting...</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto  px-4 space-y-6">
          <JobApplicationPipeline refreshTrigger={refreshTrigger} />
          {/* Multi-platform email import + dedupe dashboard */}
          <MultiPlatformApplicationsDashboard onApplicationAdded={handleApplicationAdded} />
        </div>
      </main>
    </SidebarProvider>
  )
}
