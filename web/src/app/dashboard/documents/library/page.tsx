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
import { getInterviewPracticeHistory } from "@/lib/jobs.api";
import Link from "next/link";
import { format } from "date-fns";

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

  const totalDocuments = resumes.length + coverLetters.length + interviewResponses.length;
  const activeDocuments =
    resumes.filter((r) => !r.isArchived).length +
    coverLetters.filter((c) => !c.is_archived).length +
    interviewResponses.length;
  const archivedDocuments =
    resumes.filter((r) => r.isArchived).length +
    coverLetters.filter((c) => c.is_archived).length;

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
          {/* Category filter for interview responses */}
          <div className="mb-4">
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
          </div>

          <div className="space-y-4">
            {filteredInterviewResponses.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    No interview responses found
                  </h3>
                  <p className="text-gray-500 mt-1">
                    <Link
                      href="/interview-practice"
                      className="text-blue-600 hover:underline"
                    >
                      Practice interview questions
                    </Link>{" "}
                    to build your response library
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredInterviewResponses.map((ir) => (
                <InterviewResponseCard key={ir.id} response={ir} />
              ))
            )}
          </div>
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
function InterviewResponseCard({ response }: { response: InterviewResponse }) {
  const [expanded, setExpanded] = useState(false);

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

  return (
    <Card className="transition-all hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 flex-1">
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
              </div>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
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
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Link href="/interview-practice">
              <Button variant="ghost" size="sm">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
