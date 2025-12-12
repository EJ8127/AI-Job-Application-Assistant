'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { X, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
    networkingEventsApi,
    type NetworkingEvent,
    type CreateNetworkingEventData,
    type UpdateNetworkingEventData,
} from '@/lib/networkingEvents.api';
import { getJobOpportunitiesByUserId } from '@/lib/jobs.api';
import { getProfessionalContacts, type ProfessionalContact } from '@/lib/contacts.api';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { type CreateEventConnectionData } from '@/lib/networkingEvents.api';

const EVENT_TYPES = [
    { value: 'conference', label: 'Conference' },
    { value: 'meetup', label: 'Meetup' },
    { value: 'workshop', label: 'Workshop' },
    { value: 'webinar', label: 'Webinar' },
    { value: 'career_fair', label: 'Career Fair' },
    { value: 'networking_mixer', label: 'Networking Mixer' },
    { value: 'industry_event', label: 'Industry Event' },
    { value: 'virtual_event', label: 'Virtual Event' },
];

const STATUSES = [
    { value: 'planned', label: 'Planned' },
    { value: 'registered', label: 'Registered' },
    { value: 'attended', label: 'Attended' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' },
];

interface NetworkingEventFormProps {
    event?: NetworkingEvent | null;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function NetworkingEventForm({
    event,
    onSuccess,
    onCancel,
}: NetworkingEventFormProps) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState<CreateNetworkingEventData>({
        eventName: event?.eventName || '',
        eventType: event?.eventType || 'conference',
        status: event?.status || 'planned',
        eventDate: event?.eventDate
            ? new Date(event.eventDate).toISOString().slice(0, 16)
            : new Date().toISOString().slice(0, 16),
        endDate: event?.endDate
            ? new Date(event.endDate).toISOString().slice(0, 16)
            : null,
        location: event?.location || '',
        locationCity: event?.locationCity || '',
        locationState: event?.locationState || '',
        locationCountry: event?.locationCountry || '',
        isVirtual: event?.isVirtual || false,
        eventUrl: event?.eventUrl || '',
        organizer: event?.organizer || '',
        description: event?.description || '',
        industry: event?.industry || '',
        preEventGoals: event?.preEventGoals || [],
        targetCompanies: event?.targetCompanies || [],
        targetRoles: event?.targetRoles || [],
        preparationNotes: event?.preparationNotes || '',
        costInvested: event?.costInvested || null,
        timeInvestedHours: event?.timeInvestedHours || null,
        linkedJobIds: event?.linkedJobIds || [],
    });

    const [newGoal, setNewGoal] = useState('');
    const [newCompany, setNewCompany] = useState('');
    const [newRole, setNewRole] = useState('');
    const [jobs, setJobs] = useState<Array<{ id: string; title: string; company: string }>>([]);
    const [contacts, setContacts] = useState<ProfessionalContact[]>([]);
    const [connections, setConnections] = useState<CreateEventConnectionData[]>([]);

    useEffect(() => {
        if (user?.uid) {
            loadJobs();
            loadContacts();
            if (event?.eventConnections) {
                setConnections(event.eventConnections.map(conn => ({
                    contactId: conn.contactId || null,
                    contactName: conn.contactName || '',
                    contactEmail: conn.contactEmail || '',
                    contactCompany: conn.contactCompany || '',
                    contactRole: conn.contactRole || '',
                    notes: conn.notes || '',
                    followUpDate: conn.followUpDate || null,
                    followUpCompleted: conn.followUpCompleted || false,
                })) as any);
            }
        }
    }, [user, event]);

    const loadJobs = async () => {
        if (!user?.uid) return;
        try {
            const jobList: any = await getJobOpportunitiesByUserId(user.uid);
            setJobs(jobList.map((job: any) => ({ id: job.id, title: job.title, company: job.company })));
        } catch (error) {
            console.error('Failed to load jobs:', error);
        }
    };

    const loadContacts = async () => {
        if (!user?.uid) return;
        try {
            const response = await getProfessionalContacts({});
            setContacts(response.contacts || []);
            if (response.contacts && response.contacts.length === 0) {
                console.log('No contacts found. Create contacts in the Contacts section first.');
            }
        } catch (error) {
            console.error('Failed to load contacts:', error);
            alert('Failed to load contacts. Please try again.');
        }
    };

    const toggleJobLink = (jobId: string) => {
        const currentLinked = formData.linkedJobIds || [];
        if (currentLinked.includes(jobId)) {
            setFormData({
                ...formData,
                linkedJobIds: currentLinked.filter((id) => id !== jobId),
            });
        } else {
            setFormData({
                ...formData,
                linkedJobIds: [...currentLinked, jobId],
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user?.uid) return;

        setLoading(true);
        try {
            const submitData: CreateNetworkingEventData | UpdateNetworkingEventData = {
                ...formData,
                eventDate: new Date(formData.eventDate).toISOString(),
                endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null,
            };

            let savedEvent: NetworkingEvent;
            if (event) {
                savedEvent = await networkingEventsApi.updateEvent(event.id, submitData);
            } else {
                savedEvent = await networkingEventsApi.createEvent(submitData as any);
            }

            // Save connections after event is created/updated
            if (connections.length > 0) {
                // Delete existing connections if editing
                if (event?.eventConnections) {
                    for (const conn of event.eventConnections) {
                        try {
                            await networkingEventsApi.deleteConnection(conn.id);
                        } catch (err) {
                            console.error('Failed to delete old connection:', err);
                        }
                    }
                }

                // Add new connections
                for (const conn of connections) {
                    try {
                        await networkingEventsApi.addConnection({
                            ...conn,
                            eventId: savedEvent.id,
                        });
                    } catch (err) {
                        console.error('Failed to add connection:', err);
                    }
                }
            }

            onSuccess();
        } catch (error: any) {
            alert(error.message || 'Failed to save event');
        } finally {
            setLoading(false);
        }
    };

    const addGoal = () => {
        if (newGoal.trim()) {
            setFormData({
                ...formData,
                preEventGoals: [...(formData.preEventGoals || []), newGoal.trim()],
            });
            setNewGoal('');
        }
    };

    const removeGoal = (index: number) => {
        setFormData({
            ...formData,
            preEventGoals: formData.preEventGoals?.filter((_, i) => i !== index) || [],
        });
    };

    const addCompany = () => {
        if (newCompany.trim()) {
            setFormData({
                ...formData,
                targetCompanies: [...(formData.targetCompanies || []), newCompany.trim()],
            });
            setNewCompany('');
        }
    };

    const removeCompany = (index: number) => {
        setFormData({
            ...formData,
            targetCompanies: formData.targetCompanies?.filter((_, i) => i !== index) || [],
        });
    };

    const addRole = () => {
        if (newRole.trim()) {
            setFormData({
                ...formData,
                targetRoles: [...(formData.targetRoles || []), newRole.trim()],
            });
            setNewRole('');
        }
    };

    const removeRole = (index: number) => {
        setFormData({
            ...formData,
            targetRoles: formData.targetRoles?.filter((_, i) => i !== index) || [],
        });
    };

    const addConnection = () => {
        setConnections([
            ...connections,
            {
                contactId: null,
                contactName: '',
                contactEmail: '',
                contactCompany: '',
                contactRole: '',
                notes: '',
                followUpDate: null,
                followUpCompleted: false,
            } as any,
        ]);
    };

    const removeConnection = (index: number) => {
        setConnections(connections.filter((_, i) => i !== index));
    };

    const updateConnection = (index: number, field: keyof CreateEventConnectionData, value: any) => {
        const updated = [...connections];
        updated[index] = { ...updated[index], [field]: value };
        setConnections(updated);
    };

    const handleContactSelect = (index: number, contactId: string) => {
        const contact = contacts.find((c) => c.id === contactId);
        if (contact) {
            const updated = [...connections];
            updated[index] = {
                ...updated[index],
                contactId: contactId,
                contactName: contact.fullName || '',
                contactEmail: contact.email || '',
                contactCompany: contact.company || '',
                contactRole: contact.jobTitle || '',
            };
            setConnections(updated);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{event ? 'Edit Event' : 'Create Networking Event'}</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="eventName">Event Name *</Label>
                            <Input
                                id="eventName"
                                value={formData.eventName}
                                onChange={(e) =>
                                    setFormData({ ...formData, eventName: e.target.value })
                                }
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="eventType">Event Type *</Label>
                            <Select
                                value={formData.eventType}
                                onValueChange={(value) =>
                                    setFormData({ ...formData, eventType: value as any })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {EVENT_TYPES.map((type) => (
                                        <SelectItem key={type.value} value={type.value}>
                                            {type.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="status">Status</Label>
                            <Select
                                value={formData.status}
                                onValueChange={(value) =>
                                    setFormData({ ...formData, status: value as any })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {STATUSES.map((status) => (
                                        <SelectItem key={status.value} value={status.value}>
                                            {status.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="eventDate">Event Date & Time *</Label>
                            <Input
                                id="eventDate"
                                type="datetime-local"
                                value={formData.eventDate}
                                onChange={(e) =>
                                    setFormData({ ...formData, eventDate: e.target.value })
                                }
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="endDate">End Date & Time (Optional)</Label>
                        <Input
                            id="endDate"
                            type="datetime-local"
                            value={formData.endDate || ''}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    endDate: e.target.value || null,
                                })
                            }
                        />
                    </div>

                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="isVirtual"
                            checked={formData.isVirtual}
                            onCheckedChange={(checked) =>
                                setFormData({ ...formData, isVirtual: checked as boolean })
                            }
                        />
                        <Label htmlFor="isVirtual">Virtual Event</Label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="location">Location</Label>
                            <Input
                                id="location"
                                value={formData.location || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, location: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <Label htmlFor="eventUrl">Event URL</Label>
                            <Input
                                id="eventUrl"
                                type="url"
                                value={formData.eventUrl || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, eventUrl: e.target.value })
                                }
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="locationCity">City</Label>
                            <Input
                                id="locationCity"
                                value={formData.locationCity || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, locationCity: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <Label htmlFor="locationState">State</Label>
                            <Input
                                id="locationState"
                                value={formData.locationState || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, locationState: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <Label htmlFor="locationCountry">Country</Label>
                            <Input
                                id="locationCountry"
                                value={formData.locationCountry || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, locationCountry: e.target.value })
                                }
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="organizer">Organizer</Label>
                            <Input
                                id="organizer"
                                value={formData.organizer || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, organizer: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <Label htmlFor="industry">Industry</Label>
                            <Input
                                id="industry"
                                value={formData.industry || ''}
                                onChange={(e) =>
                                    setFormData({ ...formData, industry: e.target.value })
                                }
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="costInvested">Cost Invested ($)</Label>
                            <Input
                                id="costInvested"
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.costInvested || ''}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        costInvested: e.target.value ? parseFloat(e.target.value) : null,
                                    })
                                }
                                placeholder="0.00"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Total cost (tickets, travel, etc.)
                            </p>
                        </div>
                        <div>
                            <Label htmlFor="timeInvestedHours">Time Invested (Hours)</Label>
                            <Input
                                id="timeInvestedHours"
                                type="number"
                                step="0.1"
                                min="0"
                                value={formData.timeInvestedHours || ''}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        timeInvestedHours: e.target.value ? parseFloat(e.target.value) : null,
                                    })
                                }
                                placeholder="0.0"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Total time spent at the event
                            </p>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description || ''}
                            onChange={(e) =>
                                setFormData({ ...formData, description: e.target.value })
                            }
                            rows={3}
                        />
                    </div>

                    <div>
                        <Label>Pre-Event Goals</Label>
                        <div className="flex gap-2 mb-2">
                            <Input
                                value={newGoal}
                                onChange={(e) => setNewGoal(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addGoal())}
                                placeholder="Add a goal..."
                            />
                            <Button type="button" onClick={addGoal} className="bg-cyan-500 hover:bg-cyan-600 text-white">
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {formData.preEventGoals?.map((goal, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                    {goal}
                                    <X
                                        className="h-3 w-3 cursor-pointer"
                                        onClick={() => removeGoal(index)}
                                    />
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <div>
                        <Label>Target Companies</Label>
                        <div className="flex gap-2 mb-2">
                            <Input
                                value={newCompany}
                                onChange={(e) => setNewCompany(e.target.value)}
                                onKeyPress={(e) =>
                                    e.key === 'Enter' && (e.preventDefault(), addCompany())
                                }
                                placeholder="Add a company..."
                            />
                            <Button type="button" onClick={addCompany} className="bg-cyan-500 hover:bg-cyan-600 text-white">
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {formData.targetCompanies?.map((company, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                    {company}
                                    <X
                                        className="h-3 w-3 cursor-pointer"
                                        onClick={() => removeCompany(index)}
                                    />
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <div>
                        <Label>Target Roles</Label>
                        <div className="flex gap-2 mb-2">
                            <Input
                                value={newRole}
                                onChange={(e) => setNewRole(e.target.value)}
                                onKeyPress={(e) =>
                                    e.key === 'Enter' && (e.preventDefault(), addRole())
                                }
                                placeholder="Add a role..."
                            />
                            <Button type="button" onClick={addRole} className="bg-cyan-500 hover:bg-cyan-600 text-white">
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {formData.targetRoles?.map((role, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                    {role}
                                    <X
                                        className="h-3 w-3 cursor-pointer"
                                        onClick={() => removeRole(index)}
                                    />
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="preparationNotes">Preparation Notes</Label>
                        <Textarea
                            id="preparationNotes"
                            value={formData.preparationNotes || ''}
                            onChange={(e) =>
                                setFormData({ ...formData, preparationNotes: e.target.value })
                            }
                            rows={3}
                        />
                    </div>

                    <div>
                        <Label>Link to Job Opportunities (Optional)</Label>
                        <p className="text-xs text-gray-500 mb-2">
                            Track which jobs this networking event relates to
                        </p>
                        {jobs.length === 0 ? (
                            <p className="text-sm text-gray-500 py-2">
                                No job opportunities found. Add jobs in the Jobs section first.
                            </p>
                        ) : (
                            <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                                {jobs.map((job) => {
                                    const isLinked = formData.linkedJobIds?.includes(job.id);
                                    return (
                                        <div
                                            key={job.id}
                                            className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                                            onClick={() => toggleJobLink(job.id)}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isLinked}
                                                onChange={() => toggleJobLink(job.id)}
                                                className="h-4 w-4 text-cyan-500"
                                            />
                                            <span className="text-sm">
                                                {job.title} at {job.company}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        {formData.linkedJobIds && formData.linkedJobIds.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                                {formData.linkedJobIds.map((jobId) => {
                                    const job = jobs.find((j) => j.id === jobId);
                                    return job ? (
                                        <Badge key={jobId} variant="secondary" className="flex items-center gap-1">
                                            {job.title} - {job.company}
                                            <X
                                                className="h-3 w-3 cursor-pointer"
                                                onClick={() => toggleJobLink(jobId)}
                                            />
                                        </Badge>
                                    ) : null;
                                })}
                            </div>
                        )}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <Label>Connections (Optional)</Label>
                            <Button
                                type="button"
                                onClick={addConnection}
                                size="sm"
                                className="bg-cyan-500 hover:bg-cyan-600 text-white"
                            >
                                <Plus className="h-4 w-4 mr-1" />
                                Add Connection
                            </Button>
                        </div>
                        <p className="text-xs text-gray-500 mb-3">
                            Add contacts you met or connected with at this event
                        </p>
                        {connections.length === 0 ? (
                            <p className="text-sm text-gray-500 py-2 text-center border rounded p-3">
                                No connections added yet. Click "Add Connection" to get started.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {connections.map((conn, index) => (
                                    <Card key={index} className="p-4">
                                        <div className="flex justify-between items-start mb-3">
                                            <h4 className="font-medium text-sm">Connection {index + 1}</h4>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeConnection(index)}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                        <div className="space-y-3">
                                            <div>
                                                <Label htmlFor={`contact-select-${index}`} className="text-xs">
                                                    Link to Existing Contact
                                                </Label>
                                                <Select
                                                    value={conn.contactId || 'none'}
                                                    onValueChange={(value) =>
                                                        value && value !== 'none'
                                                            ? handleContactSelect(index, value)
                                                            : updateConnection(index, 'contactId', null)
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select a contact..." />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none">None (New Contact)</SelectItem>
                                                        {contacts.length === 0 ? (
                                                            <SelectItem value="no-contacts" disabled>
                                                                No contacts found. Create contacts first.
                                                            </SelectItem>
                                                        ) : (
                                                            contacts.map((contact) => (
                                                                <SelectItem key={contact.id} value={contact.id}>
                                                                    {contact.fullName || 'Unnamed Contact'}
                                                                    {contact.company && ` - ${contact.company}`}
                                                                </SelectItem>
                                                            ))
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                {contacts.length === 0 && (
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        Go to Contacts section to create contacts first, or fill in the fields below to create a new contact entry.
                                                    </p>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div>
                                                    <Label htmlFor={`conn-name-${index}`} className="text-xs">
                                                        Name
                                                    </Label>
                                                    <Input
                                                        id={`conn-name-${index}`}
                                                        value={conn.contactName || ''}
                                                        onChange={(e) =>
                                                            updateConnection(index, 'contactName', e.target.value)
                                                        }
                                                        placeholder="Contact name"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor={`conn-email-${index}`} className="text-xs">
                                                        Email
                                                    </Label>
                                                    <Input
                                                        id={`conn-email-${index}`}
                                                        type="email"
                                                        value={conn.contactEmail || ''}
                                                        onChange={(e) =>
                                                            updateConnection(index, 'contactEmail', e.target.value)
                                                        }
                                                        placeholder="email@example.com"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div>
                                                    <Label htmlFor={`conn-company-${index}`} className="text-xs">
                                                        Company
                                                    </Label>
                                                    <Input
                                                        id={`conn-company-${index}`}
                                                        value={conn.contactCompany || ''}
                                                        onChange={(e) =>
                                                            updateConnection(index, 'contactCompany', e.target.value)
                                                        }
                                                        placeholder="Company name"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor={`conn-role-${index}`} className="text-xs">
                                                        Role
                                                    </Label>
                                                    <Input
                                                        id={`conn-role-${index}`}
                                                        value={conn.contactRole || ''}
                                                        onChange={(e) =>
                                                            updateConnection(index, 'contactRole', e.target.value)
                                                        }
                                                        placeholder="Job title"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <Label htmlFor={`conn-notes-${index}`} className="text-xs">
                                                    Notes
                                                </Label>
                                                <Textarea
                                                    id={`conn-notes-${index}`}
                                                    value={conn.notes || ''}
                                                    onChange={(e) =>
                                                        updateConnection(index, 'notes', e.target.value)
                                                    }
                                                    rows={2}
                                                    placeholder="Notes about this connection..."
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor={`conn-followup-${index}`} className="text-xs">
                                                    Follow-up Date
                                                </Label>
                                                <Input
                                                    id={`conn-followup-${index}`}
                                                    type="date"
                                                    value={
                                                        conn.followUpDate
                                                            ? new Date(conn.followUpDate).toISOString().split('T')[0]
                                                            : ''
                                                    }
                                                    onChange={(e) =>
                                                        updateConnection(
                                                            index,
                                                            'followUpDate',
                                                            e.target.value ? e.target.value : null
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 justify-end">
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-cyan-500 hover:bg-cyan-600 text-white">
                            {loading ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}


