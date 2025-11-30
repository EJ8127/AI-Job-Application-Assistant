'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Calendar, User, Building2, Mail, Sparkles } from 'lucide-react';
import {
    informationalInterviewApi,
    type InformationalInterview,
} from '@/lib/informationalInterview.api';
import { InformationalInterviewDetail } from './InformationalInterviewDetail';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { getProfessionalContacts, type ProfessionalContact } from '@/lib/contacts.api';

const STATUS_COLORS: Record<string, string> = {
    requested: 'bg-yellow-100 text-yellow-800',
    scheduled: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-gray-100 text-gray-800',
    declined: 'bg-red-100 text-red-800',
    no_response: 'bg-orange-100 text-orange-800',
};

const STATUS_LABELS: Record<string, string> = {
    requested: 'Requested',
    scheduled: 'Scheduled',
    completed: 'Completed',
    cancelled: 'Cancelled',
    declined: 'Declined',
    no_response: 'No Response',
};

export function InformationalInterviewsList() {
    const [interviews, setInterviews] = useState<InformationalInterview[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedInterview, setSelectedInterview] = useState<InformationalInterview | null>(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [contacts, setContacts] = useState<ProfessionalContact[]>([]);
    const [loadingContacts, setLoadingContacts] = useState(true);

    const [newInterview, setNewInterview] = useState({
        contactId: '',
        interviewType: '',
        durationMinutes: 30,
        location: '',
    });

    useEffect(() => {
        loadInterviews();
        loadContacts();
    }, [statusFilter]);

    const loadContacts = async () => {
        try {
            setLoadingContacts(true);
            const response = await getProfessionalContacts();
            setContacts(response.contacts || []);
        } catch (error) {
            console.error('Failed to load contacts:', error);
        } finally {
            setLoadingContacts(false);
        }
    };

    const loadInterviews = async () => {
        try {
            setLoading(true);
            const params: any = {};
            if (statusFilter !== 'all') {
                params.status = statusFilter;
            }
            const data = await informationalInterviewApi.getInterviews(params);
            setInterviews(data);
        } catch (error) {
            console.error('Failed to load interviews:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateInterview = async () => {
        if (!newInterview.contactId) {
            alert('Please select a contact');
            return;
        }

        try {
            setCreating(true);
            const interview = await informationalInterviewApi.createInterview({
                contactId: newInterview.contactId,
                status: 'requested',
                interviewType: newInterview.interviewType || undefined,
                durationMinutes: newInterview.durationMinutes,
                location: newInterview.location || undefined,
            });
            await loadInterviews();
            setIsCreateModalOpen(false);
            setNewInterview({
                contactId: '',
                interviewType: '',
                durationMinutes: 30,
                location: '',
            });
            setSelectedInterview(interview);
        } catch (error: any) {
            console.error('Failed to create interview:', error);
            alert(error?.message || 'Failed to create informational interview');
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteInterview = async (id: string) => {
        if (!confirm('Are you sure you want to delete this informational interview?')) {
            return;
        }

        try {
            await informationalInterviewApi.deleteInterview(id);
            if (selectedInterview?.id === id) {
                setSelectedInterview(null);
            }
            await loadInterviews();
        } catch (error: any) {
            console.error('Failed to delete interview:', error);
            alert(error?.message || 'Failed to delete informational interview');
        }
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return 'Not scheduled';
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    if (selectedInterview) {
        return (
            <InformationalInterviewDetail
                interview={selectedInterview}
                onBack={() => {
                    setSelectedInterview(null);
                    loadInterviews();
                }}
                onUpdate={loadInterviews}
            />
        );
    }

    const filteredInterviews = interviews;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Informational Interviews</h1>
                    <p className="text-muted-foreground mt-1">
                        Request and manage informational interviews to build relationships and gain insights
                    </p>
                </div>
                <Button onClick={() => setIsCreateModalOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Request Interview
                </Button>
            </div>

            <div className="flex items-center gap-4">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="requested">Requested</SelectItem>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                        <SelectItem value="declined">Declined</SelectItem>
                        <SelectItem value="no_response">No Response</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {loading ? (
                <Card>
                    <CardContent className="p-6">
                        <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <span className="text-muted-foreground">Loading interviews...</span>
                        </div>
                    </CardContent>
                </Card>
            ) : filteredInterviews.length === 0 ? (
                <Card>
                    <CardContent className="p-12 text-center">
                        <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <h3 className="text-lg font-semibold mb-2">No informational interviews yet</h3>
                        <p className="text-muted-foreground mb-4">
                            Start building your network by requesting informational interviews with professionals in your field.
                        </p>
                        <Button onClick={() => setIsCreateModalOpen(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            Request Your First Interview
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4">
                    {filteredInterviews.map((interview) => (
                        <Card
                            key={interview.id}
                            className="cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => setSelectedInterview(interview)}
                        >
                            <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-lg font-semibold">
                                                {interview.contact?.fullName || 'Unknown Contact'}
                                            </h3>
                                            <Badge className={STATUS_COLORS[interview.status] || 'bg-gray-100 text-gray-800'}>
                                                {STATUS_LABELS[interview.status] || interview.status}
                                            </Badge>
                                        </div>

                                        <div className="space-y-1 text-sm text-muted-foreground">
                                            {interview.contact?.company && (
                                                <div className="flex items-center gap-2">
                                                    <Building2 className="h-4 w-4" />
                                                    <span>{interview.contact.company}</span>
                                                    {interview.contact.jobTitle && (
                                                        <span> • {interview.contact.jobTitle}</span>
                                                    )}
                                                </div>
                                            )}
                                            {interview.scheduledDate && (
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="h-4 w-4" />
                                                    <span>{formatDate(interview.scheduledDate)}</span>
                                                </div>
                                            )}
                                            {interview.interviewType && (
                                                <div className="flex items-center gap-2">
                                                    <Mail className="h-4 w-4" />
                                                    <span className="capitalize">
                                                        {interview.interviewType.replace('_', ' ')}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteInterview(interview.id);
                                        }}
                                        className="text-red-600 hover:text-red-700"
                                    >
                                        Delete
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Request Informational Interview</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Contact *</Label>
                            {loadingContacts ? (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading contacts...
                                </div>
                            ) : contacts.length === 0 ? (
                                <div className="border rounded-lg p-4 text-center space-y-3">
                                    <p className="text-sm text-muted-foreground">
                                        No contacts found. Please add a contact first.
                                    </p>
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            window.location.href = '/dashboard/contacts';
                                        }}
                                    >
                                        Go to Contacts Page
                                    </Button>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Select
                                        value={newInterview.contactId}
                                        onValueChange={(contactId) =>
                                            setNewInterview({ ...newInterview, contactId })
                                        }
                                        required
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a contact" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {contacts.map((contact) => (
                                                <SelectItem key={contact.id} value={contact.id}>
                                                    {contact.fullName}
                                                    {contact.company && ` - ${contact.company}`}
                                                    {contact.jobTitle && ` (${contact.jobTitle})`}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        variant="link"
                                        size="sm"
                                        onClick={() => {
                                            window.location.href = '/dashboard/contacts';
                                        }}
                                        className="h-auto p-0 text-sm"
                                    >
                                        + Add a new contact
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Interview Type</Label>
                                <Select
                                    value={newInterview.interviewType}
                                    onValueChange={(value) =>
                                        setNewInterview({ ...newInterview, interviewType: value })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="phone">Phone</SelectItem>
                                        <SelectItem value="video">Video</SelectItem>
                                        <SelectItem value="in_person">In Person</SelectItem>
                                        <SelectItem value="coffee_chat">Coffee Chat</SelectItem>
                                        <SelectItem value="lunch">Lunch</SelectItem>
                                        <SelectItem value="virtual">Virtual</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Duration (minutes)</Label>
                                <Input
                                    type="number"
                                    value={newInterview.durationMinutes}
                                    onChange={(e) =>
                                        setNewInterview({
                                            ...newInterview,
                                            durationMinutes: parseInt(e.target.value) || 30,
                                        })
                                    }
                                    min={15}
                                    max={120}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Location (optional)</Label>
                            <Input
                                value={newInterview.location}
                                onChange={(e) =>
                                    setNewInterview({ ...newInterview, location: e.target.value })
                                }
                                placeholder="e.g., Zoom, Coffee Shop, Office Address"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsCreateModalOpen(false)}
                            disabled={creating}
                        >
                            Cancel
                        </Button>
                        <Button onClick={handleCreateInterview} disabled={creating || !newInterview.contactId}>
                            {creating ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Request'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

