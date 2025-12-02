'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  User,
  TrendingUp,
  Briefcase,
  FileText,
  MessageSquare,
  CheckCircle,
  Clock,
  Target,
  Award,
  Send,
  Loader2,
  Eye,
  Calendar
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Mentee {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhotoUrl?: string;
  progress: MenteeProgress;
}

interface MenteeProgress {
  totalApplications: number;
  interviews: number;
  offers: number;
  averageMatchScore?: number;
  lastActive: string;
  recentActivity: Activity[];
}

interface Activity {
  id: string;
  type: string;
  description: string;
  date: string;
}

interface Feedback {
  id: string;
  feedbackType: string;
  content: string;
  mentorName: string;
  createdAt: string;
}

interface MentorDashboardProps {
  teamId: string;
}

export default function MentorDashboard({ teamId }: MentorDashboardProps) {
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [selectedMentee, setSelectedMentee] = useState<Mentee | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  // Feedback form
  const [newFeedback, setNewFeedback] = useState({
    feedbackType: 'general',
    content: '',
  });

  useEffect(() => {
    fetchMentees();
  }, [teamId]);

  const fetchMentees = async () => {
  setLoading(true);
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    
    console.log('🔍 Fetching mentees...');
    console.log('🔍 URL:', `${API_BASE_URL}/teams/${teamId}/mentees`);
    
    const response = await fetch(`${API_BASE_URL}/teams/${teamId}/mentees`, {
      credentials: 'include',
    });

    console.log('📦 Response status:', response.status);

    if (response.ok) {
      const data = await response.json();
      console.log('📊 Mentees data:', data);
      
      const menteesArray = Array.isArray(data) ? data : data.data || [];
      console.log('✅ Found', menteesArray.length, 'mentees');
      
      setMentees(menteesArray);
    } else {
      const errorText = await response.text();
      console.error('❌ Failed to fetch mentees:', response.status, errorText);
      setMentees([]);
    }
  } catch (error) {
    console.error('❌ Error fetching mentees:', error);
    setMentees([]);
  } finally {
    setLoading(false);
  }
};

  const fetchMenteeProgress = async (userId: string) => {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(
        `${API_BASE_URL}/teams/${teamId}/mentees/${userId}/progress`,
        { credentials: 'include' }
      );

      if (response.ok) {
        const data = await response.json();
        return data.data || data;
      }
    } catch (error) {
      console.error('Failed to fetch mentee progress:', error);
    }
    return null;
  };

  const fetchMenteeFeedback = async (userId: string) => {
    setLoadingFeedback(true);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(
        `${API_BASE_URL}/teams/${teamId}/feedback/mentee/${userId}`,
        { credentials: 'include' }
      );

      if (response.ok) {
        const data = await response.json();
        setFeedbacks(Array.isArray(data) ? data : data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch feedback:', error);
    } finally {
      setLoadingFeedback(false);
    }
  };

  const handleViewMentee = async (mentee: Mentee) => {
    setSelectedMentee(mentee);
    await fetchMenteeFeedback(mentee.userId);
  };

  const handleProvideFeedback = async () => {
    if (!selectedMentee || !newFeedback.content) {
      alert('Please provide feedback content');
      return;
    }

    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${API_BASE_URL}/teams/${teamId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          menteeId: selectedMentee.userId,
          feedbackType: newFeedback.feedbackType,
          content: newFeedback.content,
        }),
      });

      if (!response.ok) throw new Error('Failed to provide feedback');

      setNewFeedback({ feedbackType: 'general', content: '' });
      setFeedbackDialogOpen(false);
      await fetchMenteeFeedback(selectedMentee.userId);
    } catch (error: any) {
      console.error('Failed to provide feedback:', error);
      alert(error.message || 'Failed to provide feedback');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Mentor Dashboard</h1>
        <p className="text-gray-600 mt-1">Track mentee progress and provide guidance</p>
      </div>

      {/* Mentees Grid */}
      {!selectedMentee ? (
  <>
    {mentees.length === 0 ? (
      // Empty State
      <Card>
        <CardContent className="p-12 text-center">
          <User className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-xl font-semibold mb-2">No Mentees Yet</h3>
          <p className="text-gray-600 mb-4">
            You don't have any mentees assigned to you yet.
          </p>
          <div className="text-left max-w-md mx-auto bg-cyan-50 p-4 rounded-lg">
            <p className="text-sm text-gray-700 mb-2">
              <strong>As a mentor, you can:</strong>
            </p>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Provide feedback and guidance to team members</li>
              <li>• Track mentee job search progress</li>
              <li>• Review application strategies</li>
              <li>• Help with interview preparation</li>
            </ul>
          </div>
          <p className="text-sm text-gray-500 mt-4">
            Contact your team owner to assign mentees to you.
          </p>
        </CardContent>
      </Card>
    ) : (
      // Mentees Grid
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mentees.map((mentee) => (
          <Card
            key={mentee.userId}
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => handleViewMentee(mentee)}
          >
            <CardContent className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {mentee.firstName?.[0] || '?'}{mentee.lastName?.[0] || '?'}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">
                    {mentee.firstName} {mentee.lastName}
                  </h3>
                  <p className="text-sm text-gray-600">{mentee.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-blue-50 rounded">
                  <Briefcase className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                  <p className="text-xs text-gray-600">Applications</p>
                  <p className="font-bold">{mentee.progress?.totalApplications || 0}</p>
                </div>
                <div className="p-2 bg-purple-50 rounded">
                  <Clock className="w-4 h-4 mx-auto mb-1 text-purple-600" />
                  <p className="text-xs text-gray-600">Interviews</p>
                  <p className="font-bold">{mentee.progress?.interviews || 0}</p>
                </div>
                <div className="p-2 bg-green-50 rounded">
                  <Award className="w-4 h-4 mx-auto mb-1 text-green-600" />
                  <p className="text-xs text-gray-600">Offers</p>
                  <p className="font-bold">{mentee.progress?.offers || 0}</p>
                </div>
              </div>

              <Button className="w-full mt-4 bg-cyan-500 hover:bg-cyan-600" size="sm">
                <Eye className="w-4 h-4 mr-2" />
                View Details
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    )}
  </>
) : (
  // Rest of your code continues here (the selected mentee detail view)
        /* Mentee Detail View */
        <div className="space-y-6">
          {/* Back Button */}
          <Button variant="outline" onClick={() => setSelectedMentee(null)}>
            ← Back to Mentees
          </Button>

          {/* Mentee Header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-2xl">
                  {selectedMentee.firstName?.[0] || '?'}{selectedMentee.lastName?.[0] || '?'}
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold">
                    {selectedMentee.firstName} {selectedMentee.lastName}
                  </h2>
                  <p className="text-gray-600">{selectedMentee.email}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Last active: {selectedMentee.progress?.lastActive ? new Date(selectedMentee.progress.lastActive).toLocaleDateString() : 'Never'}
                  </p>
                </div>
                <Dialog open={feedbackDialogOpen} onOpenChange={setFeedbackDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-cyan-500 hover:bg-cyan-600">
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Provide Feedback
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Provide Feedback</DialogTitle>
                      <DialogDescription>
                        Give guidance to {selectedMentee.firstName}
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                      <div>
                        <Label>Feedback Type</Label>
                        <Select
                          value={newFeedback.feedbackType}
                          onValueChange={(value) =>
                            setNewFeedback({ ...newFeedback, feedbackType: value })
                          }
                        >
                          <SelectTrigger className="mt-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General</SelectItem>
                            <SelectItem value="resume">Resume</SelectItem>
                            <SelectItem value="interview">Interview Prep</SelectItem>
                            <SelectItem value="application">Application</SelectItem>
                            <SelectItem value="networking">Networking</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Feedback</Label>
                        <Textarea
                          value={newFeedback.content}
                          onChange={(e) =>
                            setNewFeedback({ ...newFeedback, content: e.target.value })
                          }
                          placeholder="Provide constructive feedback..."
                          rows={6}
                          className="mt-2"
                        />
                      </div>
                    </div>

                    <DialogFooter>
                      <Button variant="outline" onClick={() => setFeedbackDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        onClick={handleProvideFeedback}
                        className="bg-cyan-500 hover:bg-cyan-600"
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Send Feedback
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Progress Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Applications</p>
                    <p className="text-2xl font-bold">{selectedMentee.progress?.totalApplications || 0}</p>
                  </div>
                  <Briefcase className="w-8 h-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Interviews</p>
                    <p className="text-2xl font-bold">{selectedMentee.progress?.interviews || 0}</p>
                  </div>
                  <Clock className="w-8 h-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Offers</p>
                    <p className="text-2xl font-bold">{selectedMentee.progress?.offers || 0}</p>
                  </div>
                  <Award className="w-8 h-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg Match</p>
                    <p className="text-2xl font-bold">
                      {selectedMentee.progress?.averageMatchScore || 0}%
                    </p>
                  </div>
                  <Target className="w-8 h-8 text-cyan-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs for Activity and Feedback */}
          <Tabs defaultValue="feedback" className="space-y-4">
            <TabsList>
              <TabsTrigger value="feedback">
                <MessageSquare className="w-4 h-4 mr-2" />
                Feedback History
              </TabsTrigger>
              <TabsTrigger value="activity">
                <TrendingUp className="w-4 h-4 mr-2" />
                Recent Activity
              </TabsTrigger>
            </TabsList>

            <TabsContent value="feedback">
              <Card>
                <CardHeader>
                  <CardTitle>Feedback History</CardTitle>
                  <CardDescription>
                    All feedback provided to this mentee
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingFeedback ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
                    </div>
                  ) : feedbacks.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">
                      No feedback provided yet
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {feedbacks.map((feedback) => (
                        <div key={feedback.id} className="p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge>{feedback.feedbackType}</Badge>
                              <span className="font-semibold">{feedback.mentorName}</span>
                            </div>
                            <span className="text-sm text-gray-500">
                              {new Date(feedback.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-gray-700">{feedback.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="activity">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>
                    Latest job search activities
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedMentee.progress?.recentActivity?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedMentee.progress?.recentActivity?.map((activity) => (
                        <div key={activity.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded">
                          <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                          <div className="flex-1">
                            <p className="font-medium">{activity.description}</p>
                            <p className="text-sm text-gray-500">
                              {new Date(activity.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8">
                      No recent activity
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}
