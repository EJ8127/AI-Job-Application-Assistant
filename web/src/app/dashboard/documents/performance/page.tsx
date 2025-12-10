'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  TrendingUp,
  FileText,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  MessageSquare,
  Briefcase,
  CheckCircle2,
  Award,
  BarChart3,
  Mail,
  GitCompare,
  Sparkles,
  Lightbulb,
  AlertCircle,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';

interface DocumentStats {
  id: string;
  name: string;
  totalApplications: number;
  responses: number;
  interviews: number;
  offers: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
}

interface ResumeStats {
  resumeId: string;
  resumeName: string;
  totalApplications: number;
  responses: number;
  interviews: number;
  offers: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
}

interface CoverLetterStats {
  coverLetterId: string;
  coverLetterName: string;
  totalApplications: number;
  responses: number;
  interviews: number;
  offers: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
}

interface PerformanceData {
  resumeStats: ResumeStats[];
  allResumes: ResumeStats[];
  overall: {
    totalApplications: number;
    responses: number;
    interviews: number;
    offers: number;
    responseRate: number;
    interviewRate: number;
    offerRate: number;
  };
  unlinkedJobsCount: number;
}

interface CoverLetterPerformanceData {
  coverLetterStats: CoverLetterStats[];
  allCoverLetters: CoverLetterStats[];
  overall: {
    totalApplications: number;
    responses: number;
    interviews: number;
    offers: number;
    responseRate: number;
    interviewRate: number;
    offerRate: number;
  };
  unlinkedJobsCount: number;
}

interface AIInsight {
  finding: string;
  recommendation: string;
  impact: 'high' | 'medium' | 'low';
}

interface AIInsightsData {
  insights: {
    summary: string;
    resumeInsights: AIInsight[];
    coverLetterInsights: AIInsight[];
    successFactors: string[];
    improvementAreas: string[];
  } | null;
  message?: string;
  analyzedResumes: number;
  analyzedCoverLetters: number;
}

const MIN_APPLICATIONS = 10;

export default function DocumentPerformancePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [coverLetterData, setCoverLetterData] = useState<CoverLetterPerformanceData | null>(null);
  const [activeTab, setActiveTab] = useState<'resumes' | 'coverLetters'>('resumes');

  const [showComparison, setShowComparison] = useState(false);
  const [compareDoc1, setCompareDoc1] = useState<string>('');
  const [compareDoc2, setCompareDoc2] = useState<string>('');

  const [aiInsights, setAiInsights] = useState<AIInsightsData | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [showInsights, setShowInsights] = useState(false);

  useEffect(() => {
    if (user) {
      fetchPerformanceData();
    }
  }, [user]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const [resumeData, clData] = await Promise.all([
        apiClient.fetch<PerformanceData>('/resumes/stats/performance'),
        apiClient.fetch<{ success: boolean; data: CoverLetterPerformanceData }>('/cover-letters/stats/performance'),
      ]);
      setPerformanceData(resumeData);
      setCoverLetterData(clData.data);
    } catch (err: any) {
      console.error('Error fetching performance data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAIInsights = async () => {
    try {
      setInsightsLoading(true);
      const data = await apiClient.fetch<AIInsightsData>('/resumes/stats/insights');
      setAiInsights(data);
      setShowInsights(true);
    } catch (err: any) {
      console.error('Error fetching AI insights:', err);
    } finally {
      setInsightsLoading(false);
    }
  };

  const getCurrentDocuments = (): DocumentStats[] => {
    if (activeTab === 'resumes') {
      return (performanceData?.allResumes || []).map(r => ({
        id: r.resumeId,
        name: r.resumeName,
        totalApplications: r.totalApplications,
        responses: r.responses,
        interviews: r.interviews,
        offers: r.offers,
        responseRate: r.responseRate,
        interviewRate: r.interviewRate,
        offerRate: r.offerRate,
      }));
    } else {
      return (coverLetterData?.allCoverLetters || []).map(c => ({
        id: c.coverLetterId,
        name: c.coverLetterName,
        totalApplications: c.totalApplications,
        responses: c.responses,
        interviews: c.interviews,
        offers: c.offers,
        responseRate: c.responseRate,
        interviewRate: c.interviewRate,
        offerRate: c.offerRate,
      }));
    }
  };

  const getDocumentsWithData = (): DocumentStats[] => {
    if (activeTab === 'resumes') {
      return (performanceData?.resumeStats || []).map(r => ({
        id: r.resumeId,
        name: r.resumeName,
        totalApplications: r.totalApplications,
        responses: r.responses,
        interviews: r.interviews,
        offers: r.offers,
        responseRate: r.responseRate,
        interviewRate: r.interviewRate,
        offerRate: r.offerRate,
      }));
    } else {
      return (coverLetterData?.coverLetterStats || []).map(c => ({
        id: c.coverLetterId,
        name: c.coverLetterName,
        totalApplications: c.totalApplications,
        responses: c.responses,
        interviews: c.interviews,
        offers: c.offers,
        responseRate: c.responseRate,
        interviewRate: c.interviewRate,
        offerRate: c.offerRate,
      }));
    }
  };

  const getOverallStats = () => {
    return activeTab === 'resumes' ? performanceData?.overall : coverLetterData?.overall;
  };

  const getUnlinkedCount = () => {
    return activeTab === 'resumes'
      ? performanceData?.unlinkedJobsCount || 0
      : coverLetterData?.unlinkedJobsCount || 0;
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab as 'resumes' | 'coverLetters');
    setShowComparison(false);
    setCompareDoc1('');
    setCompareDoc2('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const overall = getOverallStats();
  const totalApplications = overall?.totalApplications || 0;
  const hasEnoughData = totalApplications >= MIN_APPLICATIONS;
  const documentsWithData = getDocumentsWithData();
  const allDocuments = getCurrentDocuments();
  const unlinkedCount = getUnlinkedCount();

  const bestDocument = documentsWithData.length > 1
    ? documentsWithData.reduce((best, current) => {
        if (current.offerRate > best.offerRate) return current;
        if (current.offerRate < best.offerRate) return best;
        if (current.interviewRate > best.interviewRate) return current;
        return best;
      })
    : null;

  const doc1 = allDocuments.find(d => d.id === compareDoc1);
  const doc2 = allDocuments.find(d => d.id === compareDoc2);

  const docTypeLabel = activeTab === 'resumes' ? 'Resume' : 'Cover Letter';
  const docTypeLabelPlural = activeTab === 'resumes' ? 'resumes' : 'cover letters';

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <TrendingUp className="h-8 w-8 text-[#3bafba]" />
          Document Performance
        </h1>
        <p className="text-gray-600 mt-1">
          See how your documents perform across job applications
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="resumes" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Resumes
          </TabsTrigger>
          <TabsTrigger value="coverLetters" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Cover Letters
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <Briefcase className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{totalApplications}</p>
                    <p className="text-sm text-gray-500">Applications Tracked</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 rounded-lg">
                    <MessageSquare className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{overall?.responseRate || 0}%</p>
                    <p className="text-sm text-gray-500">Response Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-100 rounded-lg">
                    <CheckCircle2 className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{overall?.interviewRate || 0}%</p>
                    <p className="text-sm text-gray-500">Interview Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-yellow-100 rounded-lg">
                    <Award className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{overall?.offerRate || 0}%</p>
                    <p className="text-sm text-gray-500">Offer Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {!hasEnoughData && (
            <Card className="border-dashed border-2 border-[#3bafba]/30 bg-[#E0F7F7]/20">
              <CardContent className="py-8">
                <div className="text-center max-w-2xl mx-auto">
                  <BarChart3 className="h-12 w-12 text-[#3bafba] mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {totalApplications === 0
                      ? `Start Tracking Your ${docTypeLabel} Performance`
                      : `${MIN_APPLICATIONS - totalApplications} More Applications Needed`
                    }
                  </h3>
                  <p className="text-gray-600 mb-6">
                    {totalApplications === 0
                      ? `When you add a job, select which ${docTypeLabel.toLowerCase()} you used. As you update job statuses, you'll see how each ${docTypeLabel.toLowerCase()} performs.`
                      : `You have ${totalApplications} application${totalApplications === 1 ? '' : 's'} tracked. Performance insights require at least ${MIN_APPLICATIONS} applications for meaningful data.`
                    }
                  </p>
                  {totalApplications === 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left mb-6">
                      <div className="p-4 bg-white rounded-lg border">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-full bg-[#3bafba] text-white flex items-center justify-center text-sm font-medium">1</div>
                          <span className="font-medium">Add a Job</span>
                        </div>
                        <p className="text-sm text-gray-500">Go to Jobs and add a new application</p>
                      </div>
                      <div className="p-4 bg-white rounded-lg border">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-full bg-[#3bafba] text-white flex items-center justify-center text-sm font-medium">2</div>
                          <span className="font-medium">Select {docTypeLabel}</span>
                        </div>
                        <p className="text-sm text-gray-500">Choose which {docTypeLabel.toLowerCase()} you used for that application</p>
                      </div>
                      <div className="p-4 bg-white rounded-lg border">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-full bg-[#3bafba] text-white flex items-center justify-center text-sm font-medium">3</div>
                          <span className="font-medium">Track Results</span>
                        </div>
                        <p className="text-sm text-gray-500">Update job status as you hear back</p>
                      </div>
                    </div>
                  )}
                  {totalApplications > 0 && (
                    <div className="w-full max-w-md mx-auto">
                      <div className="flex justify-between text-sm text-gray-500 mb-2">
                        <span>{totalApplications} applications</span>
                        <span>{MIN_APPLICATIONS} required</span>
                      </div>
                      <Progress value={(totalApplications / MIN_APPLICATIONS) * 100} className="h-2" />
                    </div>
                  )}
                  {unlinkedCount > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        <strong>Tip:</strong> You have {unlinkedCount} jobs without a {docTypeLabel.toLowerCase()} linked.
                        Edit those jobs to add the {docTypeLabel.toLowerCase()} you used!
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {hasEnoughData && (
            <>
              {allDocuments.length >= 2 && (
                <div className="flex justify-end">
                  <Button
                    variant={showComparison ? "default" : "outline"}
                    onClick={() => setShowComparison(!showComparison)}
                    className="flex items-center gap-2"
                  >
                    <GitCompare className="h-4 w-4" />
                    {showComparison ? 'Hide Comparison' : `Compare ${docTypeLabel}s`}
                  </Button>
                </div>
              )}

              {showComparison && allDocuments.length >= 2 && (
                <Card className="border-[#3bafba]/30 bg-gradient-to-r from-[#E0F7F7]/30 to-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <GitCompare className="h-5 w-5 text-[#3bafba]" />
                      Compare {docTypeLabel}s
                    </CardTitle>
                    <CardDescription>
                      Select two {docTypeLabelPlural} to compare their performance
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">First {docTypeLabel}</label>
                        <Select value={compareDoc1} onValueChange={setCompareDoc1}>
                          <SelectTrigger>
                            <SelectValue placeholder={`Select ${docTypeLabel.toLowerCase()}...`} />
                          </SelectTrigger>
                          <SelectContent>
                            {allDocuments
                              .filter(d => d.id !== compareDoc2)
                              .map((d) => (
                                <SelectItem key={d.id} value={d.id}>
                                  {d.name} {d.totalApplications > 0 ? `(${d.totalApplications} apps)` : '(no data)'}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Second {docTypeLabel}</label>
                        <Select value={compareDoc2} onValueChange={setCompareDoc2}>
                          <SelectTrigger>
                            <SelectValue placeholder={`Select ${docTypeLabel.toLowerCase()}...`} />
                          </SelectTrigger>
                          <SelectContent>
                            {allDocuments
                              .filter(d => d.id !== compareDoc1)
                              .map((d) => (
                                <SelectItem key={d.id} value={d.id}>
                                  {d.name} {d.totalApplications > 0 ? `(${d.totalApplications} apps)` : '(no data)'}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {doc1 && doc2 && (
                      <div className="mt-6 pt-6 border-t space-y-3">
                        {/* Header row with names */}
                        <div className="grid grid-cols-[1fr_80px_1fr] gap-4 items-center">
                          <h4 className="font-semibold text-gray-900 text-center truncate" title={doc1.name}>
                            {doc1.name}
                          </h4>
                          <div className="flex justify-center">
                            <div className="w-10 h-10 rounded-full bg-[#3bafba] text-white flex items-center justify-center font-bold text-sm">
                              VS
                            </div>
                          </div>
                          <h4 className="font-semibold text-gray-900 text-center truncate" title={doc2.name}>
                            {doc2.name}
                          </h4>
                        </div>

                        {/* Applications row */}
                        <div className="grid grid-cols-[1fr_80px_1fr] gap-4 items-center">
                          <div className="text-center py-2">
                            <p className="text-2xl font-bold text-gray-900">{doc1.totalApplications}</p>
                            <p className="text-xs text-gray-500">Applications</p>
                          </div>
                          <div className="text-center text-xs text-gray-400">—</div>
                          <div className="text-center py-2">
                            <p className="text-2xl font-bold text-gray-900">{doc2.totalApplications}</p>
                            <p className="text-xs text-gray-500">Applications</p>
                          </div>
                        </div>

                        {/* Response Rate row */}
                        <div className="grid grid-cols-[1fr_80px_1fr] gap-4 items-center">
                          <div className={`p-3 rounded-lg text-center ${doc1.responseRate > doc2.responseRate ? 'bg-green-100' : doc1.responseRate < doc2.responseRate ? 'bg-red-50' : 'bg-gray-100'}`}>
                            <p className="text-2xl font-bold">{doc1.responseRate}%</p>
                            <p className="text-xs text-gray-500">Response Rate</p>
                          </div>
                          <div className="flex justify-center">
                            {doc1.responseRate !== doc2.responseRate ? (
                              <div className="flex items-center gap-1 text-sm">
                                {doc1.responseRate > doc2.responseRate ? (
                                  <>
                                    <ArrowDownRight className="h-4 w-4 text-red-500" />
                                    <span className="text-red-500">{doc2.responseRate - doc1.responseRate}%</span>
                                  </>
                                ) : (
                                  <>
                                    <ArrowUpRight className="h-4 w-4 text-green-500" />
                                    <span className="text-green-500">+{doc2.responseRate - doc1.responseRate}%</span>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">=</span>
                            )}
                          </div>
                          <div className={`p-3 rounded-lg text-center ${doc2.responseRate > doc1.responseRate ? 'bg-green-100' : doc2.responseRate < doc1.responseRate ? 'bg-red-50' : 'bg-gray-100'}`}>
                            <p className="text-2xl font-bold">{doc2.responseRate}%</p>
                            <p className="text-xs text-gray-500">Response Rate</p>
                          </div>
                        </div>

                        {/* Interview Rate row */}
                        <div className="grid grid-cols-[1fr_80px_1fr] gap-4 items-center">
                          <div className={`p-3 rounded-lg text-center ${doc1.interviewRate > doc2.interviewRate ? 'bg-green-100' : doc1.interviewRate < doc2.interviewRate ? 'bg-red-50' : 'bg-gray-100'}`}>
                            <p className="text-2xl font-bold">{doc1.interviewRate}%</p>
                            <p className="text-xs text-gray-500">Interview Rate</p>
                          </div>
                          <div className="flex justify-center">
                            {doc1.interviewRate !== doc2.interviewRate ? (
                              <div className="flex items-center gap-1 text-sm">
                                {doc1.interviewRate > doc2.interviewRate ? (
                                  <>
                                    <ArrowDownRight className="h-4 w-4 text-red-500" />
                                    <span className="text-red-500">{doc2.interviewRate - doc1.interviewRate}%</span>
                                  </>
                                ) : (
                                  <>
                                    <ArrowUpRight className="h-4 w-4 text-green-500" />
                                    <span className="text-green-500">+{doc2.interviewRate - doc1.interviewRate}%</span>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">=</span>
                            )}
                          </div>
                          <div className={`p-3 rounded-lg text-center ${doc2.interviewRate > doc1.interviewRate ? 'bg-green-100' : doc2.interviewRate < doc1.interviewRate ? 'bg-red-50' : 'bg-gray-100'}`}>
                            <p className="text-2xl font-bold">{doc2.interviewRate}%</p>
                            <p className="text-xs text-gray-500">Interview Rate</p>
                          </div>
                        </div>

                        {/* Offer Rate row */}
                        <div className="grid grid-cols-[1fr_80px_1fr] gap-4 items-center">
                          <div className={`p-3 rounded-lg text-center ${doc1.offerRate > doc2.offerRate ? 'bg-green-100' : doc1.offerRate < doc2.offerRate ? 'bg-red-50' : 'bg-gray-100'}`}>
                            <p className="text-2xl font-bold">{doc1.offerRate}%</p>
                            <p className="text-xs text-gray-500">Offer Rate</p>
                          </div>
                          <div className="flex justify-center">
                            {doc1.offerRate !== doc2.offerRate ? (
                              <div className="flex items-center gap-1 text-sm">
                                {doc1.offerRate > doc2.offerRate ? (
                                  <>
                                    <ArrowDownRight className="h-4 w-4 text-red-500" />
                                    <span className="text-red-500">{doc2.offerRate - doc1.offerRate}%</span>
                                  </>
                                ) : (
                                  <>
                                    <ArrowUpRight className="h-4 w-4 text-green-500" />
                                    <span className="text-green-500">+{doc2.offerRate - doc1.offerRate}%</span>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">=</span>
                            )}
                          </div>
                          <div className={`p-3 rounded-lg text-center ${doc2.offerRate > doc1.offerRate ? 'bg-green-100' : doc2.offerRate < doc1.offerRate ? 'bg-red-50' : 'bg-gray-100'}`}>
                            <p className="text-2xl font-bold">{doc2.offerRate}%</p>
                            <p className="text-xs text-gray-500">Offer Rate</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {(!compareDoc1 || !compareDoc2) && (
                      <div className="text-center py-8 text-gray-500">
                        Select two {docTypeLabelPlural} above to compare their performance
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">{docTypeLabel} Performance</h2>
                  {unlinkedCount > 0 && (
                    <Badge variant="outline" className="text-yellow-700 border-yellow-300 bg-yellow-50">
                      {unlinkedCount} jobs without {docTypeLabel.toLowerCase()} linked
                    </Badge>
                  )}
                </div>

                {documentsWithData.length === 0 ? (
                  <Card>
                    <CardContent className="py-8 text-center">
                      {activeTab === 'resumes' ? (
                        <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      ) : (
                        <Mail className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      )}
                      <p className="text-gray-500">No {docTypeLabelPlural} have been linked to jobs yet</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {documentsWithData.map((doc) => (
                      <Card
                        key={doc.id}
                        className={bestDocument?.id === doc.id ? 'border-green-300 bg-green-50/30' : ''}
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg flex items-center gap-2">
                              {activeTab === 'resumes' ? (
                                <FileText className="h-5 w-5 text-[#3bafba]" />
                              ) : (
                                <Mail className="h-5 w-5 text-[#3bafba]" />
                              )}
                              <span className="truncate max-w-[200px]">{doc.name}</span>
                            </CardTitle>
                            {bestDocument?.id === doc.id && (
                              <Badge className="bg-green-100 text-green-800">
                                <Award className="h-3 w-3 mr-1" />
                                Top Performer
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-4 gap-4 mb-4">
                            <div className="text-center">
                              <p className="text-2xl font-bold text-gray-900">{doc.totalApplications}</p>
                              <p className="text-xs text-gray-500">Applications</p>
                            </div>
                            <div className="text-center">
                              <p className="text-2xl font-bold text-blue-600">{doc.responseRate}%</p>
                              <p className="text-xs text-gray-500">Responses</p>
                            </div>
                            <div className="text-center">
                              <p className="text-2xl font-bold text-purple-600">{doc.interviewRate}%</p>
                              <p className="text-xs text-gray-500">Interviews</p>
                            </div>
                            <div className="text-center">
                              <p className="text-2xl font-bold text-green-600">{doc.offerRate}%</p>
                              <p className="text-xs text-gray-500">Offers</p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500 w-20">Responses</span>
                              <Progress value={doc.responseRate} className="flex-1 h-2" />
                              <span className="text-xs text-gray-500 w-12 text-right">{doc.responses}/{doc.totalApplications}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500 w-20">Interviews</span>
                              <Progress value={doc.interviewRate} className="flex-1 h-2" />
                              <span className="text-xs text-gray-500 w-12 text-right">{doc.interviews}/{doc.totalApplications}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500 w-20">Offers</span>
                              <Progress value={doc.offerRate} className="flex-1 h-2" />
                              <span className="text-xs text-gray-500 w-12 text-right">{doc.offers}/{doc.totalApplications}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {documentsWithData.length >= 2 && bestDocument && (
                <Card className="bg-gradient-to-r from-[#E0F7F7] to-white border-[#3bafba]/20">
                  <CardContent className="py-4">
                    <div className="flex items-center gap-3">
                      <TrendingUp className="h-5 w-5 text-[#3bafba]" />
                      <div>
                        <p className="font-medium text-gray-900">
                          Comparing {documentsWithData.length} {docTypeLabelPlural}
                        </p>
                        <p className="text-sm text-gray-600">
                          <strong>{bestDocument.name}</strong> has the best performance with {bestDocument.offerRate}% offer rate and {bestDocument.interviewRate}% interview rate
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-[#3bafba]" />
                    AI-Powered Insights
                  </h2>
                  <Button
                    variant={showInsights ? "outline" : "default"}
                    onClick={fetchAIInsights}
                    disabled={insightsLoading}
                    className="flex items-center gap-2"
                  >
                    {insightsLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : aiInsights ? (
                      <>
                        <RefreshCw className="h-4 w-4" />
                        Refresh Insights
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Get AI Insights
                      </>
                    )}
                  </Button>
                </div>

                {showInsights && aiInsights && (
                  <div className="space-y-4">
                    {aiInsights.message && !aiInsights.insights ? (
                      <Card className="border-dashed border-2 border-gray-300">
                        <CardContent className="py-6 text-center">
                          <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                          <p className="text-gray-600">{aiInsights.message}</p>
                        </CardContent>
                      </Card>
                    ) : aiInsights.insights && (
                      <>
                        <Card className="bg-gradient-to-r from-purple-50 to-white border-purple-200">
                          <CardContent className="py-4">
                            <p className="text-gray-700">{aiInsights.insights.summary}</p>
                          </CardContent>
                        </Card>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Card>
                            <CardHeader className="pb-2">
                              <CardTitle className="text-lg flex items-center gap-2 text-green-700">
                                <CheckCircle className="h-5 w-5" />
                                What&apos;s Working
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <ul className="space-y-2">
                                {aiInsights.insights.successFactors.map((factor, i) => (
                                  <li key={i} className="flex items-start gap-2 text-sm">
                                    <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                    <span>{factor}</span>
                                  </li>
                                ))}
                              </ul>
                            </CardContent>
                          </Card>

                          <Card>
                            <CardHeader className="pb-2">
                              <CardTitle className="text-lg flex items-center gap-2 text-orange-700">
                                <Lightbulb className="h-5 w-5" />
                                Areas to Improve
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <ul className="space-y-2">
                                {aiInsights.insights.improvementAreas.map((area, i) => (
                                  <li key={i} className="flex items-start gap-2 text-sm">
                                    <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                    <span>{area}</span>
                                  </li>
                                ))}
                              </ul>
                            </CardContent>
                          </Card>
                        </div>

                        {aiInsights.insights.resumeInsights.length > 0 && (
                          <Card>
                            <CardHeader className="pb-2">
                              <CardTitle className="text-lg flex items-center gap-2">
                                <FileText className="h-5 w-5 text-[#3bafba]" />
                                Resume Insights
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-4">
                                {aiInsights.insights.resumeInsights.map((insight, i) => (
                                  <div key={i} className="border-l-4 pl-4 py-2" style={{
                                    borderColor: insight.impact === 'high' ? '#ef4444' : insight.impact === 'medium' ? '#f59e0b' : '#22c55e'
                                  }}>
                                    <div className="flex items-center gap-2 mb-1">
                                      <Badge variant="outline" className={
                                        insight.impact === 'high' ? 'border-red-300 text-red-700' :
                                        insight.impact === 'medium' ? 'border-yellow-300 text-yellow-700' :
                                        'border-green-300 text-green-700'
                                      }>
                                        {insight.impact} impact
                                      </Badge>
                                    </div>
                                    <p className="font-medium text-gray-900">{insight.finding}</p>
                                    <p className="text-sm text-gray-600 mt-1">{insight.recommendation}</p>
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        )}

                        {aiInsights.insights.coverLetterInsights.length > 0 && (
                          <Card>
                            <CardHeader className="pb-2">
                              <CardTitle className="text-lg flex items-center gap-2">
                                <Mail className="h-5 w-5 text-[#3bafba]" />
                                Cover Letter Insights
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-4">
                                {aiInsights.insights.coverLetterInsights.map((insight, i) => (
                                  <div key={i} className="border-l-4 pl-4 py-2" style={{
                                    borderColor: insight.impact === 'high' ? '#ef4444' : insight.impact === 'medium' ? '#f59e0b' : '#22c55e'
                                  }}>
                                    <div className="flex items-center gap-2 mb-1">
                                      <Badge variant="outline" className={
                                        insight.impact === 'high' ? 'border-red-300 text-red-700' :
                                        insight.impact === 'medium' ? 'border-yellow-300 text-yellow-700' :
                                        'border-green-300 text-green-700'
                                      }>
                                        {insight.impact} impact
                                      </Badge>
                                    </div>
                                    <p className="font-medium text-gray-900">{insight.finding}</p>
                                    <p className="text-sm text-gray-600 mt-1">{insight.recommendation}</p>
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </>
                    )}
                  </div>
                )}

                {!showInsights && !insightsLoading && (
                  <Card className="border-dashed border-2 border-[#3bafba]/30 bg-[#E0F7F7]/10">
                    <CardContent className="py-6">
                      <div className="text-center">
                        <Sparkles className="h-10 w-10 text-[#3bafba] mx-auto mb-3" />
                        <h3 className="font-semibold text-gray-900 mb-2">Get AI-Powered Insights</h3>
                        <p className="text-sm text-gray-600 max-w-md mx-auto mb-4">
                          Our AI will analyze your document performance data to identify patterns,
                          success factors, and actionable recommendations to improve your job search.
                        </p>
                        <Button onClick={fetchAIInsights} className="flex items-center gap-2 mx-auto">
                          <Sparkles className="h-4 w-4" />
                          Analyze My Documents
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
