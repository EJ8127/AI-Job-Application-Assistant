"use client";

import { SideBar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import GitHubConnect from "@/components/GitHubConnect";
import RepositorySelector from "@/components/RepositorySelector";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";

export default function GitHubPage() {
  const { user, loading: authLoading } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      checkConnection();
    }
  }, [authLoading, user]);

  const checkConnection = async () => {
    if (!user) return;

    try {
      const profile: any = await apiClient.fetch(`/user-profiles/${user.uid}`);
      setIsConnected(!!profile.githubUsername);
    } catch (error) {
      console.error("Failed to check GitHub connection:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto max-w-5xl px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">GitHub Integration</h1>
            <p className="text-muted-foreground mt-2">
              Connect your GitHub account and showcase your best projects on your profile
            </p>
          </div>

          <div className="space-y-6">
            <GitHubConnect />

            {!loading && isConnected && <RepositorySelector />}
          </div>
        </div>
      </main>
    </SidebarProvider>
  );
}
