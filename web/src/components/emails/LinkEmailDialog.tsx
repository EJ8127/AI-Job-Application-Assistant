"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, Search, Briefcase } from "lucide-react";
import gmailApi, { TrackedEmail } from "@/lib/gmail.api";
import { getJobOpportunitiesByUserId } from "@/lib/jobs.api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Job {
  id: string;
  title: string;
  company: string;
  currentStatus: string;
}

interface LinkEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: TrackedEmail | null;
  onLinked: (emailId: string, jobId: string | null) => void;
}

export default function LinkEmailDialog({
  open,
  onOpenChange,
  email,
  onLinked,
}: LinkEmailDialogProps) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    if (open && user?.uid) {
      loadJobs();
    }
  }, [open, user?.uid]);

  const loadJobs = async () => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      const response = await getJobOpportunitiesByUserId(user.uid);
      // API returns array directly, not wrapped in { data: [...] }
      const jobsArray = Array.isArray(response)
        ? response
        : ((response as { data?: Job[] })?.data || []);
      setJobs(jobsArray as Job[]);
    } catch (error) {
      console.error("Failed to load jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLink = async (jobId: string) => {
    if (!email) return;

    try {
      setLinking(true);
      await gmailApi.linkEmailToJob(email.id, jobId);
      onLinked(email.id, jobId);
      onOpenChange(false);
      toast.success("Email linked to job");
    } catch (error) {
      toast.error("Failed to link email");
    } finally {
      setLinking(false);
    }
  };

  const handleUnlink = async () => {
    if (!email) return;

    try {
      setLinking(true);
      await gmailApi.linkEmailToJob(email.id, null);
      onLinked(email.id, null);
      onOpenChange(false);
      toast.success("Email unlinked");
    } catch (error) {
      toast.error("Failed to unlink email");
    } finally {
      setLinking(false);
    }
  };

  const filteredJobs = jobs.filter(
    (job) =>
      job.title.toLowerCase().includes(search.toLowerCase()) ||
      job.company.toLowerCase().includes(search.toLowerCase())
  );

  const suggestedJobs = email?.companyDetected
    ? filteredJobs.filter((job) =>
        job.company.toLowerCase().includes(email.companyDetected!.toLowerCase())
      )
    : [];

  const otherJobs = email?.companyDetected
    ? filteredJobs.filter(
        (job) =>
          !job.company.toLowerCase().includes(email.companyDetected!.toLowerCase())
      )
    : filteredJobs;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Link Email to Job</DialogTitle>
          <DialogDescription asChild>
            <div>
              {email ? (
                <>
                  <span className="font-medium line-clamp-1">{email.subject || "(No Subject)"}</span>
                  <span className="text-xs block">From: {email.senderName || email.sender}</span>
                </>
              ) : (
                "Select a job application to link this email to"
              )}
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search jobs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {email?.jobOpportunityId && (
            <Button
              variant="outline"
              className="w-full justify-start text-destructive hover:text-destructive h-9"
              onClick={handleUnlink}
              disabled={linking}
            >
              Remove current link
            </Button>
          )}

          <div className="max-h-[300px] overflow-y-auto space-y-1">
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse h-12 bg-gray-100 rounded" />
                ))}
              </div>
            ) : (
              <>
                {suggestedJobs.length > 0 && (
                  <>
                    <p className="text-xs font-medium text-muted-foreground py-1">
                      Suggested (matches detected company)
                    </p>
                    {suggestedJobs.map((job) => (
                      <button
                        key={job.id}
                        className="w-full flex items-center gap-2 p-2 rounded-md border hover:bg-accent text-left disabled:opacity-50"
                        onClick={() => handleLink(job.id)}
                        disabled={linking || job.id === email?.jobOpportunityId}
                      >
                        <Building2 className="h-4 w-4 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{job.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{job.company}</p>
                        </div>
                        {job.id === email?.jobOpportunityId && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded shrink-0">
                            Linked
                          </span>
                        )}
                      </button>
                    ))}
                    {otherJobs.length > 0 && (
                      <p className="text-xs font-medium text-muted-foreground py-1 mt-2">
                        Other jobs
                      </p>
                    )}
                  </>
                )}

                {otherJobs.map((job) => (
                  <button
                    key={job.id}
                    className="w-full flex items-center gap-2 p-2 rounded-md border hover:bg-accent text-left disabled:opacity-50"
                    onClick={() => handleLink(job.id)}
                    disabled={linking || job.id === email?.jobOpportunityId}
                  >
                    <Briefcase className="h-4 w-4 text-gray-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{job.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{job.company}</p>
                    </div>
                    {job.id === email?.jobOpportunityId && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded shrink-0">
                        Linked
                      </span>
                    )}
                  </button>
                ))}

                {filteredJobs.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-6">
                    No jobs found
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
