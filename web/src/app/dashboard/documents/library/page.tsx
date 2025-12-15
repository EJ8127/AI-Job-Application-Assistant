"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Mail,
  Search,
  Filter,
  Clock,
  Archive,
  RotateCcw,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  Calendar,
  Tag,
  MessageSquare,
  Star,
  Briefcase,
  Building2,
  Loader2,
  Save,
  X,
  Download,
  CheckSquare,
  Square,
  History,
  Target,
  TrendingUp,
  AlertCircle,
  Trophy,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { resumeApi } from "@/lib/resume.api";
import { getCoverLettersByUserId } from "@/lib/coverLetter.api";
import {
  getInterviewPracticeHistory,
  updateInterviewPractice,
  deleteInterviewPractice,
  getInterviewPracticeGaps,
  exportInterviewResponses,
  InterviewPracticeGapsData,
} from "@/lib/jobs.api";
import Link from "next/link";
import { format } from "date-fns";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Resume {
  id: string;
  name: string;
  isDefault: boolean;
  isArchived?: boolean;
  currentVersion?: number;
  createdAt?: string;
  lastModified: string;
  template: {
    id?: string;
    name: string;
    type: string;
  };
}

interface CoverLetter {
  id: string;
  title: string;
  is_archived?: boolean;
  current_version?: number;
  created_at: string;
  updated_at: string;
  job_opportunity?: {
    id: string;
    title: string;
    company: string;
  };
}

interface InterviewResponse {
  id: string;
  question: string;
  response: string;
  questionCategory: string;
  jobTitle?: string;
  companyName?: string;
  score: number;
  strengths: string[];
  improvements: string[];
  starFrameworkUsed: boolean;
  detailedFeedback?: string;
  createdAt: string;
  updatedAt?: string;
  // UC-126 fields
  skillsTags?: string[];
  experiencesTags?: string[];
  outcome?: 'offer' | 'next_round' | 'rejected' | 'pending' | null;
  versionHistory?: Array<{
    response: string;
    updatedAt: string;
    score?: number;
  }>;
  isArchived?: boolean;
  isFavorite?: boolean;
}

export default function DocumentLibraryPage() {
  const { user } = useAuth();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [coverLetters, setCoverLetters] = useState<CoverLetter[]>([]);
  const [interviewResponses, setInterviewResponses] = useState<InterviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "active" | "archived">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"date" | "name">("date");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // UC-126 state
  const [selectedResponses, setSelectedResponses] = useState<Set<string>>(new Set());
  const [gaps, setGaps] = useState<InterviewPracticeGapsData | null>(null);
  const [showGaps, setShowGaps] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'markdown'>('markdown');

  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
  }, [user]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);

      // Fetch resumes
      const resumeData = await resumeApi.getResumes();
      setResumes(Array.isArray(resumeData) ? resumeData as any : []);

      // Fetch cover letters
      if (user?.uid) {
        const coverLetterResponse = (await getCoverLettersByUserId(
          user.uid
        )) as any[] | { data: any[] };
        // API returns { success: true, data: [...] } or possibly just an array
        let coverLetterData: any[] = [];
        if (Array.isArray(coverLetterResponse)) {
          coverLetterData = coverLetterResponse;
        } else if (
          coverLetterResponse?.data &&
          Array.isArray(coverLetterResponse.data)
        ) {
          coverLetterData = coverLetterResponse.data;
        }
        // API returns { success: true, data: [...] }
        setCoverLetters(Array.isArray(coverLetterData) ? coverLetterData : []);

        // Fetch interview responses
        try {
          const interviewData = await getInterviewPracticeHistory(undefined, 100);
          if (interviewData?.practices && Array.isArray(interviewData.practices)) {
            setInterviewResponses(interviewData.practices);
          }
        } catch (err) {
          console.error("Error fetching interview responses:", err);
        }
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveResume = async (id: string) => {
    try {
      await apiClient.fetch(`/resumes/${id}/archive`, { method: "PATCH" });
      await fetchDocuments();
    } catch (error) {
      console.error("Error archiving resume:", error);
    }
  };

  const handleUnarchiveResume = async (id: string) => {
    try {
      await apiClient.fetch(`/resumes/${id}/unarchive`, { method: "PATCH" });
      await fetchDocuments();
    } catch (error) {
      console.error("Error unarchiving resume:", error);
    }
  };

  const handleArchiveCoverLetter = async (id: string) => {
    try {
      await apiClient.fetch(`/cover-letters/${id}/archive`, {
        method: "PATCH",
      });
      await fetchDocuments();
    } catch (error) {
      console.error("Error archiving cover letter:", error);
    }
  };

  const handleUnarchiveCoverLetter = async (id: string) => {
    try {
      await apiClient.fetch(`/cover-letters/${id}/unarchive`, {
        method: "PATCH",
      });
      await fetchDocuments();
    } catch (error) {
      console.error("Error unarchiving cover letter:", error);
    }
  };

  const filterAndSortDocuments = <
    T extends {
      name?: string;
      title?: string;
      isArchived?: boolean;
      is_archived?: boolean;
      lastModified?: string;
      updated_at?: string;
    }
  >(
    docs: T[]
  ): T[] => {
    let filtered = docs.filter((doc) => {
      const name = doc.name || doc.title || "";
      const matchesSearch = name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

      if (filterType === "all") return matchesSearch;
      if (filterType === "active")
        return matchesSearch && !doc.isArchived && !doc.is_archived;
      if (filterType === "archived")
        return matchesSearch && (doc.isArchived || doc.is_archived);
      return matchesSearch;
    });

    if (sortBy === "name") {
      filtered.sort((a, b) => {
        const nameA = a.name || a.title || "";
        const nameB = b.name || b.title || "";
        return nameA.localeCompare(nameB);
      });
    } else {
      filtered.sort((a, b) => {
        const dateA = new Date(a.lastModified || a.updated_at || 0).getTime();
        const dateB = new Date(b.lastModified || b.updated_at || 0).getTime();
        return dateB - dateA;
      });
    }

    return filtered;
  };

  const filteredResumes = filterAndSortDocuments(resumes);
  const filteredCoverLetters = filterAndSortDocuments(coverLetters);

  // Filter interview responses
  const filteredInterviewResponses = interviewResponses
    .filter((ir) => {
      const matchesSearch =
        ir.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ir.response.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ir.jobTitle?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (ir.companyName?.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = categoryFilter === "all" || ir.questionCategory === categoryFilter;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.question.localeCompare(b.question);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const totalDocuments = resumes.length + coverLetters.length;
  const activeDocuments =
    resumes.filter((r) => !r.isArchived).length +
    coverLetters.filter((c) => !c.is_archived).length;
  const archivedDocuments =
    resumes.filter((r) => r.isArchived).length +
    coverLetters.filter((c) => c.is_archived).length;

  // UC-126: Toggle selection
  const toggleResponseSelection = (id: string) => {
    const newSelected = new Set(selectedResponses);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedResponses(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedResponses.size === filteredInterviewResponses.length) {
      setSelectedResponses(new Set());
    } else {
      setSelectedResponses(new Set(filteredInterviewResponses.map(r => r.id)));
    }
  };

  // UC-126: Fetch gaps
  const fetchGaps = async () => {
    try {
      const gapsData = await getInterviewPracticeGaps();
      setGaps(gapsData);
      setShowGaps(true);
    } catch (error) {
      console.error("Error fetching gaps:", error);
    }
  };

  // UC-126: Export responses
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const ids = selectedResponses.size > 0
        ? Array.from(selectedResponses)
        : undefined;
      const result = await exportInterviewResponses({
        ids,
        format: exportFormat,
        includeAnalysis: true,
      });

      // Create and download the file
      const blob = new Blob([result.content], {
        type: exportFormat === 'json' ? 'application/json' : 'text/markdown'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setShowExportModal(false);
      setSelectedResponses(new Set());
    } catch (error) {
      console.error("Error exporting responses:", error);
      alert("Failed to export responses. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // UC-126: Delete response
  const handleDeleteResponse = async (id: string) => {
    if (!confirm("Are you sure you want to delete this response? This action cannot be undone.")) {
      return;
    }
    try {
      await deleteInterviewPractice(id);
      await fetchDocuments();
    } catch (error) {
      console.error("Error deleting response:", error);
      alert("Failed to delete response. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="h-24 bg-gray-200 rounded"></div>
            <div className="h-24 bg-gray-200 rounded"></div>
            <div className="h-24 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Document Library</h1>
        <p className="text-gray-600 mt-1">
          Manage all your resumes and cover letters in one place
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalDocuments}</p>
                <p className="text-sm text-gray-500">Total Documents</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeDocuments}</p>
                <p className="text-sm text-gray-500">Active Documents</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gray-100 rounded-lg">
                <Archive className="h-6 w-6 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{archivedDocuments}</p>
                <p className="text-sm text-gray-500">Archived</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={filterType}
          onValueChange={(value: "all" | "active" | "archived") =>
            setFilterType(value)
          }
        >
          <SelectTrigger className="w-[150px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={sortBy}
          onValueChange={(value: "date" | "name") => setSortBy(value)}
        >
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date">Last Modified</SelectItem>
            <SelectItem value="name">Name</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Document Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Documents</TabsTrigger>
          <TabsTrigger value="resumes">
            Resumes ({filteredResumes.length})
          </TabsTrigger>
          <TabsTrigger value="cover-letters">
            Cover Letters ({filteredCoverLetters.length})
          </TabsTrigger>
          <TabsTrigger value="interview-responses">
            Interview Responses ({filteredInterviewResponses.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          <div className="space-y-4">
            {filteredResumes.length === 0 &&
            filteredCoverLetters.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    No documents found
                  </h3>
                  <p className="text-gray-500 mt-1">
                    Create a resume or cover letter to get started
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {filteredResumes.map((resume) => (
                  <DocumentCard
                    key={`resume-${resume.id}`}
                    type="resume"
                    id={resume.id}
                    name={resume.name}
                    isArchived={resume.isArchived}
                    isDefault={resume.isDefault}
                    version={resume.currentVersion}
                    lastModified={resume.lastModified}
                    templateType={resume.template?.type}
                    onArchive={() => handleArchiveResume(resume.id)}
                    onUnarchive={() => handleUnarchiveResume(resume.id)}
                  />
                ))}
                {filteredCoverLetters.map((cl) => (
                  <DocumentCard
                    key={`cl-${cl.id}`}
                    type="cover-letter"
                    id={cl.id}
                    name={cl.title}
                    isArchived={cl.is_archived}
                    version={cl.current_version}
                    lastModified={cl.updated_at}
                    jobInfo={cl.job_opportunity}
                    onArchive={() => handleArchiveCoverLetter(cl.id)}
                    onUnarchive={() => handleUnarchiveCoverLetter(cl.id)}
                  />
                ))}
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="resumes" className="mt-6">
          <div className="space-y-4">
            {filteredResumes.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    No resumes found
                  </h3>
                  <p className="text-gray-500 mt-1">
                    <Link
                      href="/dashboard/resumes"
                      className="text-blue-600 hover:underline"
                    >
                      Create a resume
                    </Link>
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredResumes.map((resume) => (
                <DocumentCard
                  key={resume.id}
                  type="resume"
                  id={resume.id}
                  name={resume.name}
                  isArchived={resume.isArchived}
                  isDefault={resume.isDefault}
                  version={resume.currentVersion}
                  lastModified={resume.lastModified}
                  templateType={resume.template?.type}
                  onArchive={() => handleArchiveResume(resume.id)}
                  onUnarchive={() => handleUnarchiveResume(resume.id)}
                />
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="cover-letters" className="mt-6">
          <div className="space-y-4">
            {filteredCoverLetters.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    No cover letters found
                  </h3>
                  <p className="text-gray-500 mt-1">
                    <Link
                      href="/cover-letters"
                      className="text-blue-600 hover:underline"
                    >
                      Create a cover letter
                    </Link>
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredCoverLetters.map((cl) => (
                <DocumentCard
                  key={cl.id}
                  type="cover-letter"
                  id={cl.id}
                  name={cl.title}
                  isArchived={cl.is_archived}
                  version={cl.current_version}
                  lastModified={cl.updated_at}
                  jobInfo={cl.job_opportunity}
                  onArchive={() => handleArchiveCoverLetter(cl.id)}
                  onUnarchive={() => handleUnarchiveCoverLetter(cl.id)}
                />
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="interview-responses" className="mt-6">
          {/* UC-126: Toolbar with filters, gaps, export */}
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="behavioral">Behavioral</SelectItem>
                <SelectItem value="technical">Technical</SelectItem>
                <SelectItem value="situational">Situational</SelectItem>
                <SelectItem value="cultural">Cultural Fit</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-2 ml-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchGaps}
                title="Analyze gaps in your response library"
              >
                <Target className="h-4 w-4 mr-2" />
                Analyze Gaps
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExportModal(true)}
                disabled={filteredInterviewResponses.length === 0}
                title="Export responses"
              >
                <Download className="h-4 w-4 mr-2" />
                Export {selectedResponses.size > 0 ? `(${selectedResponses.size})` : 'All'}
              </Button>
            </div>
          </div>

          {/* UC-126: Gaps Analysis Panel */}
          {showGaps && gaps && (
            <Card className="mb-4 border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-5 w-5 text-blue-600" />
                    <h3 className="font-semibold text-gray-900">Response Library Analysis</h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowGaps(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {gaps.gaps.map((gap) => (
                    <div
                      key={gap.category}
                      className={`p-3 rounded-lg border ${
                        gap.practiceCount === 0
                          ? 'bg-red-50 border-red-200'
                          : gap.practiceCount < 3
                          ? 'bg-yellow-50 border-yellow-200'
                          : 'bg-green-50 border-green-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium capitalize">{gap.category}</span>
                        <Badge variant={gap.practiceCount === 0 ? 'destructive' : gap.practiceCount < 3 ? 'secondary' : 'default'}>
                          {gap.practiceCount} responses
                        </Badge>
                      </div>
                      {gap.practiceCount > 0 && (
                        <p className="text-xs text-gray-600">
                          Avg score: {gap.averageScore.toFixed(0)}%
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">{gap.recommendation}</p>
                    </div>
                  ))}
                </div>

                {gaps.strongestCategory && gaps.weakestCategory && (
                  <div className="flex gap-4 mt-3 pt-3 border-t border-blue-200">
                    <span className="text-sm text-green-700">
                      <TrendingUp className="h-3 w-3 inline mr-1" />
                      Strongest: <span className="font-medium capitalize">{gaps.strongestCategory}</span>
                    </span>
                    <span className="text-sm text-orange-700">
                      <AlertCircle className="h-3 w-3 inline mr-1" />
                      Needs work: <span className="font-medium capitalize">{gaps.weakestCategory}</span>
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* UC-126: Select all checkbox */}
          {filteredInterviewResponses.length > 0 && (
            <div className="flex items-center gap-2 mb-3 pb-3 border-b">
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
              >
                {selectedResponses.size === filteredInterviewResponses.length ? (
                  <CheckSquare className="h-4 w-4 text-cyan-600" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
                {selectedResponses.size === filteredInterviewResponses.length
                  ? 'Deselect all'
                  : 'Select all'}
              </button>
              {selectedResponses.size > 0 && (
                <span className="text-sm text-gray-500">
                  ({selectedResponses.size} selected)
                </span>
              )}
            </div>
          )}

          <div className="space-y-4">
            {filteredInterviewResponses.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    No interview responses found
                  </h3>
                  <p className="text-gray-500 mt-1">
                    Go to a{" "}
                    <Link
                      href={`/jobs/${user?.uid}`}
                      className="text-blue-600 hover:underline"
                    >
                      job opportunity
                    </Link>{" "}
                    and click "Practice Interview" to build your response library
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredInterviewResponses.map((ir) => (
                <InterviewResponseCard
                  key={ir.id}
                  response={ir}
                  onUpdate={fetchDocuments}
                  onDelete={() => handleDeleteResponse(ir.id)}
                  isSelected={selectedResponses.has(ir.id)}
                  onToggleSelect={() => toggleResponseSelection(ir.id)}
                />
              ))
            )}
          </div>

          {/* UC-126: Export Modal */}
          <Dialog open={showExportModal} onOpenChange={setShowExportModal}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Export Interview Responses</DialogTitle>
                <DialogDescription>
                  {selectedResponses.size > 0
                    ? `Export ${selectedResponses.size} selected response${selectedResponses.size > 1 ? 's' : ''}`
                    : `Export all ${filteredInterviewResponses.length} responses`}
                </DialogDescription>
              </DialogHeader>

              <div className="py-4">
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Export Format
                </label>
                <Select
                  value={exportFormat}
                  onValueChange={(value: 'json' | 'markdown') => setExportFormat(value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="markdown">Markdown (Interview Prep Guide)</SelectItem>
                    <SelectItem value="json">JSON (Data Export)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-2">
                  {exportFormat === 'markdown'
                    ? 'Creates a formatted interview prep document you can print or share.'
                    : 'Creates a JSON file for data backup or import into other tools.'}
                </p>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowExportModal(false)} disabled={isExporting}>
                  Cancel
                </Button>
                <Button onClick={handleExport} disabled={isExporting}>
                  {isExporting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface DocumentCardProps {
  type: "resume" | "cover-letter";
  id: string;
  name: string;
  isArchived?: boolean;
  isDefault?: boolean;
  version?: number;
  lastModified?: string;
  templateType?: string;
  jobInfo?: {
    id: string;
    title: string;
    company: string;
  };
  onArchive: () => void;
  onUnarchive: () => void;
}

function DocumentCard({
  type,
  id,
  name,
  isArchived,
  isDefault,
  version,
  lastModified,
  templateType,
  jobInfo,
  onArchive,
  onUnarchive,
}: DocumentCardProps) {
  const editUrl =
    type === "resume"
      ? `/dashboard/resumes/${id}/edit`
      : `/cover-letters?edit=${id}`;

  const viewUrl =
    type === "resume"
      ? `/dashboard/resumes/${id}`
      : `/cover-letters?view=${id}`;

  return (
    <Card
      className={`transition-all hover:shadow-md ${
        isArchived ? "opacity-60 bg-gray-50" : ""
      }`}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`p-2 rounded-lg ${
                type === "resume" ? "bg-blue-100" : "bg-purple-100"
              }`}
            >
              {type === "resume" ? (
                <FileText
                  className={`h-5 w-5 ${
                    type === "resume" ? "text-blue-600" : "text-purple-600"
                  }`}
                />
              ) : (
                <Mail className="h-5 w-5 text-purple-600" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-gray-900">{name}</h3>
                {isDefault && (
                  <Badge variant="secondary" className="text-xs">
                    Default
                  </Badge>
                )}
                {isArchived && (
                  <Badge variant="outline" className="text-xs">
                    Archived
                  </Badge>
                )}
                {version && version > 1 && (
                  <Badge variant="outline" className="text-xs">
                    v{version}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                {templateType && (
                  <span className="flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    {templateType}
                  </span>
                )}
                {jobInfo && (
                  <span className="flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    {jobInfo.title} at {jobInfo.company}
                  </span>
                )}
                {lastModified && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(lastModified), "MMM d, yyyy")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href={viewUrl}>
              <Button variant="ghost" size="sm">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={editUrl}>
              <Button variant="ghost" size="sm">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={viewUrl}>
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={editUrl}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {isArchived ? (
                  <DropdownMenuItem onClick={onUnarchive}>
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Restore
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={onArchive}>
                    <Archive className="h-4 w-4 mr-2" />
                    Archive
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Interview Response Card Component
function InterviewResponseCard({
  response,
  onUpdate,
  onDelete,
  isSelected,
  onToggleSelect,
}: {
  response: InterviewResponse;
  onUpdate?: () => void;
  onDelete?: () => void;
  isSelected?: boolean;
  onToggleSelect?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedResponse, setEditedResponse] = useState(response.response);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  // UC-126: Additional editing state
  const [editedOutcome, setEditedOutcome] = useState<string>(response.outcome || 'none');
  const [editedSkillsTags, setEditedSkillsTags] = useState<string>(
    (response.skillsTags || []).join(', ')
  );
  const [editedExperiencesTags, setEditedExperiencesTags] = useState<string>(
    (response.experiencesTags || []).join(', ')
  );

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "behavioral":
        return "bg-blue-100 text-blue-800";
      case "technical":
        return "bg-purple-100 text-purple-800";
      case "situational":
        return "bg-orange-100 text-orange-800";
      case "cultural":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const handleSaveEdit = async () => {
    if (!editedResponse.trim()) {
      setSaveError("Response cannot be empty");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      // Parse tags from comma-separated strings
      const skillsTags = editedSkillsTags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);
      const experiencesTags = editedExperiencesTags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

      await updateInterviewPractice(response.id, {
        response: editedResponse,
        skillsTags,
        experiencesTags,
        outcome: editedOutcome === 'none' ? null : editedOutcome as 'offer' | 'next_round' | 'rejected' | 'pending',
      });
      setIsEditing(false);
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error("Error updating response:", error);
      setSaveError("Failed to save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditedResponse(response.response);
    setIsEditing(false);
    setSaveError(null);
  };

  const getOutcomeColor = (outcome: string | null | undefined) => {
    switch (outcome) {
      case 'offer': return 'bg-green-100 text-green-800';
      case 'next_round': return 'bg-blue-100 text-blue-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return '';
    }
  };

  const getOutcomeLabel = (outcome: string | null | undefined) => {
    switch (outcome) {
      case 'offer': return 'Led to Offer';
      case 'next_round': return 'Next Round';
      case 'rejected': return 'Rejected';
      case 'pending': return 'Pending';
      default: return '';
    }
  };

  return (
    <>
      <Card className={`transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-cyan-500' : ''}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4 flex-1">
              {/* UC-126: Selection checkbox */}
              {onToggleSelect && (
                <button
                  onClick={onToggleSelect}
                  className="mt-1 flex-shrink-0"
                >
                  {isSelected ? (
                    <CheckSquare className="h-5 w-5 text-cyan-600" />
                  ) : (
                    <Square className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              )}
              <div className="p-2 rounded-lg bg-cyan-100">
                <MessageSquare className="h-5 w-5 text-cyan-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-medium text-gray-900 line-clamp-1">
                    {response.question.length > 80
                      ? response.question.substring(0, 80) + "..."
                      : response.question}
                  </h3>
                  <Badge className={getCategoryColor(response.questionCategory)}>
                    {response.questionCategory}
                  </Badge>
                  {response.starFrameworkUsed && (
                    <Badge variant="outline" className="text-xs">
                      STAR
                    </Badge>
                  )}
                  {/* UC-126: Outcome badge */}
                  {response.outcome && (
                    <Badge className={getOutcomeColor(response.outcome)}>
                      <Trophy className="h-3 w-3 mr-1" />
                      {getOutcomeLabel(response.outcome)}
                    </Badge>
                  )}
                  {/* UC-126: Version history indicator */}
                  {response.versionHistory && response.versionHistory.length > 0 && (
                    <Badge variant="outline" className="text-xs">
                      <History className="h-3 w-3 mr-1" />
                      {response.versionHistory.length} version{response.versionHistory.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 flex-wrap">
                  <span className={`flex items-center gap-1 font-medium ${getScoreColor(response.score)}`}>
                    <Star className="h-3 w-3" />
                    Score: {response.score}/100
                  </span>
                  {response.jobTitle && (
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-3 w-3" />
                      {response.jobTitle}
                    </span>
                  )}
                  {response.companyName && (
                    <span className="flex items-center gap-1">
                      <Building2 className="h-3 w-3" />
                      {response.companyName}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(response.createdAt), "MMM d, yyyy")}
                  </span>
                </div>
                {/* UC-126: Display tags */}
                {((response.skillsTags && response.skillsTags.length > 0) ||
                  (response.experiencesTags && response.experiencesTags.length > 0)) && (
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {response.skillsTags?.map((tag, i) => (
                      <Badge key={`skill-${i}`} variant="outline" className="text-xs bg-purple-50">
                        <Tag className="h-2 w-2 mr-1" />
                        {tag}
                      </Badge>
                    ))}
                    {response.experiencesTags?.map((tag, i) => (
                      <Badge key={`exp-${i}`} variant="outline" className="text-xs bg-blue-50">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Expandable content */}
                {expanded && (
                  <div className="mt-4 space-y-3">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Your Response:</h4>
                      <p className="text-sm text-gray-600 whitespace-pre-wrap bg-gray-50 p-3 rounded-lg">
                        {response.response}
                      </p>
                    </div>

                    {response.strengths && response.strengths.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-green-700 mb-1">Strengths:</h4>
                        <ul className="text-sm text-gray-600 list-disc list-inside">
                          {response.strengths.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {response.improvements && response.improvements.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-orange-700 mb-1">Areas for Improvement:</h4>
                        <ul className="text-sm text-gray-600 list-disc list-inside">
                          {response.improvements.map((imp, i) => (
                            <li key={i}>{imp}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {response.detailedFeedback && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-1">Detailed Feedback:</h4>
                        <p className="text-sm text-gray-600">{response.detailedFeedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExpanded(!expanded)}
                title={expanded ? "Collapse" : "Expand"}
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(true)}
                title="Edit response"
              >
                <Edit className="h-4 w-4" />
              </Button>
              {/* UC-126: Version history button */}
              {response.versionHistory && response.versionHistory.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowVersionHistory(true)}
                  title="View version history"
                >
                  <History className="h-4 w-4" />
                </Button>
              )}
              {/* UC-126: Delete button */}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDelete}
                  title="Delete response"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Interview Response</DialogTitle>
            <DialogDescription>
              Refine your answer to improve it over time
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Question:</h4>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                {response.question}
              </p>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Your Response:</h4>
              <Textarea
                value={editedResponse}
                onChange={(e) => setEditedResponse(e.target.value)}
                rows={10}
                className="resize-none"
                placeholder="Enter your improved response..."
              />
              <p className="text-xs text-gray-500 mt-1">
                {editedResponse.length} characters
              </p>
            </div>

            {/* UC-126: Outcome tracking */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Interview Outcome:</h4>
              <Select
                value={editedOutcome}
                onValueChange={setEditedOutcome}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select outcome (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No outcome yet</SelectItem>
                  <SelectItem value="offer">Led to Offer</SelectItem>
                  <SelectItem value="next_round">Advanced to Next Round</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                Track whether this response helped in a real interview
              </p>
            </div>

            {/* UC-126: Skills tags */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Skills Tags:</h4>
              <Input
                value={editedSkillsTags}
                onChange={(e) => setEditedSkillsTags(e.target.value)}
                placeholder="e.g., leadership, problem-solving, Python (comma-separated)"
              />
              <p className="text-xs text-gray-500 mt-1">
                Tag with relevant skills demonstrated in this response
              </p>
            </div>

            {/* UC-126: Experiences tags */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Experiences Tags:</h4>
              <Input
                value={editedExperiencesTags}
                onChange={(e) => setEditedExperiencesTags(e.target.value)}
                placeholder="e.g., Project X, Internship at Company Y (comma-separated)"
              />
              <p className="text-xs text-gray-500 mt-1">
                Tag with experiences or projects referenced in this response
              </p>
            </div>

            {saveError && (
              <p className="text-sm text-red-600">{saveError}</p>
            )}

            {/* Show original feedback for reference */}
            {(response.strengths?.length > 0 || response.improvements?.length > 0) && (
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Original Feedback (for reference):</h4>
                {response.strengths?.length > 0 && (
                  <div className="mb-2">
                    <span className="text-xs font-medium text-green-700">Strengths: </span>
                    <span className="text-xs text-gray-600">{response.strengths.join(", ")}</span>
                  </div>
                )}
                {response.improvements?.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-orange-700">Improvements: </span>
                    <span className="text-xs text-gray-600">{response.improvements.join(", ")}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCancelEdit} disabled={isSaving}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* UC-126: Version History Dialog */}
      <Dialog open={showVersionHistory} onOpenChange={setShowVersionHistory}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Response Version History
            </DialogTitle>
            <DialogDescription>
              View previous versions of your response
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Current version */}
            <div className="border border-cyan-200 bg-cyan-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-cyan-100 text-cyan-800">Current Version</Badge>
                <span className="text-xs text-gray-500">
                  {response.updatedAt
                    ? format(new Date(response.updatedAt), "MMM d, yyyy 'at' h:mm a")
                    : format(new Date(response.createdAt), "MMM d, yyyy 'at' h:mm a")}
                </span>
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{response.response}</p>
              <div className="mt-2 text-xs text-gray-500">
                Score: {response.score}/100
              </div>
            </div>

            {/* Previous versions */}
            {response.versionHistory && response.versionHistory.length > 0 ? (
              response.versionHistory
                .slice()
                .reverse()
                .map((version, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="outline">
                        Version {response.versionHistory!.length - index}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {format(new Date(version.updatedAt), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">{version.response}</p>
                    {version.score && (
                      <div className="mt-2 text-xs text-gray-500">
                        Score: {version.score}/100
                      </div>
                    )}
                  </div>
                ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">
                No previous versions available
              </p>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => setShowVersionHistory(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
