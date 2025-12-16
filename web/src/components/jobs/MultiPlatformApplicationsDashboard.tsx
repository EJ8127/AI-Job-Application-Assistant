"use client";

import { useState, useEffect } from "react";
import { gmailApi } from "@/lib/gmail.api";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  Copy,
  RefreshCw,
  Mail,
  Layers,
  AlertCircle,
  Plus,
  Building,
  MapPin,
  Briefcase,
  Download,
  TrendingUp,
  Clock,
  ChevronDown,
  ChevronUp,
  Eye,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api";

interface ImportSuggestion {
  emailId: string;
  subject: string;
  sender: string;
  receivedAt: string;
  platform: string | null;
  extractedData: {
    title: string | null;
    company: string | null;
    location: string | null;
    platformJobId: string | null;
  };
  confidence: number;
}

interface PlatformStats {
  totalApplications: number;
  byPlatform: Record<string, number>;
  duplicatesFound: number;
  unlinkedEmails: number;
}

interface DuplicateMatch {
  masterJobId: string;
  duplicateJobId: string;
  confidenceScore: number;
  matchedFields: {
    title: boolean;
    company: boolean;
    location: boolean;
    platformJobId: boolean;
  };
  reason: string;
}

interface ApplicationGap {
  startDate: string;
  endDate: string;
  daysMissing: number;
  suggestion: string;
}

interface GapsData {
  gaps: ApplicationGap[];
  platformsWithoutRecentActivity: string[];
  averageApplicationsPerWeek: number;
  totalApplications: number;
}

interface PlatformBreakdown {
  platform: string;
  total: number;
  byStatus: Record<string, number>;
  recentApplications: Array<{
    id: string;
    title: string;
    company: string;
    status: string | null;
    applicationDate: string | null;
  }>;
}

const PLATFORMS = [
  { value: "linkedin", label: "LinkedIn", color: "bg-blue-100 text-blue-800" },
  { value: "indeed", label: "Indeed", color: "bg-indigo-100 text-indigo-800" },
  {
    value: "glassdoor",
    label: "Glassdoor",
    color: "bg-green-100 text-green-800",
  },
  {
    value: "ziprecruiter",
    label: "ZipRecruiter",
    color: "bg-orange-100 text-orange-800",
  },
  {
    value: "greenhouse",
    label: "Greenhouse (ATS)",
    color: "bg-emerald-100 text-emerald-800",
  },
  {
    value: "lever",
    label: "Lever (ATS)",
    color: "bg-cyan-100 text-cyan-800",
  },
  {
    value: "workday",
    label: "Workday (ATS)",
    color: "bg-amber-100 text-amber-800",
  },
  {
    value: "company_site",
    label: "Company Website",
    color: "bg-gray-100 text-gray-800",
  },
  { value: "other", label: "Other", color: "bg-slate-100 text-slate-800" },
];

const JOB_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Freelance",
  "Remote",
];

const INDUSTRIES = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "Retail",
  "Manufacturing",
  "Media",
  "Consulting",
  "Government",
  "Non-profit",
  "Other",
];

const PLATFORM_COLORS: Record<string, string> = Object.fromEntries(
  PLATFORMS.map((p) => [p.value, p.color])
);

const PLATFORM_NAMES: Record<string, string> = Object.fromEntries(
  PLATFORMS.map((p) => [p.value, p.label])
);

interface MultiPlatformApplicationsDashboardProps {
  onApplicationAdded?: () => void;
}

export default function MultiPlatformApplicationsDashboard({ onApplicationAdded }: MultiPlatformApplicationsDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [platformsOpen, setPlatformsOpen] = useState(true);
  const [emailsOpen, setEmailsOpen] = useState(true);
  const [suggestions, setSuggestions] = useState<ImportSuggestion[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [importing, setImporting] = useState<string | null>(null);
  const [rescanningAll, setRescanningAll] = useState(false);
  const [gapsData, setGapsData] = useState<GapsData | null>(null);
  const [platformBreakdowns, setPlatformBreakdowns] = useState<PlatformBreakdown[]>([]);
  const [exporting, setExporting] = useState(false);

  // Add Application dialog state (from email)
  const [addDialog, setAddDialog] = useState<{
    open: boolean;
    suggestion: ImportSuggestion | null;
  }>({ open: false, suggestion: null });

  // View Email dialog state
  const [viewEmailDialog, setViewEmailDialog] = useState<{
    open: boolean;
    suggestion: ImportSuggestion | null;
  }>({ open: false, suggestion: null });

  // AI analyzing state
  const [aiAnalyzing, setAiAnalyzing] = useState<string | null>(null);


  const [formData, setFormData] = useState({
    title: "",
    company: "",
    location: "",
    platform: "",
    industry: "Technology",
    jobType: "Full-time",
    postingUrl: "",
    description: "",
    personalNotes: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadSuggestions(),
        loadStats(),
        scanForDuplicates(),
        loadGaps(),
        loadPlatformBreakdowns(),
      ]);
    } catch (error) {
      console.error("Failed to load data:", error);
      toast.error("Failed to load platform applications");
    } finally {
      setLoading(false);
    }
  };

  const loadSuggestions = async () => {
    try {
      const data = await apiClient.fetch<{
        success: boolean;
        suggestions: ImportSuggestion[];
      }>("/platform-applications/suggestions?limit=50");
      if (data.success) {
        setSuggestions(data.suggestions);
      }
    } catch (error) {
      console.error("Failed to load suggestions:", error);
    }
  };

  const loadStats = async () => {
    try {
      const data = await apiClient.fetch<{
        success: boolean;
        stats: PlatformStats;
      }>("/platform-applications/stats");
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Failed to load stats:", error);
    }
  };

  const scanForDuplicates = async () => {
    try {
      const data = await apiClient.fetch<{
        success: boolean;
        matches: DuplicateMatch[];
      }>("/platform-applications/scan-duplicates", {
        method: "POST",
      });
      if (data.success) {
        setDuplicates(data.matches || []);
      }
    } catch (error) {
      console.error("Failed to scan duplicates:", error);
    }
  };

  const loadGaps = async () => {
    try {
      const data = await apiClient.fetch<{
        success: boolean;
        gaps: ApplicationGap[];
        platformsWithoutRecentActivity: string[];
        averageApplicationsPerWeek: number;
        totalApplications: number;
      }>("/platform-applications/gaps");
      if (data.success) {
        setGapsData({
          gaps: data.gaps,
          platformsWithoutRecentActivity: data.platformsWithoutRecentActivity,
          averageApplicationsPerWeek: data.averageApplicationsPerWeek,
          totalApplications: data.totalApplications,
        });
      }
    } catch (error) {
      console.error("Failed to load gaps:", error);
    }
  };

  const loadPlatformBreakdowns = async () => {
    try {
      const data = await apiClient.fetch<{
        success: boolean;
        platforms: PlatformBreakdown[];
      }>("/platform-applications/by-platform");
      if (data.success) {
        setPlatformBreakdowns(data.platforms || []);
      }
    } catch (error) {
      console.error("Failed to load platform breakdowns:", error);
    }
  };

  // Scan all emails (reset detection and scan again)
  const handleRescanAll = async () => {
    setRescanningAll(true);
    try {
      // First reset all platform detection
      const resetResult = await gmailApi.resetPlatformDetection();
      toast.info(`Reset ${resetResult.emailsReset} emails for re-scanning...`);

      // Then detect platforms again
      const data = await apiClient.fetch<{
        success: boolean;
        processed: number;
        applicationEmails: number;
        platforms: Record<string, number>;
      }>("/platform-applications/detect", {
        method: "POST",
      });

      if (data.success) {
        toast.success(
          `Re-scanned ${data.processed} emails, found ${data.applicationEmails} applications`
        );
        await loadData();
      }
    } catch (error) {
      toast.error("Failed to re-scan emails");
    } finally {
      setRescanningAll(false);
    }
  };

  const handleOpenAddDialog = (suggestion: ImportSuggestion) => {
    setFormData({
      title: suggestion.extractedData.title || "",
      company: suggestion.extractedData.company || "",
      location: suggestion.extractedData.location || "",
      platform: suggestion.platform || "other",
      industry: "Technology",
      jobType: "Full-time",
      postingUrl: "",
      description: "",
      personalNotes: "",
    });
    setFormErrors({});
    setAddDialog({ open: true, suggestion });
  };

  // AI analyze email handler
  const handleAIAnalyze = async (emailId: string) => {
    setAiAnalyzing(emailId);
    try {
      const result = await gmailApi.extractJobDataWithAI(emailId);

      if (result.success && result.extractedData) {
        toast.success("AI successfully extracted job details");

        // Update the suggestion in state with AI-extracted data
        setSuggestions(prev => prev.map(s => {
          if (s.emailId === emailId) {
            return {
              ...s,
              platform: result.extractedData!.platform || s.platform,
              extractedData: {
                ...s.extractedData,
                title: result.extractedData!.title || s.extractedData.title,
                company: result.extractedData!.company || s.extractedData.company,
                location: result.extractedData!.location || s.extractedData.location,
              },
            };
          }
          return s;
        }));

        // Also update viewEmailDialog if it's showing this email
        if (viewEmailDialog.suggestion?.emailId === emailId) {
          setViewEmailDialog(prev => ({
            ...prev,
            suggestion: prev.suggestion ? {
              ...prev.suggestion,
              platform: result.extractedData!.platform || prev.suggestion.platform,
              extractedData: {
                ...prev.suggestion.extractedData,
                title: result.extractedData!.title || prev.suggestion.extractedData.title,
                company: result.extractedData!.company || prev.suggestion.extractedData.company,
                location: result.extractedData!.location || prev.suggestion.extractedData.location,
              },
            } : null,
          }));
        }
      } else {
        toast.error(result.error || "AI couldn't detect job details. Please enter manually.");
      }
    } catch (error) {
      toast.error("AI couldn't detect job details. Please enter manually.");
    } finally {
      setAiAnalyzing(null);
    }
  };


  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/platform-applications/export?format=csv`,
        { credentials: "include" }
      );
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `applications-export-${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success("Applications exported successfully");
      } else {
        throw new Error("Export failed");
      }
    } catch (error) {
      toast.error("Failed to export applications");
    } finally {
      setExporting(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Job title is required";
    }
    if (!formData.company.trim()) {
      errors.company = "Company name is required";
    }
    if (!formData.platform) {
      errors.platform = "Platform is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddApplication = async () => {
    if (!addDialog.suggestion) return;
    if (!validateForm()) return;

    setImporting(addDialog.suggestion.emailId);
    try {
      const data = await apiClient.fetch<{
        success: boolean;
        jobId: string;
        isDuplicate: boolean;
      }>(`/platform-applications/manual-import/${addDialog.suggestion.emailId}`, {
        method: "POST",
        body: JSON.stringify({
          title: formData.title.trim(),
          company: formData.company.trim(),
          location: formData.location.trim() || undefined,
          platform: formData.platform,
          industry: formData.industry,
          jobType: formData.jobType,
        }),
      });
      if (data.success) {
        toast.success(
          data.isDuplicate
            ? "Application added to Applied (duplicate detected)"
            : "Application added to Applied successfully"
        );
        setAddDialog({ open: false, suggestion: null });
        await loadData();
        onApplicationAdded?.();
      }
    } catch (error) {
      toast.error("Failed to add application");
    } finally {
      setImporting(null);
    }
  };

  const handleMarkDuplicate = async (match: DuplicateMatch) => {
    try {
      const data = await apiClient.fetch<{ success: boolean }>(
        "/platform-applications/duplicates/mark",
        {
          method: "POST",
          body: JSON.stringify({
            duplicateJobId: match.duplicateJobId,
            masterJobId: match.masterJobId,
            matchedFields: match.matchedFields,
            confidenceScore: match.confidenceScore,
          }),
        }
      );
      if (data.success) {
        toast.success("Marked as duplicate");
        await loadData();
      }
    } catch (error) {
      toast.error("Failed to mark as duplicate");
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
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <CollapsibleTrigger asChild>
          <button className="flex items-start gap-3 text-left hover:opacity-80 transition-opacity">
            <div className="mt-1">
              {isOpen ? (
                <ChevronUp className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Layers className="h-8 w-8" />
                Multi-Platform Applications
              </h1>
              <p className="text-muted-foreground mt-1">
                Import applications from LinkedIn, Indeed, Glassdoor, and more
              </p>
            </div>
          </button>
        </CollapsibleTrigger>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleRescanAll}
            disabled={rescanningAll}
          >
            {rescanningAll ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Mail className="h-4 w-4 mr-2" />
                Scan Emails
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={handleExportCSV}
            disabled={exporting}
          >
            {exporting ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </>
            )}
          </Button>
        </div>
      </div>

      <CollapsibleContent className="space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1">
                <Briefcase className="h-4 w-4" />
                Total Applications
              </CardDescription>
              <CardTitle className="text-3xl">
                {stats?.totalApplications || 0}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1">
                <Layers className="h-4 w-4" />
                Platforms Used
              </CardDescription>
              <CardTitle className="text-3xl">
                {stats ? Object.keys(stats.byPlatform).length : 0}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4" />
                Apps per Week
              </CardDescription>
              <CardTitle className="text-3xl">
                {gapsData?.averageApplicationsPerWeek || 0}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">weekly average</p>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                Pending Import
              </CardDescription>
              <CardTitle className="text-3xl text-orange-600">
                {suggestions.length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

      {/* Application Gaps Alert */}
      {gapsData && (gapsData.gaps.length > 0 || gapsData.platformsWithoutRecentActivity.length > 0) && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-orange-800">
              <Clock className="h-5 w-5" />
              Application History Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {gapsData.gaps.length > 0 && (
              <div>
                <p className="text-sm font-medium text-orange-800 mb-2">
                  Gaps Detected ({gapsData.gaps.length})
                </p>
                <div className="space-y-2">
                  {gapsData.gaps.slice(0, 3).map((gap, index) => (
                    <div key={index} className="text-sm text-orange-700 flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <span>
                        {gap.daysMissing} days without applications ({formatDate(gap.startDate)} - {formatDate(gap.endDate)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {gapsData.platformsWithoutRecentActivity.length > 0 && (
              <div>
                <p className="text-sm font-medium text-orange-800 mb-2">
                  Platforms without recent activity (30 days)
                </p>
                <div className="flex flex-wrap gap-2">
                  {gapsData.platformsWithoutRecentActivity.map((platform) => (
                    <Badge key={platform} variant="outline" className="border-orange-300 text-orange-700">
                      {PLATFORM_NAMES[platform] || platform}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Platform Breakdown with Status */}
      {platformBreakdowns.length > 0 && (
        <Collapsible open={platformsOpen} onOpenChange={setPlatformsOpen}>
          <Card>
            <CardHeader className="pb-3">
              <CollapsibleTrigger asChild>
                <button className="flex items-center justify-between w-full text-left hover:opacity-80 transition-opacity">
                  <div>
                    <CardTitle>Applications by Platform</CardTitle>
                    <CardDescription>Platform-specific status breakdown</CardDescription>
                  </div>
                  {platformsOpen ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </button>
              </CollapsibleTrigger>
            </CardHeader>
            <CollapsibleContent>
              <CardContent>
                <div className="space-y-4">
                  {platformBreakdowns.map((pb) => (
                    <div key={pb.platform} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Badge
                            className={
                              PLATFORM_COLORS[pb.platform] || "bg-gray-100 text-gray-800"
                            }
                          >
                            {PLATFORM_NAMES[pb.platform] || pb.platform}
                          </Badge>
                          <span className="font-semibold">{pb.total} applications</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {Object.entries(pb.byStatus).map(([status, count]) => (
                          <Badge key={status} variant="outline" className="text-xs">
                            {status}: {count}
                          </Badge>
                        ))}
                      </div>
                      {pb.recentApplications.length > 0 && (
                        <div className="text-sm text-muted-foreground">
                          <p className="font-medium mb-1">Recent:</p>
                          <ul className="space-y-1">
                            {pb.recentApplications.slice(0, 3).map((app) => (
                              <li key={app.id} className="flex items-center gap-2">
                                <span>{app.title}</span>
                                <span className="text-xs">at {app.company}</span>
                                {app.applicationDate && (
                                  <span className="text-xs text-gray-400">
                                    ({formatDate(app.applicationDate)})
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      {/* Email Import Section */}
      <Collapsible open={emailsOpen} onOpenChange={setEmailsOpen}>
        <Card>
          <CardHeader className="pb-3">
            <CollapsibleTrigger asChild>
              <button className="flex items-center justify-between w-full text-left hover:opacity-80 transition-opacity">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Email Import
                  </CardTitle>
                  <CardDescription>
                    {suggestions.length} pending suggestions, {duplicates.length} duplicates detected
                  </CardDescription>
                </div>
                {emailsOpen ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </button>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              <Tabs defaultValue="suggestions" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="suggestions">
                    Email Suggestions ({suggestions.length})
                  </TabsTrigger>
                  <TabsTrigger value="duplicates">
                    Duplicates ({duplicates.length})
                  </TabsTrigger>
                </TabsList>

        {/* Email Suggestions Tab */}
        <TabsContent value="suggestions" className="space-y-4">
          {suggestions.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-muted-foreground">
                  No new application emails found. Click &quot;Scan Emails&quot;
                  to check for new application confirmation emails.
                </p>
              </CardContent>
            </Card>
          ) : (
            suggestions.map((suggestion) => (
              <Card key={suggestion.emailId}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-muted-foreground">
                          {suggestion.sender}
                        </span>
                        {suggestion.platform && (
                          <Badge
                            className={
                              PLATFORM_COLORS[suggestion.platform] ||
                              "bg-gray-100 text-gray-800"
                            }
                          >
                            {PLATFORM_NAMES[suggestion.platform] ||
                              suggestion.platform}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {formatDate(suggestion.receivedAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mb-1">
                        <Briefcase className="h-4 w-4 text-gray-400" />
                        <h3 className="font-semibold text-lg">
                          {suggestion.extractedData.title || "Position Not Detected"}
                        </h3>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                        <span className="flex items-center gap-1">
                          <Building className="h-3 w-3" />
                          {suggestion.extractedData.company || "Company Not Detected"}
                        </span>
                        {suggestion.extractedData.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {suggestion.extractedData.location}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {suggestion.subject}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 ml-4">
                      <Button
                        size="sm"
                        onClick={() => handleOpenAddDialog(suggestion)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Application
                      </Button>
                      {(!suggestion.extractedData?.title || !suggestion.extractedData?.company) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleAIAnalyze(suggestion.emailId)}
                          disabled={aiAnalyzing === suggestion.emailId}
                        >
                          {aiAnalyzing === suggestion.emailId ? (
                            <>
                              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4 mr-2" />
                              AI Analyze
                            </>
                          )}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setViewEmailDialog({ open: true, suggestion })}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Email
                      </Button>
                      {suggestion.confidence > 0 && (
                        <div className="text-xs text-center text-muted-foreground">
                          {Math.round(suggestion.confidence * 100)}% confidence
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Duplicates Tab */}
        <TabsContent value="duplicates" className="space-y-4">
          {duplicates.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-muted-foreground">
                  No duplicates found. Your applications are unique!
                </p>
              </CardContent>
            </Card>
          ) : (
            duplicates.map((match, index) => (
              <Card key={index}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-3">
                        <AlertCircle className="h-5 w-5 text-orange-600" />
                        <span className="font-semibold">Potential Duplicate</span>
                        <Badge variant="secondary">
                          {Math.round(match.confidenceScore * 100)}% match
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mb-2">
                        {match.reason}
                      </p>

                      <div className="flex gap-4 text-sm">
                        <div>
                          <span className="font-medium">Matched fields:</span>
                          <div className="flex gap-2 mt-1">
                            {Object.entries(match.matchedFields).map(
                              ([field, matched]) =>
                                matched ? (
                                  <Badge
                                    key={field}
                                    variant="secondary"
                                    className="text-xs"
                                  >
                                    {field}
                                  </Badge>
                                ) : null
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkDuplicate(match)}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Mark as Duplicate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
      </CollapsibleContent>

      {/* Add Application Dialog */}
      <Dialog
        open={addDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setAddDialog({ open: false, suggestion: null });
            setFormErrors({});
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Application</DialogTitle>
            <DialogDescription>
              Review the details and add this job to your &quot;Applied&quot; list
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Job Title - Required */}
            <div className="space-y-2">
              <Label htmlFor="title">
                Job Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g., Software Engineer"
                className={formErrors.title ? "border-red-500" : ""}
              />
              {formErrors.title && (
                <p className="text-sm text-red-500">{formErrors.title}</p>
              )}
            </div>

            {/* Company - Required */}
            <div className="space-y-2">
              <Label htmlFor="company">
                Company <span className="text-red-500">*</span>
              </Label>
              <Input
                id="company"
                value={formData.company}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, company: e.target.value }))
                }
                placeholder="e.g., Google"
                className={formErrors.company ? "border-red-500" : ""}
              />
              {formErrors.company && (
                <p className="text-sm text-red-500">{formErrors.company}</p>
              )}
            </div>

            {/* Platform - Required */}
            <div className="space-y-2">
              <Label htmlFor="platform">
                Platform <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.platform}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, platform: value }))
                }
              >
                <SelectTrigger className={formErrors.platform ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((platform) => (
                    <SelectItem key={platform.value} value={platform.value}>
                      {platform.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.platform && (
                <p className="text-sm text-red-500">{formErrors.platform}</p>
              )}
            </div>

            {/* Location - Optional */}
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="e.g., New York, NY (Remote)"
              />
            </div>

            {/* Two column layout for Industry and Job Type */}
            <div className="grid grid-cols-2 gap-4">
              {/* Industry */}
              <div className="space-y-2">
                <Label htmlFor="industry">Industry</Label>
                <Select
                  value={formData.industry}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, industry: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map((industry) => (
                      <SelectItem key={industry} value={industry}>
                        {industry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Job Type */}
              <div className="space-y-2">
                <Label htmlFor="jobType">Job Type</Label>
                <Select
                  value={formData.jobType}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, jobType: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select job type" />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAddDialog({ open: false, suggestion: null });
                setFormErrors({});
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddApplication}
              disabled={importing === addDialog.suggestion?.emailId}
            >
              {importing === addDialog.suggestion?.emailId ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add to Applied
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Email Dialog */}
      <Dialog
        open={viewEmailDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setViewEmailDialog({ open: false, suggestion: null });
          }
        }}
      >
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Details
            </DialogTitle>
            <DialogDescription>
              View the full email to help identify job details
            </DialogDescription>
          </DialogHeader>

          {viewEmailDialog.suggestion && (
            <div className="space-y-4 py-4">
              {/* Email Header */}
              <div className="space-y-2 p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground">From:</span>
                  <span className="text-sm">{viewEmailDialog.suggestion.sender}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground">Date:</span>
                  <span className="text-sm">{formatDate(viewEmailDialog.suggestion.receivedAt)}</span>
                </div>
                {viewEmailDialog.suggestion.platform && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">Platform:</span>
                    <Badge className={PLATFORM_COLORS[viewEmailDialog.suggestion.platform] || "bg-gray-100 text-gray-800"}>
                      {PLATFORM_NAMES[viewEmailDialog.suggestion.platform] || viewEmailDialog.suggestion.platform}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <span className="text-sm font-medium text-muted-foreground">Subject:</span>
                <p className="text-base font-semibold">{viewEmailDialog.suggestion.subject}</p>
              </div>

              {/* Extracted Data */}
              <div className="space-y-2 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Extracted Data:</span>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Position:</span>
                    <p className="font-medium">
                      {viewEmailDialog.suggestion.extractedData?.title || "Not detected"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Company:</span>
                    <p className="font-medium">
                      {viewEmailDialog.suggestion.extractedData?.company || "Not detected"}
                    </p>
                  </div>
                  {viewEmailDialog.suggestion.extractedData?.location && (
                    <div>
                      <span className="text-muted-foreground">Location:</span>
                      <p className="font-medium">{viewEmailDialog.suggestion.extractedData.location}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Hint */}
              <p className="text-xs text-muted-foreground">
                If the position or company wasn&apos;t detected correctly, try AI analysis or manually enter them when adding the application.
              </p>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setViewEmailDialog({ open: false, suggestion: null })}
            >
              Close
            </Button>
            {viewEmailDialog.suggestion && (!viewEmailDialog.suggestion.extractedData?.title || !viewEmailDialog.suggestion.extractedData?.company) && (
              <Button
                variant="secondary"
                onClick={() => viewEmailDialog.suggestion && handleAIAnalyze(viewEmailDialog.suggestion.emailId)}
                disabled={aiAnalyzing === viewEmailDialog.suggestion?.emailId}
              >
                {aiAnalyzing === viewEmailDialog.suggestion?.emailId ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    AI Analyze
                  </>
                )}
              </Button>
            )}
            <Button
              onClick={() => {
                if (viewEmailDialog.suggestion) {
                  handleOpenAddDialog(viewEmailDialog.suggestion);
                  setViewEmailDialog({ open: false, suggestion: null });
                }
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </Collapsible>
  );
}
