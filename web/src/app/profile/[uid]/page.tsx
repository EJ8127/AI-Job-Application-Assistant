'use client'

import { SideBar } from "@/components/app-sidebar"
import ProfileHeader from "@/components/profileHeader"
import { Sidebar, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from '@/contexts/AuthContext';
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import ProfileContent from "@/components/ProfileContent"

export default function profile() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const params = useParams();
  const urlUid = params.uid as string;

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push('/');
      return;
    }

    if (user.uid !== urlUid) {
      router.push(`/profile/${user.uid}`);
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
        <div className="container mx-auto max-w-4xl px-4 space-y-6">
          <ProfileHeader />
          <ProfileContent userId={urlUid} />
        </div>
      </main>
    </SidebarProvider>
  )
}