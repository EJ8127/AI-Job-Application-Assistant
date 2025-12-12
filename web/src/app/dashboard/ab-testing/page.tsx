'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  FlaskConical,
  Plus,
  Play,
  Pause,
  Trophy,
  BarChart3,
  FileText,
  Mail,
  Target,
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Loader2,
  MoreVertical,
  Trash2,
  Eye,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { resumeApi } from '@/lib/resume.api';
import { getCoverLettersByUserId } from '@/lib/coverLetter.api';

interface ABTest {
  id: string;
  name: string;
  description: string | null;
  testType: 'resume' | 'cover_letter' | 'both';
  status: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
  startDate: string | null;
  endDate: string | null;
  minSampleSize: number;
  confidenceLevel: number;
  winningVariantId: string | null;
  createdAt: string;
  variants: ABTestVariant[];
  stats?: VariantStats[];
  statisticalSignificance?: StatisticalSignificance;
}

interface ABTestVariant {
  id: string;
  name: string;
  description: string | null;
  resumeId: string | null;
  coverLetterId: string | null;
  isControl: boolean;
  weight: number;
  results: ABTestResult[];
}

interface ABTestResult {
  id: string;
  jobId: string;
  applicationDate: string;
  responseReceived: boolean;
  responseDate: string | null;
  responseType: string | null;
  daysToResponse: number | null;
  interviewInvite: boolean;
  offerReceived: boolean;
}

interface VariantStats {
  variantId: string;
  variantName: string;
  isControl: boolean;
  totalApplications: number;
  responsesReceived: number;
  interviewInvites: number;
  offersReceived: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  avgDaysToResponse: number;
}

interface StatisticalSignificance {
  isSignificant: boolean;
  confidenceLevel: number;
  zScore?: number;
  pValue?: number;
  controlResponseRate?: number;
  treatmentResponseRate?: number;
  improvement?: number;
  sampleSizeReached: boolean;
  message: string;
}

export default function ABTestingDashboard() {
  const { user } = useAuth();
  const [tests, setTests] = useState<ABTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedTest, setSelectedTest] = useState<ABTest | null>(null);
  const [resumes, setResumes] = useState<any[]>([]);
  const [coverLetters, setCoverLetters] = useState<any[]>([]);

  // Form state for creating new test
  const [newTest, setNewTest] = useState({
    name: '',
    description: '',
    testType: 'resume' as 'resume' | 'cover_letter' | 'both',
    minSampleSize: 10,
    variants: [
      { name: 'Control (A)', resumeId: '', coverLetterId: '', isControl: true },
      { name: 'Variant (B)', resumeId: '', coverLetterId: '', isControl: false },
    ],
  });

  useEffect(() => {
    if (user) {
      fetchTests();
      fetchDocuments();
    }
  }, [user]);

  const fetchTests = async () => {
    try {
      setLoading(true);
      const data = await apiClient.fetch<ABTest[]>('/ab-tests');
      setTests(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Error fetching tests:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      const resumeData = await resumeApi.getResumes();
      setResumes(Array.isArray(resumeData) ? resumeData : []);

      if (user?.uid) {
        try {
          const coverLetterResponse = await getCoverLettersByUserId(user.uid) as any[] | { data: any[] };
          // API returns { success: true, data: [...] } or possibly just an array
          let coverLetterData: any[] = [];
          if (Array.isArray(coverLetterResponse)) {
            coverLetterData = coverLetterResponse;
          } else if (coverLetterResponse?.data && Array.isArray(coverLetterResponse.data)) {
            coverLetterData = coverLetterResponse.data;
          }
          setCoverLetters(coverLetterData);
        } catch (clErr) {
          console.error('Error fetching cover letters:', clErr);
          setCoverLetters([]);
        }
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  const handleCreateTest = async () => {
    try {
      await apiClient.fetch('/ab-tests', {
        method: 'POST',
        body: JSON.stringify(newTest),
      });

      setShowCreateDialog(false);
      setNewTest({
        name: '',
        description: '',
        testType: 'resume',
        minSampleSize: 10,
        variants: [
          { name: 'Control (A)', resumeId: '', coverLetterId: '', isControl: true },
          { name: 'Variant (B)', resumeId: '', coverLetterId: '', isControl: false },
        ],
      });
      fetchTests();
    } catch (err: any) {
      console.error('Error creating test:', err);
      alert('Failed to create test: ' + err.message);
    }
  };

  const handleUpdateTestStatus = async (testId: string, status: string) => {
    try {
      await apiClient.fetch(`/ab-tests/${testId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      fetchTests();
    } catch (err: any) {
      console.error('Error updating test:', err);
      alert('Failed to update test: ' + err.message);
    }
  };

  const handleDeleteTest = async (testId: string) => {
    if (!confirm('Are you sure you want to delete this test?')) return;

    try {
      await apiClient.fetch(`/ab-tests/${testId}`, {
        method: 'DELETE',
      });
      fetchTests();
    } catch (err: any) {
      console.error('Error deleting test:', err);
      alert('Failed to delete test: ' + err.message);
    }
  };

  const handleDeclareWinner = async (testId: string, variantId: string) => {
    try {
      await apiClient.fetch(`/ab-tests/${testId}/variants/${variantId}/declare-winner`, {
        method: 'POST',
      });
      fetchTests();
      setSelectedTest(null);
    } catch (err: any) {
      console.error('Error declaring winner:', err);
      alert('Failed to declare winner: ' + err.message);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const activeTests = tests.filter(t => t.status === 'active');
  const completedTests = tests.filter(t => t.status === 'completed');
  const draftTests = tests.filter(t => t.status === 'draft');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <FlaskConical className="h-8 w-8 text-purple-600" />
            A/B Testing Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Test different resume and cover letter versions to optimize your response rates
          </p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Test
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New A/B Test</DialogTitle>
              <DialogDescription>
                Set up a new test to compare different versions of your application materials
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Test Name</Label>
                <Input
                  placeholder="e.g., Resume Format Test - Tech Companies"
                  value={newTest.name}
                  onChange={(e) => setNewTest({ ...newTest, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Textarea
                  placeholder="Describe what you're testing..."
                  value={newTest.description}
                  onChange={(e) => setNewTest({ ...newTest, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Test Type</Label>
                <Select
                  value={newTest.testType}
                  onValueChange={(value: 'resume' | 'cover_letter' | 'both') =>
                    setNewTest({ ...newTest, testType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="resume">Resume Only</SelectItem>
                    <SelectItem value="cover_letter">Cover Letter Only</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Minimum Sample Size (per variant)</Label>
                <Input
                  type="number"
                  min={5}
                  value={newTest.minSampleSize}
                  onChange={(e) => setNewTest({ ...newTest, minSampleSize: parseInt(e.target.value) || 10 })}
                />
              </div>

              {/* Variant Configuration */}
              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium">Configure Variants</h4>
                {newTest.variants.map((variant, index) => (
                  <div key={index} className="p-4 border rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <Input
                        value={variant.name}
                        onChange={(e) => {
                          const updated = [...newTest.variants];
                          updated[index].name = e.target.value;
                          setNewTest({ ...newTest, variants: updated });
                        }}
                        className="w-48"
                      />
                      {variant.isControl && (
                        <Badge variant="secondary">Control</Badge>
                      )}
                    </div>
                    {(newTest.testType === 'resume' || newTest.testType === 'both') && (
                      <div>
                        <Label className="text-sm">Resume</Label>
                        <Select
                          value={variant.resumeId}
                          onValueChange={(value) => {
                            const updated = [...newTest.variants];
                            updated[index].resumeId = value;
                            setNewTest({ ...newTest, variants: updated });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a resume" />
                          </SelectTrigger>
                          <SelectContent>
                            {(resumes || []).map((resume) => (
                              <SelectItem key={resume.id} value={resume.id}>
                                {resume.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {(newTest.testType === 'cover_letter' || newTest.testType === 'both') && (
                      <div>
                        <Label className="text-sm">Cover Letter</Label>
                        <Select
                          value={variant.coverLetterId}
                          onValueChange={(value) => {
                            const updated = [...newTest.variants];
                            updated[index].coverLetterId = value;
                            setNewTest({ ...newTest, variants: updated });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a cover letter" />
                          </SelectTrigger>
                          <SelectContent>
                            {(coverLetters || []).map((cl) => (
                              <SelectItem key={cl.id} value={cl.id}>
                                {cl.title || cl.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateTest} disabled={!newTest.name}>
                Create Test
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <FlaskConical className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{tests.length}</p>
                <p className="text-sm text-gray-500">Total Tests</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <Play className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeTests.length}</p>
                <p className="text-sm text-gray-500">Active Tests</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Trophy className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completedTests.length}</p>
                <p className="text-sm text-gray-500">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gray-100 rounded-lg">
                <Target className="h-6 w-6 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {tests.reduce((acc, t) => acc + (t.variants?.reduce((a, v) => a + (v.results?.length || 0), 0) || 0), 0)}
                </p>
                <p className="text-sm text-gray-500">Total Applications</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tests List */}
      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({activeTests.length})</TabsTrigger>
          <TabsTrigger value="draft">Draft ({draftTests.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedTests.length})</TabsTrigger>
          <TabsTrigger value="all">All Tests ({tests.length})</TabsTrigger>
        </TabsList>

        {['active', 'draft', 'completed', 'all'].map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-6">
            <div className="space-y-4">
              {(tab === 'all' ? tests : tests.filter(t => t.status === tab)).length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <FlaskConical className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900">No {tab} tests</h3>
                    <p className="text-gray-500 mt-1">
                      {tab === 'all' ? 'Create your first A/B test to get started' : `No tests with ${tab} status`}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                (tab === 'all' ? tests : tests.filter(t => t.status === tab)).map((test) => (
                  <TestCard
                    key={test.id}
                    test={test}
                    onView={() => setSelectedTest(test)}
                    onStart={() => handleUpdateTestStatus(test.id, 'active')}
                    onPause={() => handleUpdateTestStatus(test.id, 'paused')}
                    onDelete={() => handleDeleteTest(test.id)}
                  />
                ))
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Test Detail Dialog */}
      {selectedTest && (
        <Dialog open={!!selectedTest} onOpenChange={() => setSelectedTest(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <FlaskConical className="h-5 w-5" />
                {selectedTest.name}
                <Badge className={getStatusColor(selectedTest.status)}>
                  {selectedTest.status}
                </Badge>
              </DialogTitle>
              <DialogDescription>
                {selectedTest.description || 'No description provided'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Statistical Significance */}
              {selectedTest.statisticalSignificance && (
                <Card className={selectedTest.statisticalSignificance.isSignificant ? 'border-green-200 bg-green-50' : ''}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Statistical Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Confidence Level</p>
                        <p className="text-lg font-semibold">
                          {selectedTest.statisticalSignificance.confidenceLevel?.toFixed(1)}%
                        </p>
                      </div>
                      {selectedTest.statisticalSignificance.improvement !== undefined && (
                        <div>
                          <p className="text-sm text-gray-500">Improvement</p>
                          <p className={`text-lg font-semibold ${selectedTest.statisticalSignificance.improvement > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {selectedTest.statisticalSignificance.improvement > 0 ? '+' : ''}{selectedTest.statisticalSignificance.improvement?.toFixed(1)}%
                          </p>
                        </div>
                      )}
                      <div className="col-span-2">
                        <p className="text-sm text-gray-500">Status</p>
                        <p className={`font-medium ${selectedTest.statisticalSignificance.isSignificant ? 'text-green-600' : 'text-yellow-600'}`}>
                          {selectedTest.statisticalSignificance.message}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Variant Stats */}
              <div className="space-y-4">
                <h4 className="font-medium">Variant Performance</h4>
                {selectedTest.stats?.map((stat) => (
                  <Card key={stat.variantId} className={stat.isControl ? 'border-blue-200' : ''}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <h5 className="font-medium">{stat.variantName}</h5>
                          {stat.isControl && <Badge variant="outline">Control</Badge>}
                          {selectedTest.winningVariantId === stat.variantId && (
                            <Badge className="bg-yellow-100 text-yellow-800">
                              <Trophy className="h-3 w-3 mr-1" />
                              Winner
                            </Badge>
                          )}
                        </div>
                        {!selectedTest.winningVariantId && selectedTest.status === 'active' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeclareWinner(selectedTest.id, stat.variantId)}
                          >
                            <Trophy className="h-4 w-4 mr-2" />
                            Declare Winner
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div>
                          <p className="text-sm text-gray-500">Applications</p>
                          <p className="text-xl font-semibold">{stat.totalApplications}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Response Rate</p>
                          <p className="text-xl font-semibold">{stat.responseRate}%</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Interview Rate</p>
                          <p className="text-xl font-semibold">{stat.interviewRate}%</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Offer Rate</p>
                          <p className="text-xl font-semibold">{stat.offerRate}%</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Avg Response Time</p>
                          <p className="text-xl font-semibold">{stat.avgDaysToResponse || '-'} days</p>
                        </div>
                      </div>
                      {stat.totalApplications > 0 && selectedTest.minSampleSize && (
                        <div className="mt-4">
                          <div className="flex justify-between text-sm mb-1">
                            <span>Sample Progress</span>
                            <span>{stat.totalApplications}/{selectedTest.minSampleSize}</span>
                          </div>
                          <Progress
                            value={(stat.totalApplications / selectedTest.minSampleSize) * 100}
                            className="h-2"
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedTest(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

interface TestCardProps {
  test: ABTest;
  onView: () => void;
  onStart: () => void;
  onPause: () => void;
  onDelete: () => void;
}

function TestCard({ test, onView, onStart, onPause, onDelete }: TestCardProps) {
  const totalApplications = test.variants?.reduce(
    (acc, v) => acc + (v.results?.length || 0),
    0
  ) || 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'resume': return <FileText className="h-4 w-4" />;
      case 'cover_letter': return <Mail className="h-4 w-4" />;
      default: return <FlaskConical className="h-4 w-4" />;
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-purple-100 rounded-lg">
              {getTypeIcon(test.testType)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium">{test.name}</h3>
                <Badge className={getStatusColor(test.status)}>{test.status}</Badge>
                {test.winningVariantId && (
                  <Badge className="bg-yellow-100 text-yellow-800">
                    <Trophy className="h-3 w-3 mr-1" />
                    Has Winner
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {test.variants?.length || 0} variants
                </span>
                <span className="flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  {totalApplications} applications
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {format(new Date(test.createdAt), 'MMM d, yyyy')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {test.status === 'draft' && (
              <Button size="sm" onClick={onStart}>
                <Play className="h-4 w-4 mr-2" />
                Start
              </Button>
            )}
            {test.status === 'active' && (
              <Button size="sm" variant="outline" onClick={onPause}>
                <Pause className="h-4 w-4 mr-2" />
                Pause
              </Button>
            )}
            {test.status === 'paused' && (
              <Button size="sm" onClick={onStart}>
                <Play className="h-4 w-4 mr-2" />
                Resume
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={onView}>
              <Eye className="h-4 w-4 mr-2" />
              View
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onView}>
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onDelete} className="text-red-600">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
