"use client";

import React, { useState, useEffect } from "react";
import { githubApi } from "@/lib/github.api";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Github, Check, X, RefreshCw } from "lucide-react";

interface GitHubConnectProps {
  userId?: string;
  onConnectionChange?: (isConnected: boolean) => void;
}

export default function GitHubConnect({ userId, onConnectionChange }: GitHubConnectProps) {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [connectedAt, setConnectedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    if (user) {
      checkConnectionStatus();
    }
  }, [user]);

  useEffect(() => {
    // Check for connection success/error in URL params
    const params = new URLSearchParams(window.location.search);
    const githubConnected = params.get("github_connected");
    const error = params.get("error");

    if (githubConnected === "true") {
      setMessage({ type: 'success', text: 'GitHub account connected successfully!' });
      // Remove query param
      window.history.replaceState({}, "", window.location.pathname);
      if (user) {
        checkConnectionStatus();
      }
    } else if (error) {
      setMessage({ type: 'error', text: `Failed to connect GitHub: ${error}` });
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [user]);

  const checkConnectionStatus = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const profile: any = await apiClient.fetch(`/user-profiles/${user.uid}`);
      const connected = !!profile.githubUsername;
      setIsConnected(connected);
      setUsername(profile.githubUsername || null);
      setConnectedAt(profile.githubConnectedAt || null);

      // Notify parent component of connection status
      if (onConnectionChange) {
        onConnectionChange(connected);
      }
    } catch (error) {
      console.error("Failed to check GitHub connection status:", error);
      // Notify parent that user is not connected
      if (onConnectionChange) {
        onConnectionChange(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    try {
      console.log("[GitHub Connect] Starting connection...");
      await githubApi.connect();
    } catch (error) {
      console.error("[GitHub Connect] Failed to initiate connection:", error);
      setMessage({ type: 'error', text: 'Failed to connect to GitHub. Please try again.' });
    }
  };

  const handleDisconnect = async () => {
    try {
      await githubApi.disconnect();
      setIsConnected(false);
      setUsername(null);
      setConnectedAt(null);
      setMessage({ type: 'success', text: 'GitHub account disconnected.' });

      // Notify parent component of disconnection
      if (onConnectionChange) {
        onConnectionChange(false);
      }
    } catch (error) {
      console.error("Failed to disconnect GitHub:", error);
      setMessage({ type: 'error', text: 'Failed to disconnect GitHub account.' });
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      const result = await githubApi.syncRepositories();
      setMessage({ type: 'success', text: `Successfully synced ${result.count} repositories.` });
    } catch (error) {
      console.error("Failed to sync repositories:", error);
      setMessage({ type: 'error', text: 'Failed to sync repositories from GitHub.' });
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Github className="h-5 w-5" />
            GitHub Integration
          </CardTitle>
          <CardDescription>Loading connection status...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Github className="h-5 w-5" />
          GitHub Integration
        </CardTitle>
        <CardDescription>
          {isConnected
            ? "Showcase your GitHub projects on your profile"
            : "Connect your GitHub account to display your repositories"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300' : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300'}`}>
            {message.text}
          </div>
        )}
        {isConnected ? (
          <>
            <div className="flex items-center justify-between p-4 border rounded-lg bg-green-50 dark:bg-green-950">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-100 dark:bg-green-900">
                  <Check className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="font-medium">Connected as @{username}</p>
                  {connectedAt && (
                    <p className="text-sm text-muted-foreground">
                      Connected on {new Date(connectedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSync} disabled={syncing} variant="outline" className="flex-1">
                <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Syncing..." : "Sync Repositories"}
              </Button>
              <Button onClick={handleDisconnect} variant="destructive">
                <X className="h-4 w-4 mr-2" />
                Disconnect
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Sync your public repositories to feature them on your profile. You can select which
              repositories to showcase after syncing.
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <Github className="h-10 w-10 text-muted-foreground" />
                <div>
                  <p className="font-medium">Not Connected</p>
                  <p className="text-sm text-muted-foreground">
                    Connect your GitHub account to get started
                  </p>
                </div>
              </div>
            </div>

            <Button onClick={handleConnect} className="w-full">
              <Github className="h-4 w-4 mr-2" />
              Connect GitHub Account
            </Button>

            <div className="space-y-2 text-sm text-muted-foreground">
              <p className="font-medium">What we'll access:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Your public profile information</li>
                <li>Your public repositories</li>
                <li>Repository languages and statistics</li>
              </ul>
              <p className="text-xs mt-2">
                We only request read access to public data. Your private repositories remain
                private.
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
