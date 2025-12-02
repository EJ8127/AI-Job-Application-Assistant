'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Plus,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    FileText,
    Briefcase,
    User,
    Calendar,
    Star,
    MessageSquare,
    Send,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
    getReferenceRequests,
    deleteReferenceRequest,
    updateReferenceRequest,
    completeReferenceRequest,
    type ReferenceRequest,
    type ReferenceRequestsResponse,
    type ProfessionalReference,
} from '@/lib/reference.api';
import ReferenceRequestForm from './ReferenceRequestForm';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface ReferenceRequestListProps {
    references: ProfessionalReference[];
    onRequestUpdated?: () => void;
}

export default function ReferenceRequestList({ references, onRequestUpdated }: ReferenceRequestListProps) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [requests, setRequests] = useState<ReferenceRequest[]>([]);
    const [filterStatus, setFilterStatus] = useState<string>('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [showForm, setShowForm] = useState(false);
    const [showCompleteDialog, setShowCompleteDialog] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<ReferenceRequest | null>(null);
    const [error, setError] = useState('');

    const [completeData, setCompleteData] = useState({
        feedbackReceived: '',
        recommendation: '',
        rating: '',
        thankYouSent: false,
    });

    useEffect(() => {
        if (user) {
            loadRequests();
        }
    }, [user, currentPage, filterStatus]);

    const loadRequests = async () => {
        if (!user?.uid) return;

        setLoading(true);
        try {
            const params: any = {
                page: currentPage,
                limit: 20,
            };

            if (filterStatus && filterStatus !== 'all') {
                params.status = filterStatus;
            }

            const response: ReferenceRequestsResponse = await getReferenceRequests(params);

            setRequests(response.requests);
            setTotalPages(response.pagination.totalPages);
        } catch (error) {
            setError('Failed to load reference requests');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this request?')) return;

        try {
            await deleteReferenceRequest(id);
            await loadRequests();
            onRequestUpdated?.(); // Refresh references list
        } catch (error: any) {
            alert(error.message || 'Failed to delete request');
        }
    };

    const handleUpdateStatus = async (id: string, status: string) => {
        try {
            await updateReferenceRequest(id, { status: status as any });
            await loadRequests();
        } catch (error: any) {
            alert(error.message || 'Failed to update status');
        }
    };

    const handleOpenCompleteDialog = (request: ReferenceRequest) => {
        setSelectedRequest(request);
        setCompleteData({
            feedbackReceived: request.feedbackReceived || '',
            recommendation: request.recommendation || '',
            rating: request.rating?.toString() || '',
            thankYouSent: request.thankYouSent || false,
        });
        setShowCompleteDialog(true);
    };

    const handleComplete = async () => {
        if (!selectedRequest) return;

        try {
            await completeReferenceRequest(selectedRequest.id, {
                feedbackReceived: completeData.feedbackReceived || undefined,
                recommendation: completeData.recommendation || undefined,
                rating: completeData.rating ? parseInt(completeData.rating) : undefined,
                thankYouSent: completeData.thankYouSent,
            });
            setShowCompleteDialog(false);
            setSelectedRequest(null);
            await loadRequests();
            onRequestUpdated?.(); // Refresh references list
        } catch (error: any) {
            alert(error.message || 'Failed to complete request');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed':
                return 'bg-green-100 text-green-800';
            case 'in_progress':
            case 'requested':
                return 'bg-blue-100 text-blue-800';
            case 'pending':
                return 'bg-yellow-100 text-yellow-800';
            case 'declined':
            case 'expired':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed':
                return <CheckCircle2 className="w-4 h-4" />;
            case 'in_progress':
            case 'requested':
                return <Clock className="w-4 h-4" />;
            case 'pending':
                return <AlertCircle className="w-4 h-4" />;
            case 'declined':
            case 'expired':
                return <XCircle className="w-4 h-4" />;
            default:
                return <FileText className="w-4 h-4" />;
        }
    };

    if (loading && requests.length === 0) {
        return (
            <div className="flex items-center justify-center py-12">
                <div>Loading reference requests...</div>
            </div>
        );
    }

    return (
        <div>
            {/* Header and Filter */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-semibold">Reference Requests</h2>
                    <p className="text-sm text-gray-600">Track and manage your reference requests</p>
                </div>
                <div className="flex gap-2">
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-48">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="requested">Requested</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="declined">Declined</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button onClick={() => setShowForm(true)} className="bg-cyan-600 hover:bg-cyan-700">
                        <Plus className="w-4 h-4 mr-2" />
                        New Request
                    </Button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

            {/* Request List */}
            {requests.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No reference requests yet</h3>
                        <p className="text-gray-600 mb-4">
                            Create your first reference request to get started
                        </p>
                        <Button onClick={() => setShowForm(true)} className="bg-cyan-600 hover:bg-cyan-700">
                            <Plus className="w-4 h-4 mr-2" />
                            Create Reference Request
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {requests.map((request) => (
                        <Card key={request.id}>
                            <CardContent className="pt-6">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <h3 className="font-semibold text-lg">
                                                {request.professional_references?.professional_contacts?.fullName ||
                                                    'Unknown Contact'}
                                            </h3>
                                            <Badge className={getStatusColor(request.status)}>
                                                <span className="flex items-center gap-1">
                                                    {getStatusIcon(request.status)}
                                                    {request.status.replace('_', ' ')}
                                                </span>
                                            </Badge>
                                        </div>
                                        {request.job_opportunity && (
                                            <div className="flex items-center text-sm text-gray-600 mb-2">
                                                <Briefcase className="w-4 h-4 mr-2" />
                                                {request.job_opportunity.title} at {request.job_opportunity.company}
                                            </div>
                                        )}
                                        <div className="flex items-center text-sm text-gray-600">
                                            <Calendar className="w-4 h-4 mr-2" />
                                            Requested: {new Date(request.requestDate || (request as any).request_date).toLocaleDateString()}
                                            {(request.dueDate || (request as any).due_date) && (
                                                <span className="ml-4">
                                                    Due: {new Date(request.dueDate || (request as any).due_date).toLocaleDateString()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        {request.status !== 'completed' && (
                                            <>
                                                <Select
                                                    value={request.status}
                                                    onValueChange={(value) => handleUpdateStatus(request.id, value)}
                                                >
                                                    <SelectTrigger className="w-40">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="pending">Pending</SelectItem>
                                                        <SelectItem value="requested">Requested</SelectItem>
                                                        <SelectItem value="in_progress">In Progress</SelectItem>
                                                        <SelectItem value="declined">Declined</SelectItem>
                                                        <SelectItem value="expired">Expired</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    size="sm"
                                                    onClick={() => handleOpenCompleteDialog(request)}
                                                    className="bg-cyan-600 hover:bg-cyan-700"
                                                >
                                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                                    Complete
                                                </Button>
                                            </>
                                        )}
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleDelete(request.id)}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                </div>

                                {request.talkingPoints && request.talkingPoints.length > 0 && (
                                    <div className="mt-4 p-3 bg-blue-50 rounded">
                                        <p className="text-sm font-medium mb-2">Talking Points:</p>
                                        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                                            {request.talkingPoints.map((point, index) => (
                                                <li key={index}>{point}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {request.status === 'completed' && request.rating && (
                                    <div className="mt-4 flex items-center gap-4 text-sm">
                                        <div className="flex items-center">
                                            <Star className="w-4 h-4 mr-1 text-yellow-500" />
                                            <span>Rating: {request.rating}/100</span>
                                        </div>
                                        {request.thankYouSent && (
                                            <div className="flex items-center text-green-600">
                                                <Send className="w-4 h-4 mr-1" />
                                                Thank you sent
                                            </div>
                                        )}
                                    </div>
                                )}

                                {request.feedbackReceived && (
                                    <div className="mt-4 p-3 bg-green-50 rounded">
                                        <p className="text-sm font-medium mb-1">Feedback:</p>
                                        <p className="text-sm text-gray-700">{request.feedbackReceived}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                    <Button
                        variant="outline"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                    >
                        Previous
                    </Button>
                    <span className="text-sm text-gray-600">
                        Page {currentPage} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                    >
                        Next
                    </Button>
                </div>
            )}

            {/* Request Form Dialog */}
            <Dialog open={showForm} onOpenChange={setShowForm}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>New Reference Request</DialogTitle>
                    </DialogHeader>
                    <ReferenceRequestForm
                        references={references}
                        onSuccess={() => {
                            setShowForm(false);
                            loadRequests();
                            onRequestUpdated?.(); // Refresh references list
                        }}
                        onCancel={() => setShowForm(false)}
                    />
                </DialogContent>
            </Dialog>

            {/* Complete Dialog */}
            <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Complete Reference Request</DialogTitle>
                        <DialogDescription>
                            Record feedback and mark this reference request as completed
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="feedbackReceived">Feedback Received</Label>
                            <Textarea
                                id="feedbackReceived"
                                value={completeData.feedbackReceived}
                                onChange={(e) =>
                                    setCompleteData({ ...completeData, feedbackReceived: e.target.value })
                                }
                                rows={3}
                                placeholder="Any feedback from the reference about the request..."
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="recommendation">Recommendation Summary</Label>
                            <Textarea
                                id="recommendation"
                                value={completeData.recommendation}
                                onChange={(e) =>
                                    setCompleteData({ ...completeData, recommendation: e.target.value })
                                }
                                rows={3}
                                placeholder="Summary of what the reference said..."
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="rating">Rating (0-100)</Label>
                            <Input
                                id="rating"
                                type="number"
                                min="0"
                                max="100"
                                value={completeData.rating}
                                onChange={(e) =>
                                    setCompleteData({ ...completeData, rating: e.target.value })
                                }
                                placeholder="How strong was the reference?"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="thankYouSent"
                                checked={completeData.thankYouSent}
                                onChange={(e) =>
                                    setCompleteData({ ...completeData, thankYouSent: e.target.checked })
                                }
                                className="w-4 h-4"
                            />
                            <Label htmlFor="thankYouSent" className="cursor-pointer">
                                Thank you note sent
                            </Label>
                        </div>
                        <div className="flex justify-end gap-2 pt-4">
                            <Button variant="outline" onClick={() => setShowCompleteDialog(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleComplete} className="bg-cyan-600 hover:bg-cyan-700">
                                Complete Request
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
