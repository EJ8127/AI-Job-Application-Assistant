'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getJobOpportunitiesByUserId } from '@/lib/jobs.api'; // ✅ Use same API as jobPipeline
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Share2, 
  MessageSquare, 
  ExternalLink,
  Building,
  MapPin,
  DollarSign,
  Calendar,
  User,
  Send,
  Loader2,
  Search,
  Briefcase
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

interface JobApplication {
  id: string;
  title: string; // Note: API returns 'title' not 'jobTitle'
  company: string;
  location?: string;
  salaryMin?: string;
  salaryMax?: string;
  jobUrl?: string;
  description?: string;
}

interface SharedJob {
  id: string;
  jobTitle: string;
  company: string;
  location?: string;
  salary?: string;
  jobUrl?: string;
  description?: string;
  sharedBy: {
    userId: string;
    firstName: string;
    lastName: string;
  };
  sharedAt: string;
  comments?: SharedJobComment[];
}

interface SharedJobComment {
  id: string;
  content: string;
  userId: string;
  userName: string;
  createdAt: string;
}

interface SharedJobsProps {
  teamId: string;
}

export default function SharedJobs({ teamId }: SharedJobsProps) {
  const { user } = useAuth(); // Get user from auth context
  
  // Debug: Log teamId on mount and changes
  useEffect(() => {
    console.log('🎯 SharedJobs component teamId:', teamId);
  }, [teamId]);
  
  const [jobs, setJobs] = useState<SharedJob[]>([]);
  const [myJobs, setMyJobs] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMyJobs, setLoadingMyJobs] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<SharedJob | null>(null);
  const [selectedJobToShare, setSelectedJobToShare] = useState<string>('');
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    fetchSharedJobs();
  }, [teamId]);

  const fetchSharedJobs = async () => {
  setLoading(true);
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    
    console.log('🔍 Fetching shared jobs...');
    console.log('🔍 URL:', `${API_BASE_URL}/teams/${teamId}/shared-jobs`);
    
    const response = await fetch(`${API_BASE_URL}/teams/${teamId}/shared-jobs`, {
      credentials: 'include',
    });

    console.log('📦 Response status:', response.status);

    if (response.ok) {
      const data = await response.json();
      console.log('📊 Raw backend data:', data);
      
      // Backend returns array of SharedJobOpportunity with nested job, sharer, comments
      const jobsArray = Array.isArray(data) ? data : data.data || [];
      console.log('✅ Found', jobsArray.length, 'shared jobs');
      
      // Transform backend format to UI format
      const transformedJobs = jobsArray.map((item: any) => {
        // Format salary
        const salary = item.job?.salaryMin && item.job?.salaryMax 
          ? `$${parseInt(item.job.salaryMin).toLocaleString()} - $${parseInt(item.job.salaryMax).toLocaleString()}`
          : item.job?.salary || null;
        
        return {
          id: item.id,
          jobTitle: item.job?.title || 'Unknown Position',
          company: item.job?.company || 'Unknown Company',
          location: item.job?.location,
          salary: salary,
          jobUrl: item.job?.jobUrl,
          description: item.job?.description,
          sharedBy: {
            userId: item.sharer?.userId || item.sharedBy,
            firstName: item.sharer?.firstName || 'Team',
            lastName: item.sharer?.lastName || 'Member'
          },
          sharedAt: item.sharedAt,
          comments: item.comments?.map((comment: any) => ({
            id: comment.id,
            content: comment.content,
            userId: comment.user?.userId || comment.userId,
            userName: `${comment.user?.firstName || ''} ${comment.user?.lastName || ''}`.trim() || 'Unknown User',
            createdAt: comment.createdAt
          })) || []
        };
      });
      
      console.log('✅ Transformed jobs:', transformedJobs);
      setJobs(transformedJobs);
    } else {
      const errorText = await response.text();
      console.error('❌ Failed to fetch shared jobs:', response.status, errorText);
      setJobs([]);
    }
  } catch (error) {
    console.error('❌ Error fetching shared jobs:', error);
    setJobs([]);
  } finally {
    setLoading(false);
  }
};


  const fetchMyJobs = async () => {
    setLoadingMyJobs(true);
    try {
      const userId = user?.uid;
      
      if (!userId) {
        console.error('❌ No userId - user not logged in');
        setMyJobs([]);
        setLoadingMyJobs(false);
        return;
      }
      
      console.log('🔍 Fetching jobs for userId:', userId);
      
      // ✅ Use EXACT same API call as JobApplicationPipeline
      const jobsData = await getJobOpportunitiesByUserId(userId);
      
      console.log('📊 Jobs data:', jobsData);
      
      // Handle response - should be array
      const jobsArray = Array.isArray(jobsData) ? jobsData : [];
      
      console.log('✅ Jobs count:', jobsArray.length);
      if (jobsArray.length > 0) {
        console.log('✅ Sample job:', {
          id: jobsArray[0].id,
          title: jobsArray[0].title,
          company: jobsArray[0].company
        });
      }
      
      setMyJobs(jobsArray as any);
    } catch (error) {
      console.error('❌ Failed to fetch jobs:', error);
      setMyJobs([]);
    } finally {
      setLoadingMyJobs(false);
    }
  };

  const handleOpenShareDialog = () => {
    setShareDialogOpen(true);
    fetchMyJobs();
  };

  const handleShareJob = async () => {
    if (!selectedJobToShare) {
      alert('Please select a job to share');
      return;
    }

    if (!teamId) {
      console.error('❌ No teamId available!');
      alert('Error: Team ID is missing. Please refresh the page.');
      return;
    }

    console.log('✅ Sharing job with teamId:', teamId);

    const jobToShare = myJobs.find(j => j.id === selectedJobToShare);
    if (!jobToShare) return;

    // Format salary for sharing
    const formattedSalary = jobToShare.salaryMin && jobToShare.salaryMax 
      ? `$${parseInt(jobToShare.salaryMin).toLocaleString()} - $${parseInt(jobToShare.salaryMax).toLocaleString()}`
      : jobToShare.salaryMin 
        ? `From $${parseInt(jobToShare.salaryMin).toLocaleString()}`
        : jobToShare.salaryMax
          ? `Up to $${parseInt(jobToShare.salaryMax).toLocaleString()}`
          : undefined;

    setSharing(true);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      
      // Build payload - only include defined values
      const payload: any = {
        jobTitle: jobToShare.title,
        company: jobToShare.company,
        jobId: jobToShare.id, // ✅ Backend expects 'jobId' not 'jobOpportunityId'
      };
      
      // Only add optional fields if they have values
      if (jobToShare.location) payload.location = jobToShare.location;
      if (formattedSalary) payload.salary = formattedSalary;
      if (jobToShare.jobUrl) payload.jobUrl = jobToShare.jobUrl;
      if (shareNote) payload.description = shareNote;
      else if (jobToShare.description) payload.description = jobToShare.description;
      
      console.log('📤 Sending payload:', payload);
      console.log('📤 URL:', `${API_BASE_URL}/teams/${teamId}/shared-jobs`);
      
      const response = await fetch(`${API_BASE_URL}/teams/${teamId}/shared-jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      console.log('📦 Response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Backend error:', errorData);
        console.error('❌ Validation details:', errorData.details);
        throw new Error(errorData.message || 'Failed to share job');
      }

      const result = await response.json();
      console.log('✅ Share successful:', result);

      setSelectedJobToShare('');
      setShareNote('');
      setShareDialogOpen(false);
      await fetchSharedJobs();
    } catch (error: any) {
      console.error('Failed to share job:', error);
      alert(error.message || 'Failed to share job');
    } finally {
      setSharing(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedJob) return;

    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(
        `${API_BASE_URL}/teams/${teamId}/shared-jobs/${selectedJob.id}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ content: newComment }),
        }
      );

      if (!response.ok) throw new Error('Failed to add comment');

      setNewComment('');
      await fetchSharedJobs();
      
      // Update selected job
      const updatedJob = jobs.find(j => j.id === selectedJob.id);
      if (updatedJob) setSelectedJob(updatedJob);
    } catch (error) {
      console.error('Failed to add comment:', error);
      alert('Failed to add comment');
    }
  };

  const filteredJobs = jobs.filter(job =>
    job.jobTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Shared Jobs</h1>
          <p className="text-gray-600 mt-1">Collaborate on job opportunities with your team</p>
        </div>

        <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-cyan-500 hover:bg-cyan-600" onClick={handleOpenShareDialog}>
              <Share2 className="w-4 h-4 mr-2" />
              Share Job
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Share Job with Team</DialogTitle>
              <DialogDescription>
                Select a job from your applications to share with your team
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="job">Select Job *</Label>
                {loadingMyJobs ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
                    <span className="ml-2 text-gray-600">Loading your jobs...</span>
                  </div>
                ) : myJobs.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed rounded-lg mt-2">
                    <Briefcase className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                    <p className="text-gray-600 mb-2">No jobs found</p>
                    <p className="text-sm text-gray-500">
                      Add jobs to your tracker first, then come back to share them
                    </p>
                  </div>
                ) : (
                  <Select value={selectedJobToShare} onValueChange={setSelectedJobToShare}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Choose a job to share" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {myJobs.map((job) => (
                        <SelectItem key={job.id} value={job.id}>
                          <div className="flex flex-col">
                            <span className="font-semibold">{job.title}</span>
                            <span className="text-sm text-gray-600">{job.company}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {selectedJobToShare && (
                <>
                  {/* Preview of selected job */}
                  <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-lg">
                    <h4 className="font-semibold mb-2">Selected Job:</h4>
                    {(() => {
                      const job = myJobs.find(j => j.id === selectedJobToShare);
                      if (!job) return null;
                      const salary = job.salaryMin && job.salaryMax 
                        ? `$${parseInt(job.salaryMin).toLocaleString()} - $${parseInt(job.salaryMax).toLocaleString()}`
                        : job.salaryMin 
                          ? `From $${parseInt(job.salaryMin).toLocaleString()}`
                          : job.salaryMax
                            ? `Up to $${parseInt(job.salaryMax).toLocaleString()}`
                            : null;
                      return (
                        <div className="space-y-1 text-sm">
                          <p><span className="font-medium">Title:</span> {job.title}</p>
                          <p><span className="font-medium">Company:</span> {job.company}</p>
                          {job.location && <p><span className="font-medium">Location:</span> {job.location}</p>}
                          {salary && <p><span className="font-medium">Salary:</span> {salary}</p>}
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <Label htmlFor="shareNote">Add a Note (Optional)</Label>
                    <Textarea
                      id="shareNote"
                      value={shareNote}
                      onChange={(e) => setShareNote(e.target.value)}
                      placeholder="Why are you sharing this? Any tips or insights for the team..."
                      rows={4}
                      className="mt-2"
                    />
                  </div>
                </>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShareDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleShareJob}
                disabled={sharing || !selectedJobToShare}
                className="bg-cyan-500 hover:bg-cyan-600"
              >
                {sharing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sharing...
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share with Team
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search jobs by title, company, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Jobs List */}
      {filteredJobs.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Share2 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-xl font-semibold mb-2">No shared jobs yet</h3>
            <p className="text-gray-600 mb-4">
              {jobs.length === 0
                ? 'Share your first job opportunity with the team'
                : 'No jobs match your search'}
            </p>
            {jobs.length === 0 && (
              <Button
                onClick={handleOpenShareDialog}
                className="bg-cyan-500 hover:bg-cyan-600"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share First Job
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredJobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Building className="w-6 h-6 text-cyan-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-1">{job.jobTitle}</h3>
                        <p className="text-lg text-gray-700">{job.company}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-3">
                      {job.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          <span>{job.location}</span>
                        </div>
                      )}
                      {job.salary && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          <span>{job.salary}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        <span>
                          Shared by {job.sharedBy.firstName} {job.sharedBy.lastName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(job.sharedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {job.description && (
                      <p className="text-gray-600 mb-3">{job.description}</p>
                    )}

                    <div className="flex gap-2">
                      {job.jobUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(job.jobUrl, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View Posting
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedJob(job);
                          setCommentDialogOpen(true);
                        }}
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Comments ({job.comments?.length || 0})
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Comments Dialog */}
      <Dialog open={commentDialogOpen} onOpenChange={setCommentDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[600px]">
          <DialogHeader>
            <DialogTitle>{selectedJob?.jobTitle}</DialogTitle>
            <DialogDescription>{selectedJob?.company}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 overflow-y-auto max-h-[400px] py-4">
            {selectedJob?.comments && selectedJob.comments.length > 0 ? (
              selectedJob.comments.map((comment) => (
                <div key={comment.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold">{comment.userName}</span>
                    <span className="text-sm text-gray-500">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-700">{comment.content}</p>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-8">
                No comments yet. Be the first to comment!
              </p>
            )}
          </div>

          <div className="flex gap-2 pt-4 border-t">
            <Input
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
            />
            <Button
              onClick={handleAddComment}
              disabled={!newComment.trim()}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
