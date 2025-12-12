"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  FileText,
  Mail,
  TrendingUp,
  Clock,
  Sparkles,
} from "lucide-react";
import {
  analyzeApplicationQuality,
  ApplicationQualityResponse,
} from "@/lib/ai.api";
import { resumeApi, ResumeSummary } from "@/lib/resume.api";
import { getCoverLettersByUserId } from "@/lib/coverLetter.api";
import { useAuth } from "@/contexts/AuthContext";

interface ApplicationQualityScoreProps {
  jobId: string;
  resumeId?: string;
  coverLetterId?: string;
  onScoreUpdate?: (score: number) => void;
}

export function ApplicationQualityScore({
  jobId,
  resumeId: initialResumeId,
  coverLetterId: initialCoverLetterId,
  onScoreUpdate,
}: ApplicationQualityScoreProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<ApplicationQualityResponse | null>(
    null
  );
  const [cached, setCached] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dropdown state
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [coverLetters, setCoverLetters] = useState<any[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string | undefined>(
    initialResumeId
  );
  const [selectedCoverLetterId, setSelectedCoverLetterId] = useState<
    string | undefined
  >(initialCoverLetterId);
  const [loadingOptions, setLoadingOptions] = useState(true);

  // Load resumes and cover letters
  useEffect(() => {
    const loadOptions = async () => {
      if (!user?.uid) return;

      try {
        setLoadingOptions(true);
        const [resumesData, coverLettersData]: [any, any] = await Promise.all([
          resumeApi.getResumes(),
          getCoverLettersByUserId(user.uid),
        ]);

        console.log("Cover Letters Data:", coverLettersData);
        console.log("Is Array?", Array.isArray(coverLettersData));

        // Handle different response formats
        let coverLettersArray = [];
        if (Array.isArray(coverLettersData)) {
          coverLettersArray = coverLettersData;
        } else if (coverLettersData && typeof coverLettersData === 'object') {
          // Check if it's wrapped in a data property or similar
          const coverLettersObj = coverLettersData as any;
          if (Array.isArray(coverLettersObj.data)) {
            coverLettersArray = coverLettersObj.data;
          } else if (Array.isArray(coverLettersObj.coverLetters)) {
            coverLettersArray = coverLettersObj.coverLetters;
          }
        }

        setResumes(Array.isArray(resumesData) ? resumesData : []);
        setCoverLetters(coverLettersArray);

        console.log("Setting cover letters:", coverLettersArray);

        // Set defaults if not provided
        if (!selectedResumeId && Array.isArray(resumesData) && resumesData.length > 0) {
          const defaultResume = resumesData.find((r) => r.isDefault) || resumesData[0];
          setSelectedResumeId(defaultResume.id);
        }

        // Only auto-select cover letter if one was initially provided
        if (initialCoverLetterId && coverLettersArray.length > 0) {
          const foundLetter = coverLettersArray.find((l: any) => l.id === initialCoverLetterId);
          if (foundLetter) {
            setSelectedCoverLetterId(initialCoverLetterId);
          }
        } else if (!initialCoverLetterId) {
          // If no initial cover letter, default to "none"
          setSelectedCoverLetterId(undefined);
        }
      } catch (err) {
        console.error("Failed to load resumes/cover letters:", err);
      } finally {
        setLoadingOptions(false);
      }
    };

    loadOptions();
  }, [user?.uid]);

  const fetchQualityScore = async (forceRefresh = false) => {
    if (!selectedResumeId) {
      setError("Please select a resume to analyze");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log("Analyzing with:", {
        jobId,
        resumeId: selectedResumeId,
        coverLetterId: selectedCoverLetterId,
        forceRefresh,
      });

      const result = await analyzeApplicationQuality({
        jobId,
        resumeId: selectedResumeId,
        coverLetterId: selectedCoverLetterId || undefined,
        forceRefresh,
      });

      setAnalysis(result.data);
      setCached(result.cached);

      if (onScoreUpdate) {
        const score = result.data.application_quality_score || result.data.applicationQualityScore;
        console.log('ApplicationQualityScore - calling onScoreUpdate with score:', score);
        onScoreUpdate(score);
      }
    } catch (err: any) {
      setError(err.message || "Failed to analyze application quality");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!loadingOptions && selectedResumeId) {
      fetchQualityScore();
    }
  }, [jobId, selectedResumeId, selectedCoverLetterId, loadingOptions]);

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600";
    if (score >= 80) return "text-blue-600";
    if (score >= 70) return "text-yellow-600";
    if (score >= 60) return "text-orange-600";
    return "text-red-600";
  };

  const getScoreGradient = (score: number) => {
    if (score >= 90) return "from-green-500 to-emerald-600";
    if (score >= 80) return "from-blue-500 to-indigo-600";
    if (score >= 70) return "from-yellow-500 to-amber-600";
    if (score >= 60) return "from-orange-500 to-red-500";
    return "from-red-500 to-rose-600";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return "Exceptional";
    if (score >= 80) return "Strong";
    if (score >= 70) return "Good";
    if (score >= 60) return "Moderate";
    return "Needs Improvement";
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<
      string,
      { variant: any; icon: React.ReactNode }
    > = {
      critical: {
        variant: "destructive",
        icon: <XCircle className="h-3 w-3" />,
      },
      high: {
        variant: "destructive",
        icon: <AlertTriangle className="h-3 w-3" />,
      },
      medium: { variant: "default", icon: <AlertTriangle className="h-3 w-3" /> },
      low: { variant: "secondary", icon: <AlertTriangle className="h-3 w-3" /> },
    };

    const config = variants[severity] || variants.medium;

    return (
      <Badge variant={config.variant} className="gap-1">
        {config.icon}
        {severity}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, any> = {
      critical: "destructive",
      high: "destructive",
      medium: "default",
      low: "secondary",
    };

    return (
      <Badge variant={variants[priority] || "default"}>
        {priority} priority
      </Badge>
    );
  };

  if (loading && !analysis) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Analyzing Application Quality...</CardTitle>
          <CardDescription>
            This may take a few moments as we review your materials
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <XCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!analysis) {
    return null;
  }

  const criticalFlags = analysis.qualityFlags.filter(
    (f) => f.severity === "critical"
  );
  const highPriorityRecommendations =
    analysis.improvementRecommendations.filter(
      (r) => r.priority === "critical" || r.priority === "high"
    );

  const meetsMinimumThreshold = analysis.applicationQualityScore >= 70;

  return (
    <div className="space-y-6">
      {/* Document Selection Card */}
      <Card>
        <CardHeader>
          <CardTitle>Select Application Materials</CardTitle>
          <CardDescription>
            Choose which resume and cover letter to analyze
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Resume Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Resume
              </label>
              <Select
                value={selectedResumeId}
                onValueChange={(value) => {
                  setSelectedResumeId(value);
                }}
                disabled={loadingOptions || resumes.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a resume" />
                </SelectTrigger>
                <SelectContent>
                  {resumes.map((resume) => (
                    <SelectItem key={resume.id} value={resume.id}>
                      {resume.name}
                      {resume.isDefault && " (Default)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {resumes.length === 0 && !loadingOptions && (
                <p className="text-xs text-muted-foreground">
                  No resumes found. Create one first.
                </p>
              )}
            </div>

            {/* Cover Letter Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Cover Letter (Optional)
              </label>
              <Select
                value={selectedCoverLetterId || "none"}
                onValueChange={(value) => {
                  setSelectedCoverLetterId(value === "none" ? undefined : value);
                }}
                disabled={loadingOptions}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a cover letter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {Array.isArray(coverLetters) &&
                    coverLetters.map((letter) => (
                      <SelectItem key={letter.id} value={letter.id}>
                        {letter.title || "Untitled Cover Letter"}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Button
              onClick={() => fetchQualityScore(true)}
              disabled={loading || !selectedResumeId}
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Analyze Application
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Overall Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Application Quality Score
              </CardTitle>
              <CardDescription>
                {cached
                  ? "Cached result (refresh for latest)"
                  : "Latest analysis"}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchQualityScore(true)}
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score Display */}
          <div className="flex items-center gap-6">
            <div
              className={`relative flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br ${getScoreGradient(
                analysis.applicationQualityScore
              )} shadow-lg`}
            >
              <div className="absolute inset-2 bg-white rounded-full flex items-center justify-center">
                <div className="text-center">
                  <div
                    className={`text-4xl font-bold ${getScoreColor(
                      analysis.applicationQualityScore
                    )}`}
                  >
                    {analysis.applicationQualityScore}
                  </div>
                  <div className="text-xs text-muted-foreground">/ 100</div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <h3 className="text-2xl font-semibold">
                  {getScoreLabel(analysis.applicationQualityScore)}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {analysis.applicationQualityScore >= 90 &&
                    "Your application is exceptional and ready for submission!"}
                  {analysis.applicationQualityScore >= 80 &&
                    analysis.applicationQualityScore < 90 &&
                    "Strong application with minor improvements possible"}
                  {analysis.applicationQualityScore >= 70 &&
                    analysis.applicationQualityScore < 80 &&
                    "Good application, but some gaps should be addressed"}
                  {analysis.applicationQualityScore >= 60 &&
                    analysis.applicationQualityScore < 70 &&
                    "Moderate application requiring improvements"}
                  {analysis.applicationQualityScore < 60 &&
                    "Significant issues must be addressed before submission"}
                </p>
              </div>

              {!meetsMinimumThreshold && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Below Submission Threshold</AlertTitle>
                  <AlertDescription>
                    Your application score is below the recommended minimum of
                    70. Please address the critical issues before submitting.
                  </AlertDescription>
                </Alert>
              )}

              <div className="text-sm text-muted-foreground">
                <strong>Percentile Ranking:</strong>{" "}
                {analysis.comparisonStats.percentileRanking}th percentile
              </div>
            </div>
          </div>

          {/* Component Scores */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Resume</span>
                </div>
                <span
                  className={`text-sm font-bold ${getScoreColor(
                    analysis.resumeQualityMetrics.score
                  )}`}
                >
                  {analysis.resumeQualityMetrics.score}
                </span>
              </div>
              <Progress value={analysis.resumeQualityMetrics.score} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Cover Letter</span>
                </div>
                <span
                  className={`text-sm font-bold ${getScoreColor(
                    analysis.coverLetterQualityMetrics.score
                  )}`}
                >
                  {analysis.coverLetterQualityMetrics.score}
                </span>
              </div>
              <Progress value={analysis.coverLetterQualityMetrics.score} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Job Alignment</span>
                </div>
                <span
                  className={`text-sm font-bold ${getScoreColor(
                    analysis.alignmentMetrics.score
                  )}`}
                >
                  {analysis.alignmentMetrics.score}
                </span>
              </div>
              <Progress value={analysis.alignmentMetrics.score} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Critical Issues */}
      {criticalFlags.length > 0 && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertTitle>
            {criticalFlags.length} Critical Issue
            {criticalFlags.length > 1 ? "s" : ""} Found
          </AlertTitle>
          <AlertDescription>
            These issues must be fixed before submitting your application.
          </AlertDescription>
        </Alert>
      )}

      {/* Detailed Analysis Accordion */}
      <Accordion type="multiple" className="space-y-4">
        {/* Improvement Recommendations */}
        <AccordionItem value="recommendations">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Improvement Recommendations (
              {analysis.improvementRecommendations.length})
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
              {analysis.improvementRecommendations.map((rec, index) => (
                <Card key={index}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base">{rec.title}</CardTitle>
                      <div className="flex gap-2">
                        {getPriorityBadge(rec.priority)}
                        <Badge variant="outline">
                          <Clock className="h-3 w-3 mr-1" />
                          {rec.estimatedTimeMinutes}m
                        </Badge>
                      </div>
                    </div>
                    <CardDescription>
                      Affects: {rec.affectedDocument} • Impact: {rec.impact}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{rec.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Quality Flags */}
        {analysis.qualityFlags.length > 0 && (
          <AccordionItem value="flags">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Quality Issues ({analysis.qualityFlags.length})
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {analysis.qualityFlags.map((flag, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 border rounded-lg"
                  >
                    <div className="flex-shrink-0">
                      {getSeverityBadge(flag.severity)}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">
                        {flag.description}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Location: {flag.location} • Category: {flag.category}
                      </div>
                      <div className="mt-2 text-sm bg-muted p-2 rounded">
                        <strong>Suggestion:</strong> {flag.suggestion}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Resume Analysis */}
        <AccordionItem value="resume">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Resume Analysis
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Strengths
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.resumeQualityMetrics.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  Weaknesses
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.resumeQualityMetrics.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-2">
                Matched Keywords ({analysis.resumeQualityMetrics.matchedKeywords.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {analysis.resumeQualityMetrics.matchedKeywords.map((kw, i) => (
                  <Badge key={i} variant="secondary">
                    <CheckCircle2 className="h-3 w-3 mr-1 text-green-600" />
                    {kw}
                  </Badge>
                ))}
              </div>
            </div>

            {analysis.resumeQualityMetrics.missingKeywords.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm mb-2">
                  Missing Keywords (
                  {analysis.resumeQualityMetrics.missingKeywords.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {analysis.resumeQualityMetrics.missingKeywords.map(
                    (kw, i) => (
                      <Badge key={i} variant="outline">
                        <XCircle className="h-3 w-3 mr-1 text-red-600" />
                        {kw}
                      </Badge>
                    )
                  )}
                </div>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Cover Letter Analysis */}
        <AccordionItem value="cover-letter">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Cover Letter Analysis
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-2">Tone Assessment</h4>
              <Badge variant="secondary">
                {analysis.coverLetterQualityMetrics.tone}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Strengths
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.coverLetterQualityMetrics.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  Weaknesses
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.coverLetterQualityMetrics.weaknesses.map(
                    (w, i) => (
                      <li key={i}>{w}</li>
                    )
                  )}
                </ul>
              </div>
            </div>

            {analysis.coverLetterQualityMetrics.companyReferences.length >
              0 && (
              <div>
                <h4 className="font-semibold text-sm mb-2">
                  Company-Specific References
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.coverLetterQualityMetrics.companyReferences.map(
                    (ref, i) => (
                      <li key={i}>{ref}</li>
                    )
                  )}
                </ul>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Alignment Analysis */}
        <AccordionItem value="alignment">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Job Alignment Analysis
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-2">
                Consistency Check
              </h4>
              <p className="text-sm">
                {analysis.alignmentMetrics.consistencyCheck}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Requirements Addressed (
                  {analysis.alignmentMetrics.requirementsAddressed.length})
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.alignmentMetrics.requirementsAddressed.map(
                    (req, i) => (
                      <li key={i}>{req}</li>
                    )
                  )}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  Requirements Missing (
                  {analysis.alignmentMetrics.requirementsMissing.length})
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {analysis.alignmentMetrics.requirementsMissing.map(
                    (req, i) => (
                      <li key={i}>{req}</li>
                    )
                  )}
                </ul>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
