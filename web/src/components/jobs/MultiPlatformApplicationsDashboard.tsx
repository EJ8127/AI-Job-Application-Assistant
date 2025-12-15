"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Download,
  Sparkles,
  ExternalLink,
  AlertCircle,
  CheckCircle,
  Copy,
  Trash2,
  RefreshCw,
  BarChart3,
  Mail,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/firebase/useAuth";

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
  applications: {
    totalApplications: number;
    byPlatform: Record<string, number>;
    duplicatesFound: number;
    unlinkedEmails: number;
  };
  emailDetections: Record<string, number>;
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

const PLATFORM_COLORS: Record<string, string> = {
  linkedin: "bg-blue-100 text-blue-800",
  indeed: "bg-indigo-100 text-indigo-800",
  glassdoor: "bg-green-100 text-green-800",
  huntr: "bg-purple-100 text-purple-800",
  ziprecruiter: "bg-orange-100 text-orange-800",
  company_site: "bg-gray-100 text-gray-800",
};

const PLATFORM_NAMES: Record<string, string> = {
  linkedin: "LinkedIn",
  indeed: "Indeed",
  glassdoor: "Glassdoor",
  huntr: "Huntr",
  ziprecruiter: "ZipRecruiter",
  company_site: "Company Site",
};

export default function MultiPlatformApplicationsDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState<ImportSuggestion[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [importing, setImporting] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadSuggestions(), loadStats(), scanForDuplicates()]);
    } catch (error) {
      console.error("Failed to load data:", error);
      toast.error("Failed to load platform applications");
    } finally {
      setLoading(false);
    }
  };

  const loadSuggestions = async () => {
    const response = await fetch("/api/platform-applications/suggestions?limit=20", {
      headers: {
        Authorization: `Bearer ${await user?.getIdToken()}`,
      },
    });
    const data = await response.json();
    if (data.success) {
      setSuggestions(data.suggestions);
    }
  };

  const loadStats = async () => {
    const response = await fetch("/api/platform-applications/stats", {
      headers: {
        Authorization: `Bearer ${await user?.getIdToken()}`,
      },
    });
    const data = await response.json();
    if (data.success) {
      setStats(data);
    }
  };

  const scanForDuplicates = async () => {
    setScanning(true);
    try {
      const response = await fetch("/api/platform-applications/scan-duplicates", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setDuplicates(data.matches);
      }
    } finally {
      setScanning(false);
    }
  };

  const handleBatchImport = async () => {
    setImporting("batch");
    try {
      const response = await fetch("/api/platform-applications/batch-import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
        body: JSON.stringify({ limit: 20 }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(
          `Imported ${data.imported} applications, found ${data.duplicates} duplicates`
        );
        await loadData();
      }
    } catch (error) {
      toast.error("Failed to batch import applications");
    } finally {
      setImporting(null);
    }
  };

  const handleImportSuggestion = async (emailId: string) => {
    setImporting(emailId);
    try {
      const response = await fetch(`/api/platform-applications/import/${emailId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        if (data.result.jobCreated) {
          toast.success(
            data.result.isDuplicate
              ? "Application imported (duplicate detected)"
              : "Application imported successfully"
          );
        } else {
          toast.info("Email processed but no job created");
        }
        await loadData();
      }
    } catch (error) {
      toast.error("Failed to import application");
    } finally {
      setImporting(null);
    }
  };

  const handleMarkDuplicate = async (match: DuplicateMatch) => {
    try {
      const response = await fetch("/api/platform-applications/duplicates/mark", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
        body: JSON.stringify({
          duplicateJobId: match.duplicateJobId,
          masterJobId: match.masterJobId,
          matchedFields: match.matchedFields,
          confidenceScore: match.confidenceScore,
        }),
      });

      const data = await response.json();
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
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Layers className="h-8 w-8" />
          Multi-Platform Applications
        </h1>
        <p className="text-muted-foreground mt-1">
          Track applications across LinkedIn, Indeed, Glassdoor, and more
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Applications</CardDescription>
            <CardTitle className="text-3xl">
              {stats?.applications.totalApplications || 0}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unlinked Emails</CardDescription>
            <CardTitle className="text-3xl text-orange-600">
              {stats?.applications.unlinkedEmails || 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              size="sm"
              variant="outline"
              onClick={handleBatchImport}
              disabled={importing === "batch"}
              className="w-full"
            >
              {importing === "batch" ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Import All
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Duplicates Found</CardDescription>
            <CardTitle className="text-3xl text-blue-600">
              {stats?.applications.duplicatesFound || 0}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Platforms</CardDescription>
            <CardTitle className="text-3xl">
              {stats ? Object.keys(stats.applications.byPlatform).length : 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Platform Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Applications by Platform</CardTitle>
          <CardDescription>Where you've applied</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {stats?.applications.byPlatform &&
              Object.entries(stats.applications.byPlatform).map(([platform, count]) => (
                <div key={platform} className="flex items-center gap-2">
                  <Badge className={PLATFORM_COLORS[platform] || "bg-gray-100 text-gray-800"}>
                    {PLATFORM_NAMES[platform] || platform}
                  </Badge>
                  <span className="text-sm font-medium">{count}</span>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="suggestions" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="suggestions">
            Import Suggestions ({suggestions.length})
          </TabsTrigger>
          <TabsTrigger value="duplicates">
            Duplicates ({duplicates.length})
          </TabsTrigger>
        </TabsList>

        {/* Import Suggestions Tab */}
        <TabsContent value="suggestions" className="space-y-4">
          {suggestions.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-muted-foreground">
                  No new applications to import. All caught up!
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
                            {PLATFORM_NAMES[suggestion.platform] || suggestion.platform}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {formatDate(suggestion.receivedAt)}
                        </span>
                      </div>

                      <h3 className="font-semibold text-lg mb-1">
                        {suggestion.extractedData.title || "Untitled Position"}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        {suggestion.extractedData.company || "Unknown Company"}
                        {suggestion.extractedData.location &&
                          ` • ${suggestion.extractedData.location}`}
                      </p>

                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {suggestion.subject}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 ml-4">
                      <Button
                        size="sm"
                        onClick={() => handleImportSuggestion(suggestion.emailId)}
                        disabled={importing === suggestion.emailId}
                      >
                        {importing === suggestion.emailId ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Importing...
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-2" />
                            Import
                          </>
                        )}
                      </Button>
                      <div className="text-xs text-center text-muted-foreground">
                        {Math.round(suggestion.confidence * 100)}% confidence
                      </div>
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

                      <p className="text-sm text-muted-foreground mb-2">{match.reason}</p>

                      <div className="flex gap-4 text-sm">
                        <div>
                          <span className="font-medium">Matched fields:</span>
                          <div className="flex gap-2 mt-1">
                            {Object.entries(match.matchedFields).map(([field, matched]) =>
                              matched ? (
                                <Badge key={field} variant="secondary" className="text-xs">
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
    </div>
  );
}
