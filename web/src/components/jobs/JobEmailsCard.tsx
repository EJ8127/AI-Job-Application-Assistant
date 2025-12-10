"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Link2, Unlink, Sparkles, ExternalLink, ChevronRight } from "lucide-react";
import gmailApi, { TrackedEmail, StatusSuggestion } from "@/lib/gmail.api";
import { toast } from "sonner";
import Link from "next/link";

interface JobEmailsCardProps {
  jobId: string;
  jobTitle: string;
  company: string;
  currentStatus: string;
  onStatusUpdate?: (newStatus: string) => void;
  availableJobs?: { id: string; title: string; company: string }[];
}

const EMAIL_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  interview_invitation: { label: "Interview Invite", color: "bg-green-100 text-green-800" },
  interview_confirmation: { label: "Confirmed", color: "bg-green-100 text-green-800" },
  interview_reschedule: { label: "Reschedule", color: "bg-yellow-100 text-yellow-800" },
  rejection: { label: "Rejection", color: "bg-red-100 text-red-800" },
  offer: { label: "Offer", color: "bg-purple-100 text-purple-800" },
  application_received: { label: "Applied", color: "bg-blue-100 text-blue-800" },
  follow_up: { label: "Follow Up", color: "bg-gray-100 text-gray-800" },
  recruiter_outreach: { label: "Recruiter", color: "bg-indigo-100 text-indigo-800" },
  assessment: { label: "Assessment", color: "bg-orange-100 text-orange-800" },
  background_check: { label: "Background", color: "bg-teal-100 text-teal-800" },
  unknown: { label: "Unknown", color: "bg-gray-100 text-gray-600" },
};

export default function JobEmailsCard({
  jobId,
  jobTitle,
  company,
  currentStatus,
  onStatusUpdate,
  availableJobs = [],
}: JobEmailsCardProps) {
  const [emails, setEmails] = useState<TrackedEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [suggestions, setSuggestions] = useState<Map<string, StatusSuggestion>>(new Map());
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<TrackedEmail | null>(null);

  useEffect(() => {
    loadEmails();
  }, [jobId]);

  const loadEmails = async () => {
    try {
      setLoading(true);
      const status = await gmailApi.getStatus();
      setConnected(status.connected);

      if (status.connected) {
        const data = await gmailApi.getEmailsForJob(jobId);
        setEmails(data.emails);

        for (const email of data.emails) {
          if (email.suggestedStatus && email.suggestedStatus !== currentStatus) {
            try {
              const { suggestion } = await gmailApi.getStatusSuggestion(email.id);
              if (suggestion) {
                setSuggestions(prev => new Map(prev).set(email.id, suggestion));
              }
            } catch (e) {}
          }
        }
      }
    } catch (error) {
      console.error("Failed to load emails:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlink = async (emailId: string) => {
    try {
      await gmailApi.linkEmailToJob(emailId, null);
      setEmails(emails.filter(e => e.id !== emailId));
      toast.success("Email unlinked");
    } catch (error) {
      toast.error("Failed to unlink email");
    }
  };

  const handleApplySuggestion = (suggestion: StatusSuggestion) => {
    if (onStatusUpdate) {
      onStatusUpdate(suggestion.suggestedStatus);
      toast.success(`Status updated to ${suggestion.suggestedStatus}`);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Related Emails
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!connected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Related Emails
          </CardTitle>
          <CardDescription>
            Track emails related to this application
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-sm text-muted-foreground mb-3">
              Connect Gmail to track application emails
            </p>
            <Button asChild size="sm">
              <Link href="/dashboard/emails">
                Connect Gmail
                <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Related Emails
            </CardTitle>
            <CardDescription>
              {emails.length} email{emails.length !== 1 ? "s" : ""} linked to this job
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/emails">
              View All
              <ExternalLink className="h-3 w-3 ml-1" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {emails.length === 0 ? (
          <div className="text-center py-4 text-sm text-muted-foreground">
            <p>No emails linked to this job yet.</p>
            <p className="mt-1">
              Emails mentioning "{company}" will be auto-linked.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {emails.slice(0, 5).map((email) => {
              const suggestion = suggestions.get(email.id);
              return (
                <div key={email.id} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium truncate">
                          {email.senderName || email.sender}
                        </span>
                        {email.emailType && EMAIL_TYPE_LABELS[email.emailType] && (
                          <Badge className={`${EMAIL_TYPE_LABELS[email.emailType].color} text-xs`} variant="secondary">
                            {EMAIL_TYPE_LABELS[email.emailType].label}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-medium line-clamp-1">{email.subject}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {email.snippet}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(email.receivedAt)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => handleUnlink(email.id)}
                        title="Unlink from job"
                      >
                        <Unlink className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {suggestion && (
                    <div className="flex items-center justify-between bg-blue-50 rounded p-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Sparkles className="h-3 w-3 text-blue-600" />
                        <span className="text-blue-800">
                          Suggested: Update status to <strong>{suggestion.suggestedStatus}</strong>
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-xs"
                        onClick={() => handleApplySuggestion(suggestion)}
                      >
                        Apply
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}

            {emails.length > 5 && (
              <Button variant="ghost" size="sm" className="w-full" asChild>
                <Link href={`/dashboard/emails?jobId=${jobId}`}>
                  View {emails.length - 5} more emails
                </Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
