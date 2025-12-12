"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Mail,
  RefreshCw,
  Settings,
  Link2,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  Sparkles,
  Archive,
  Eye,
  Unlink,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import gmailApi, {
  TrackedEmail,
  GmailIntegration,
  StatusSuggestion,
  GmailApiError,
} from "@/lib/gmail.api";
import LinkEmailDialog from "@/components/emails/LinkEmailDialog";
import { toast } from "sonner";
import { SideBar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";

const EMAIL_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  interview_invitation: {
    label: "Interview Invite",
    color: "bg-green-100 text-green-800",
  },
  interview_confirmation: {
    label: "Interview Confirmed",
    color: "bg-green-100 text-green-800",
  },
  interview_reschedule: {
    label: "Reschedule",
    color: "bg-yellow-100 text-yellow-800",
  },
  rejection: { label: "Rejection", color: "bg-red-100 text-red-800" },
  offer: { label: "Offer", color: "bg-purple-100 text-purple-800" },
  application_received: {
    label: "Applied",
    color: "bg-blue-100 text-blue-800",
  },
  follow_up: { label: "Follow Up", color: "bg-gray-100 text-gray-800" },
  recruiter_outreach: {
    label: "Recruiter",
    color: "bg-indigo-100 text-indigo-800",
  },
  assessment: { label: "Assessment", color: "bg-orange-100 text-orange-800" },
  background_check: {
    label: "Background Check",
    color: "bg-teal-100 text-teal-800",
  },
  unknown: { label: "Unknown", color: "bg-gray-100 text-gray-600" },
};

export function EmailsPageContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const [connected, setConnected] = useState(false);
  const [integration, setIntegration] = useState<GmailIntegration | null>(null);
  const [emails, setEmails] = useState<TrackedEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [showSettings, setShowSettings] = useState(false);
  const [showScanConfirm, setShowScanConfirm] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<TrackedEmail | null>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Map<string, StatusSuggestion>>(
    new Map()
  );
  const [expandedEmail, setExpandedEmail] = useState<string | null>(null);

  useEffect(() => {
    const success = searchParams.get("success");
    const error = searchParams.get("error");

    if (success === "gmail_connected") {
      toast.success("Gmail connected successfully!");
      window.history.replaceState({}, "", "/dashboard/emails");
    } else if (error) {
      toast.error(`Connection failed: ${error.replace(/_/g, " ")}`);
      window.history.replaceState({}, "", "/dashboard/emails");
    }
  }, [searchParams]);

  // Load data when user is authenticated
  useEffect(() => {
    if (user && !authLoading) {
      loadData();
    }
  }, [user, authLoading]);

  const loadData = async () => {
    try {
      setLoading(true);
      const status = await gmailApi.getStatus();
      setConnected(status.connected);
      setIntegration(status.integration);

      if (status.connected) {
        const emailsData = await gmailApi.getEmails({
          type: filter !== "all" ? filter : undefined,
        });
        setEmails(emailsData.emails);

        // Load suggestions for emails that have a linked job and suggested status
        const newSuggestions = new Map<string, StatusSuggestion>();
        for (const email of emailsData.emails) {
          if (email.jobOpportunityId && email.suggestedStatus) {
            try {
              const { suggestion } = await gmailApi.getStatusSuggestion(
                email.id
              );
              if (suggestion) {
                newSuggestions.set(email.id, suggestion);
              }
            } catch (e) {
              // Ignore individual suggestion errors
            }
          }
        }
        setSuggestions(newSuggestions);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = () => {
    gmailApi.connect();
  };

  const handleDisconnect = async () => {
    try {
      await gmailApi.disconnect();
      setConnected(false);
      setIntegration(null);
      setEmails([]);
      toast.success("Gmail disconnected");
    } catch (error) {
      toast.error("Failed to disconnect Gmail");
    }
  };

  const handleScanClick = () => {
    setShowScanConfirm(true);
  };

  const handleScanConfirm = async () => {
    setShowScanConfirm(false);
    try {
      setScanning(true);
      const result = await gmailApi.scanEmails();
      toast.success(`Found ${result.newEmailsFound} new emails`);
      await loadData();
    } catch (error) {
      if (error instanceof GmailApiError) {
        if (error.isRateLimit()) {
          toast.error(
            "Rate limit exceeded. Please wait a few minutes before scanning again."
          );
        } else if (error.isReconnectNeeded()) {
          toast.error("Gmail session expired. Please reconnect your account.");
          setConnected(false);
        } else {
          toast.error(error.message || "Failed to scan emails");
        }
      } else {
        toast.error("Failed to scan emails");
      }
    } finally {
      setScanning(false);
    }
  };

  const handleLinkEmail = (email: TrackedEmail) => {
    setSelectedEmail(email);
    setLinkDialogOpen(true);
  };

  const handleUnlinkEmail = async (emailId: string) => {
    try {
      await gmailApi.linkEmailToJob(emailId, null);
      setEmails(
        emails.map((e) =>
          e.id === emailId
            ? {
                ...e,
                jobOpportunityId: null,
                jobOpportunity: undefined,
                linkedManually: false,
              }
            : e
        )
      );
      toast.success("Email unlinked from job");
    } catch (error) {
      toast.error("Failed to unlink email");
    }
  };

  const handleEmailLinked = (emailId: string, jobId: string | null) => {
    setEmails(
      emails.map((e) =>
        e.id === emailId
          ? { ...e, jobOpportunityId: jobId, linkedManually: !!jobId }
          : e
      )
    );
    loadData(); // Reload to get updated job info
  };

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      const result = await gmailApi.analyzeEmails();
      toast.success(`Analyzed ${result.processedCount} emails`);
      await loadData();
    } catch (error) {
      if (error instanceof GmailApiError) {
        if (error.isRateLimit()) {
          toast.error(
            "Rate limit exceeded. Please wait a few minutes before analyzing again."
          );
        } else if (error.isReconnectNeeded()) {
          toast.error("Gmail session expired. Please reconnect your account.");
          setConnected(false);
        } else {
          toast.error(error.message || "Failed to analyze emails");
        }
      } else {
        toast.error("Failed to analyze emails");
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleMarkRead = async (emailId: string) => {
    try {
      await gmailApi.markAsRead(emailId);
      setEmails(
        emails.map((e) => (e.id === emailId ? { ...e, isRead: true } : e))
      );
    } catch (error) {
      toast.error("Failed to mark as read");
    }
  };

  const handleArchive = async (emailId: string) => {
    try {
      await gmailApi.archiveEmail(emailId);
      setEmails(emails.filter((e) => e.id !== emailId));
      toast.success("Email archived");
    } catch (error) {
      toast.error("Failed to archive email");
    }
  };

  const handleUpdateSettings = async (settings: {
    scanningEnabled?: boolean;
    scanFrequency?: string;
  }) => {
    try {
      await gmailApi.updateSettings(settings);
      setIntegration((prev) => (prev ? { ...prev, ...settings } : null));
      toast.success("Settings updated");
    } catch (error) {
      toast.error("Failed to update settings");
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }

  if (!user) {
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
    return null;
  }

  // Render loading state
  if (loading) {
    return (
      <SidebarProvider>
        <SideBar />
        <main className="flex-1 flex flex-col min-h-screen">
          <div className="flex items-center justify-between p-4 border-b">
            <SidebarTrigger />
          </div>
          <div className="flex-1 p-4">
            <div className="container mx-auto py-8">
              <div className="flex items-center justify-center h-64">
                <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            </div>
          </div>
        </main>
      </SidebarProvider>
    );
  }

  // Render connect Gmail state
  if (!connected) {
    return (
      <SidebarProvider>
        <SideBar />
        <main className="flex-1 flex flex-col min-h-screen">
          <div className="flex items-center justify-between p-4 border-b">
            <SidebarTrigger />
          </div>
          <div className="flex-1 p-4">
            <div className="container mx-auto py-8">
              <Card className="max-w-lg mx-auto">
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4 p-4 bg-red-100 rounded-full w-fit">
                    <Mail className="h-12 w-12 text-red-600" />
                  </div>
                  <CardTitle>Connect Gmail</CardTitle>
                  <CardDescription>
                    Track your job application emails automatically. We only
                    request read-only access to identify job-related emails.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>Scan inbox for recruiter and interview emails</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>Auto-suggest status updates based on emails</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>Link emails to your job applications</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>
                        Control scanning frequency and opt-out anytime
                      </span>
                    </div>
                  </div>
                  <Button onClick={handleConnect} className="w-full" size="lg">
                    <Mail className="mr-2 h-5 w-5" />
                    Connect Gmail Account
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    Your email content is never shared. You can disconnect at
                    any time.
                  </p>
                  <div className="text-xs text-center">
                    <a
                      href="/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      View our Privacy Policy
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </SidebarProvider>
    );
  }

  // Main connected state
  return (
    <SidebarProvider>
      <SideBar />
      <main className="flex-1 flex flex-col min-h-screen">
        <div className="flex items-center justify-between p-4 border-b">
          <SidebarTrigger />
        </div>
        <div className="flex-1 p-4">
          <div className="container mx-auto py-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Email Tracking</h1>
                <p className="text-muted-foreground">
                  Connected as {integration?.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSettings(!showSettings)}
                >
                  <Settings className="h-4 w-4 mr-1" />
                  Settings
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAnalyze}
                  disabled={analyzing}
                >
                  <Sparkles
                    className={`h-4 w-4 mr-1 ${
                      analyzing ? "animate-pulse" : ""
                    }`}
                  />
                  {analyzing ? "Analyzing..." : "Analyze"}
                </Button>
                <Button size="sm" onClick={handleScanClick} disabled={scanning}>
                  <RefreshCw
                    className={`h-4 w-4 mr-1 ${scanning ? "animate-spin" : ""}`}
                  />
                  {scanning ? "Scanning..." : "Scan Inbox"}
                </Button>
              </div>
            </div>

            {showSettings && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Email Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Email Scanning</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically scan for job-related emails
                      </p>
                    </div>
                    <Checkbox
                      checked={integration?.scanningEnabled ?? true}
                      onCheckedChange={(checked: boolean) =>
                        handleUpdateSettings({ scanningEnabled: checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Scan Frequency</Label>
                      <p className="text-sm text-muted-foreground">
                        How often to check for new emails
                      </p>
                    </div>
                    <Select
                      value={integration?.scanFrequency ?? "daily"}
                      onValueChange={(value) =>
                        handleUpdateSettings({ scanFrequency: value })
                      }
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="manual">Manual Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="pt-4 border-t">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDisconnect}
                    >
                      Disconnect Gmail
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex items-center gap-4">
              <Select
                value={filter}
                onValueChange={(value) => {
                  setFilter(value);
                  loadData();
                }}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Emails</SelectItem>
                  <SelectItem value="interview_invitation">
                    Interview Invites
                  </SelectItem>
                  <SelectItem value="offer">Offers</SelectItem>
                  <SelectItem value="rejection">Rejections</SelectItem>
                  <SelectItem value="recruiter_outreach">
                    Recruiter Outreach
                  </SelectItem>
                  <SelectItem value="application_received">
                    Application Received
                  </SelectItem>
                  <SelectItem value="unknown">Unclassified</SelectItem>
                </SelectContent>
              </Select>
              {integration?.lastScanAt && (
                <span className="text-sm text-muted-foreground">
                  Last scan: {new Date(integration.lastScanAt).toLocaleString()}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {emails.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      No job-related emails found. Click "Scan Inbox" to check
                      for new emails.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                emails.map((email) => {
                  const suggestion = suggestions.get(email.id);
                  const isExpanded = expandedEmail === email.id;
                  return (
                    <Card
                      key={email.id}
                      className={`${
                        !email.isRead ? "border-l-4 border-l-blue-500" : ""
                      }`}
                    >
                      <CardContent className="py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="font-medium truncate">
                                {email.senderName || email.sender}
                              </span>
                              {email.emailType &&
                                EMAIL_TYPE_LABELS[email.emailType] && (
                                  <Badge
                                    className={
                                      EMAIL_TYPE_LABELS[email.emailType].color
                                    }
                                    variant="secondary"
                                  >
                                    {EMAIL_TYPE_LABELS[email.emailType].label}
                                  </Badge>
                                )}
                              {email.jobOpportunity ? (
                                <div className="flex items-center gap-1">
                                  <Badge variant="outline" className="gap-1">
                                    <Building2 className="h-3 w-3" />
                                    {email.jobOpportunity.company}
                                  </Badge>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                    onClick={() => handleUnlinkEmail(email.id)}
                                    title="Unlink from job"
                                  >
                                    <Unlink className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 text-xs"
                                  onClick={() => handleLinkEmail(email)}
                                >
                                  <Link2 className="h-3 w-3 mr-1" />
                                  Link to Job
                                </Button>
                              )}
                            </div>
                            <p className="font-medium text-sm mb-1">
                              {email.subject}
                            </p>

                            {/* Email body - expandable */}
                            <div
                              className={`text-sm text-muted-foreground ${
                                isExpanded ? "" : "line-clamp-2"
                              } cursor-pointer`}
                              onClick={() =>
                                setExpandedEmail(isExpanded ? null : email.id)
                              }
                            >
                              {email.bodyPreview || email.snippet}
                            </div>
                            {(email.bodyPreview || email.snippet) &&
                              (email.bodyPreview?.length || 0) > 200 && (
                                <button
                                  className="text-xs text-blue-600 mt-1 hover:underline"
                                  onClick={() =>
                                    setExpandedEmail(
                                      isExpanded ? null : email.id
                                    )
                                  }
                                >
                                  {isExpanded ? "Show less" : "Show more"}
                                </button>
                              )}

                            {email.suggestedAction && (
                              <div className="mt-2 flex items-center gap-1 text-xs text-blue-600">
                                <Sparkles className="h-3 w-3" />
                                {email.suggestedAction}
                              </div>
                            )}

                            {/* Status suggestion banner */}
                            {suggestion && (
                              <div className="mt-3 flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg p-2">
                                <div className="flex items-center gap-2 text-sm">
                                  <AlertCircle className="h-4 w-4 text-amber-600" />
                                  <span className="text-amber-800">
                                    Suggested: Update job status from{" "}
                                    <strong>{suggestion.currentStatus}</strong>{" "}
                                    to{" "}
                                    <strong>
                                      {suggestion.suggestedStatus}
                                    </strong>
                                  </span>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs border-amber-300 hover:bg-amber-100"
                                  onClick={() => {
                                    // Navigate to job with suggestion
                                    window.location.href = `/jobs/${email.jobOpportunityId}?suggestStatus=${suggestion.suggestedStatus}`;
                                  }}
                                >
                                  Review
                                </Button>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {formatDate(email.receivedAt)}
                            </span>
                            <div className="flex items-center gap-1">
                              {!email.isRead && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => handleMarkRead(email.id)}
                                  title="Mark as read"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleArchive(email.id)}
                                title="Archive"
                              >
                                <Archive className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>

            {/* Scan Confirmation Dialog */}
            <AlertDialog
              open={showScanConfirm}
              onOpenChange={setShowScanConfirm}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Scan your inbox?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will scan your Gmail inbox for job-related emails from
                    the last 30 days. We only look for emails containing
                    keywords like "interview", "application", "offer", etc. Your
                    email content is processed securely and never shared.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleScanConfirm}>
                    Yes, scan my inbox
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Link Email Dialog */}
            <LinkEmailDialog
              open={linkDialogOpen}
              onOpenChange={setLinkDialogOpen}
              email={selectedEmail}
              onLinked={handleEmailLinked}
            />
          </div>
        </div>
      </main>
    </SidebarProvider>
  );
}

// Add this new default export with Suspense wrapper
export default function EmailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div>Loading...</div>
        </div>
      }
    >
      <EmailsPageContent />
    </Suspense>
  );
}
