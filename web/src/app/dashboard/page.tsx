'use client'

import { SideBar } from "@/components/app-sidebar"
import Dashboard from "@/components/Dashboard"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';

export default function dashboard() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }

  if (!user) {
    window.location.href = '/';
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