'use client'

import { SideBar } from "@/components/app-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import InterviewAnalyticsDashboard from "@/components/jobs/interviewAnalytics";
import SalaryNegotiationDashboard from "@/components/salaryNegotiation/SalaryNegotiation";

export default function profile({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const params = useParams();
  const urlUid = params.uid as string;
  const [shouldRedirect, setShouldRedirect] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }


  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto  px-4 space-y-6">
          <SalaryNegotiationDashboard />
        </div>
      </main>
    </SidebarProvider>
  )
}