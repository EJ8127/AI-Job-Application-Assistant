'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { SideBar } from "@/components/app-sidebar"
import Dashboard from "@/components/Dashboard"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';

export default function dashboard() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Redirecting...</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <SideBar />
      <main className="flex-1 flex flex-col min-h-screen">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="">
            <SidebarTrigger />
          </div>
        </div>
        <div className="flex-1 p-4">
          <Dashboard />
        </div>
      </main>
    </SidebarProvider>
  )
}