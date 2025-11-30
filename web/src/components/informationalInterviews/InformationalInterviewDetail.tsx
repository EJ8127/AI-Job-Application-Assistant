'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    ArrowLeft,
    Mail,
    Sparkles,
    Calendar,
    User,
    Building2,
    Save,
    Loader2,
    Copy,
    Check,
    Clock,
} from 'lucide-react';
import {
    informationalInterviewApi,
    generateOutreachTemplate,
    generatePreparationFramework,
    generateFollowUpTemplate,
    type InformationalInterview,
} from '@/lib/informationalInterview.api';
import { markdownToHtml } from '@/lib/markdown';

interface InterviewDetailProps {
    interview: InformationalInterview;
    onBack: () => void;
    onUpdate: () => void;
}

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

interface InteractionHistory {
    id: string;
    type: 'outreach' | 'followup';
    message: string;
    sentDate: string;
}

export function InformationalInterviewDetail({
    interview: initialInterview,
    onBack,
    onUpdate,
}: InterviewDetailProps) {
    const [interview, setInterview] = useState<InformationalInterview>(initialInterview);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState<string | null>(null);
    const [copied, setCopied] = useState<string | null>(null);
    const [followUpPrompt, setFollowUpPrompt] = useState('');
    const [interactionHistory, setInteractionHistory] = useState<InteractionHistory[]>([]);

    const [formData, setFormData] = useState({
        status: initialInterview.status,
        scheduledDate: initialInterview.scheduledDate
            ? new Date(initialInterview.scheduledDate).toISOString().slice(0, 16)
            : '',
        completedDate: initialInterview.completedDate
            ? new Date(initialInterview.completedDate).toISOString().slice(0, 16)
            : '',
        interviewType: initialInterview.interviewType || '',
        durationMinutes: initialInterview.durationMinutes || 30,
        location: initialInterview.location || '',
        meetingLink: initialInterview.meetingLink || '',
        phoneNumber: initialInterview.phoneNumber || '',
        preparationNotes: initialInterview.preparationNotes || '',
        interviewNotes: initialInterview.interviewNotes || '',
        keyInsights: initialInterview.keyInsights || '',
        industryIntelligence: initialInterview.industryIntelligence || '',
        relationshipOutcome: initialInterview.relationshipOutcome || '',
        outcome: initialInterview.outcome || '',
    });

    useEffect(() => {
        setInterview(initialInterview);
        setFormData({
            status: initialInterview.status,
            scheduledDate: initialInterview.scheduledDate
                ? new Date(initialInterview.scheduledDate).toISOString().slice(0, 16)
                : '',
            completedDate: initialInterview.completedDate
                ? new Date(initialInterview.completedDate).toISOString().slice(0, 16)
                : '',
            interviewType: initialInterview.interviewType || '',
            durationMinutes: initialInterview.durationMinutes || 30,
            location: initialInterview.location || '',
            meetingLink: initialInterview.meetingLink || '',
            phoneNumber: initialInterview.phoneNumber || '',
            preparationNotes: initialInterview.preparationNotes || '',
            interviewNotes: initialInterview.interviewNotes || '',
            keyInsights: initialInterview.keyInsights || '',
            industryIntelligence: initialInterview.industryIntelligence || '',
            relationshipOutcome: initialInterview.relationshipOutcome || '',
            outcome: initialInterview.outcome || '',
        });

        // Build interaction history
        const history: InteractionHistory[] = [];
        if (interview.outreachTemplate && interview.outreachSentDate) {
            history.push({
                id: 'outreach-1',
                type: 'outreach',
                message: interview.outreachTemplate,
                sentDate: interview.outreachSentDate,
            });
        }
        if (interview.followUpTemplate && interview.followUpSentDate) {
            history.push({
                id: 'followup-1',
                type: 'followup',
                message: interview.followUpTemplate,
                sentDate: interview.followUpSentDate,
            });
        }
        setInteractionHistory(history);
    }, [initialInterview]);

    const handleSave = async () => {
        try {
            setLoading(true);
            await informationalInterviewApi.updateInterview(interview.id, {
                status: formData.status,
                scheduledDate: formData.scheduledDate ? new Date(formData.scheduledDate).toISOString() : undefined,
                completedDate: formData.completedDate ? new Date(formData.completedDate).toISOString() : undefined,
                interviewType: formData.interviewType || undefined,
                durationMinutes: formData.durationMinutes,
                location: formData.location || undefined,
                meetingLink: formData.meetingLink || undefined,
                phoneNumber: formData.phoneNumber || undefined,
                preparationNotes: formData.preparationNotes || undefined,
                interviewNotes: formData.interviewNotes || undefined,
                keyInsights: formData.keyInsights || undefined,
                industryIntelligence: formData.industryIntelligence || undefined,
                relationshipOutcome: formData.relationshipOutcome || undefined,
                outcome: formData.outcome || undefined,
            });
            const updated = await informationalInterviewApi.getInterview(interview.id);
            setInterview(updated);
            onUpdate();
        } catch (error: any) {
            console.error('Failed to save:', error);
            alert(error?.message || 'Failed to save changes');
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async (text: string, type: string) => {
        await navigator.clipboard.writeText(text);
        setCopied(type);
        setTimeout(() => setCopied(null), 2000);
    };

    const handleGenerateOutreach = async () => {
        if (!interview.contact) {
            alert('Contact information is required');
            return;
        }

        try {
            setGenerating('outreach');
            const result = await generateOutreachTemplate({
                contactId: interview.contactId,
                contactName: interview.contact.fullName,
                contactCompany: interview.contact.company,
                contactJobTitle: interview.contact.jobTitle,
                userGoals: formData.keyInsights || undefined,
            });
            await informationalInterviewApi.updateInterview(interview.id, {
                outreachTemplate: result.data.template,
            });
            const updated = await informationalInterviewApi.getInterview(interview.id);
            setInterview(updated);
        } catch (error: any) {
            console.error('Failed to generate outreach:', error);
            alert(error?.message || 'Failed to generate outreach template');
        } finally {
            setGenerating(null);
        }
    };

    const handleGeneratePreparation = async () => {
        if (!interview.contact) {
            alert('Contact information is required');
            return;
        }

        try {
            setGenerating('preparation');
            const result = await generatePreparationFramework({
                contactId: interview.contactId,
                contactName: interview.contact.fullName,
                contactCompany: interview.contact.company,
                contactJobTitle: interview.contact.jobTitle,
                contactIndustry: interview.contact.industry,
                userGoals: formData.keyInsights || undefined,
            });
            await informationalInterviewApi.updateInterview(interview.id, {
                preparationFramework: result.data.framework,
            });
            const updated = await informationalInterviewApi.getInterview(interview.id);
            setInterview(updated);
        } catch (error: any) {
            console.error('Failed to generate preparation:', error);
            alert(error?.message || 'Failed to generate preparation framework');
        } finally {
            setGenerating(null);
        }
    };

    const handleGenerateFollowUp = async () => {
        if (!interview.contact) {
            alert('Contact information is required');
            return;
        }

        try {
            setGenerating('followup');
            const result = await generateFollowUpTemplate({
                contactId: interview.contactId,
                contactName: interview.contact.fullName,
                interviewDate: interview.scheduledDate || interview.completedDate,
                keyInsights: formData.keyInsights || followUpPrompt || undefined,
                nextSteps: formData.outcome || undefined,
            });
            await informationalInterviewApi.updateInterview(interview.id, {
                followUpTemplate: result.data.template,
            });
            const updated = await informationalInterviewApi.getInterview(interview.id);
            setInterview(updated);
        } catch (error: any) {
            console.error('Failed to generate follow-up:', error);
            alert(error?.message || 'Failed to generate follow-up template');
        } finally {
            setGenerating(null);
        }
    };

    const handleMarkOutreachSent = async () => {
        try {
            await informationalInterviewApi.updateInterview(interview.id, {
                outreachSentDate: new Date().toISOString(),
            });
            const updated = await informationalInterviewApi.getInterview(interview.id);
            setInterview(updated);
            // Update interaction history
            if (updated.outreachTemplate && updated.outreachSentDate) {
                const newHistory: InteractionHistory = {
                    id: `outreach-${Date.now()}`,
                    type: 'outreach',
                    message: updated.outreachTemplate,
                    sentDate: updated.outreachSentDate,
                };
                setInteractionHistory((prev) => [
                    newHistory,
                    ...prev.filter((h) => h.type !== 'outreach' || h.id !== 'outreach-1'),
                ]);
            }
        } catch (error: any) {
            console.error('Failed to update outreach sent date:', error);
        }
    };

    const handleMarkFollowUpSent = async () => {
        try {
            await informationalInterviewApi.updateInterview(interview.id, {
                followUpSentDate: new Date().toISOString(),
            });
            const updated = await informationalInterviewApi.getInterview(interview.id);
            setInterview(updated);
            // Update interaction history
            if (updated.followUpTemplate && updated.followUpSentDate) {
                const newHistory: InteractionHistory = {
                    id: `followup-${Date.now()}`,
                    type: 'followup',
                    message: updated.followUpTemplate,
                    sentDate: updated.followUpSentDate,
                };
                setInteractionHistory((prev) => [
                    newHistory,
                    ...prev.filter((h) => h.type !== 'followup' || h.id !== 'followup-1'),
                ]);
            }
        } catch (error: any) {
            console.error('Failed to update follow-up sent date:', error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">Informational Interview</h1>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge className={STATUS_COLORS[interview.status] || 'bg-gray-100 text-gray-800'}>
                                {STATUS_LABELS[interview.status] || interview.status}
                            </Badge>
                            {interview.contact && (
                                <span className="text-muted-foreground">
                                    with {interview.contact.fullName}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <Button onClick={handleSave} disabled={loading}>
                    {loading ? (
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
            </div>

            <Tabs defaultValue="details" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="outreach">Outreach</TabsTrigger>
                    <TabsTrigger value="preparation">Preparation</TabsTrigger>
                    <TabsTrigger value="notes">Notes & Insights</TabsTrigger>
                    <TabsTrigger value="followup">Follow-Up</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Contact Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {interview.contact && (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <span className="font-medium">{interview.contact.fullName}</span>
                                    </div>
                                    {interview.contact.company && (
                                        <div className="flex items-center gap-2">
                                            <Building2 className="h-4 w-4 text-muted-foreground" />
                                            <span>{interview.contact.company}</span>
                                            {interview.contact.jobTitle && (
                                                <span className="text-muted-foreground">• {interview.contact.jobTitle}</span>
                                            )}
                                        </div>
                                    )}
                                    {interview.contact.email && (
                                        <div className="flex items-center gap-2">
                                            <Mail className="h-4 w-4 text-muted-foreground" />
                                            <span>{interview.contact.email}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Interview Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Status</Label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    >
                                        <option value="requested">Requested</option>
                                        <option value="scheduled">Scheduled</option>
                                        <option value="completed">Completed</option>
                                        <option value="cancelled">Cancelled</option>
                                        <option value="declined">Declined</option>
                                        <option value="no_response">No Response</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Interview Type</Label>
                                    <select
                                        value={formData.interviewType}
                                        onChange={(e) => setFormData({ ...formData, interviewType: e.target.value })}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    >
                                        <option value="">Select type</option>
                                        <option value="phone">Phone</option>
                                        <option value="video">Video</option>
                                        <option value="in_person">In Person</option>
                                        <option value="coffee_chat">Coffee Chat</option>
                                        <option value="lunch">Lunch</option>
                                        <option value="virtual">Virtual</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Scheduled Date & Time</Label>
                                    <Input
                                        type="datetime-local"
                                        value={formData.scheduledDate}
                                        onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Duration (minutes)</Label>
                                    <Input
                                        type="number"
                                        value={formData.durationMinutes}
                                        onChange={(e) =>
                                            setFormData({ ...formData, durationMinutes: parseInt(e.target.value) || 30 })
                                        }
                                        min={15}
                                        max={120}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Location / Meeting Link</Label>
                                <Input
                                    value={formData.location || formData.meetingLink}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            location: e.target.value,
                                            meetingLink: e.target.value,
                                        })
                                    }
                                    placeholder="Location or video call link"
                                />
                            </div>

                            {formData.status === 'completed' && (
                                <div className="space-y-2">
                                    <Label>Completed Date</Label>
                                    <Input
                                        type="datetime-local"
                                        value={formData.completedDate}
                                        onChange={(e) => setFormData({ ...formData, completedDate: e.target.value })}
                                    />
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="outreach" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Outreach Message</CardTitle>
                                <div className="flex gap-2">
                                    {interview.outreachTemplate && (
                                        <>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleCopy(interview.outreachTemplate!, 'outreach')}
                                            >
                                                {copied === 'outreach' ? (
                                                    <>
                                                        <Check className="h-4 w-4 mr-2" />
                                                        Copied!
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="h-4 w-4 mr-2" />
                                                        Copy
                                                    </>
                                                )}
                                            </Button>
                                            {!interview.outreachSentDate && (
                                                <Button onClick={handleMarkOutreachSent} variant="outline" size="sm">
                                                    Mark as Sent
                                                </Button>
                                            )}
                                        </>
                                    )}
                                    <Button
                                        variant="default"
                                        size="sm"
                                        onClick={handleGenerateOutreach}
                                        disabled={generating === 'outreach'}
                                        className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
                                    >
                                        {generating === 'outreach' ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="h-4 w-4 mr-2" />
                                                {interview.outreachTemplate ? 'Regenerate with AI' : 'Generate with AI'}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {interview.outreachTemplate ? (
                                <div className="space-y-4">
                                    <Textarea
                                        value={interview.outreachTemplate}
                                        readOnly
                                        rows={12}
                                        className="font-mono text-sm"
                                    />
                                    {interview.outreachSentDate && (
                                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                                            <Clock className="h-4 w-4" />
                                            Sent on {new Date(interview.outreachSentDate).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-sm">
                                    Click "Generate" to create a personalized outreach message.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    {interactionHistory.filter((h) => h.type === 'outreach').length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Interaction History</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {interactionHistory
                                    .filter((h) => h.type === 'outreach')
                                    .map((interaction) => (
                                        <div key={interaction.id} className="border rounded-lg p-4 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <Badge variant="outline">Outreach</Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    {new Date(interaction.sentDate).toLocaleString()}
                                                </span>
                                            </div>
                                            <p className="text-sm whitespace-pre-wrap">{interaction.message}</p>
                                        </div>
                                    ))}
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="preparation" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Preparation Framework</CardTitle>
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={handleGeneratePreparation}
                                    disabled={generating === 'preparation'}
                                    className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
                                >
                                    {generating === 'preparation' ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="h-4 w-4 mr-2" />
                                            {interview.preparationFramework ? 'Regenerate with AI' : 'Generate with AI'}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {interview.preparationFramework ? (
                                <div className="space-y-4">
                                    <div
                                        className="prose max-w-none bg-muted p-4 rounded-lg"
                                        dangerouslySetInnerHTML={{
                                            __html: markdownToHtml(interview.preparationFramework),
                                        }}
                                    />
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-sm">
                                    Click "Generate" to create a comprehensive preparation guide.
                                </p>
                            )}
                            <div className="mt-4 space-y-2">
                                <Label>Preparation Notes</Label>
                                <Textarea
                                    value={formData.preparationNotes}
                                    onChange={(e) => setFormData({ ...formData, preparationNotes: e.target.value })}
                                    rows={4}
                                    placeholder="Add your own preparation notes..."
                                />
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="notes" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Interview Notes & Insights</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Interview Notes</Label>
                                <Textarea
                                    value={formData.interviewNotes}
                                    onChange={(e) => setFormData({ ...formData, interviewNotes: e.target.value })}
                                    rows={6}
                                    placeholder="Notes from the interview..."
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Key Insights</Label>
                                <Textarea
                                    value={formData.keyInsights}
                                    onChange={(e) => setFormData({ ...formData, keyInsights: e.target.value })}
                                    rows={4}
                                    placeholder="What did you learn from this conversation?"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Industry Intelligence</Label>
                                <Textarea
                                    value={formData.industryIntelligence}
                                    onChange={(e) => setFormData({ ...formData, industryIntelligence: e.target.value })}
                                    rows={4}
                                    placeholder="Industry trends, company insights, etc."
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Relationship Outcome</Label>
                                    <select
                                        value={formData.relationshipOutcome}
                                        onChange={(e) => setFormData({ ...formData, relationshipOutcome: e.target.value })}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    >
                                        <option value="">Select outcome</option>
                                        <option value="positive">Positive</option>
                                        <option value="neutral">Neutral</option>
                                        <option value="needs_follow_up">Needs Follow-Up</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Overall Outcome</Label>
                                    <Input
                                        value={formData.outcome}
                                        onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                                        placeholder="e.g., Referral received, Job opportunity"
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="followup" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Follow-Up Message</CardTitle>
                                <div className="flex gap-2">
                                    {interview.followUpTemplate && (
                                        <>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleCopy(interview.followUpTemplate!, 'followup')}
                                            >
                                                {copied === 'followup' ? (
                                                    <>
                                                        <Check className="h-4 w-4 mr-2" />
                                                        Copied!
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="h-4 w-4 mr-2" />
                                                        Copy
                                                    </>
                                                )}
                                            </Button>
                                            {!interview.followUpSentDate && (
                                                <Button onClick={handleMarkFollowUpSent} variant="outline" size="sm">
                                                    Mark as Sent
                                                </Button>
                                            )}
                                        </>
                                    )}
                                    <Button
                                        variant="default"
                                        size="sm"
                                        onClick={handleGenerateFollowUp}
                                        disabled={generating === 'followup'}
                                        className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
                                    >
                                        {generating === 'followup' ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="h-4 w-4 mr-2" />
                                                {interview.followUpTemplate ? 'Regenerate with AI' : 'Generate with AI'}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Additional Context (Optional)</Label>
                                    <Textarea
                                        value={followUpPrompt}
                                        onChange={(e) => setFollowUpPrompt(e.target.value)}
                                        rows={3}
                                        placeholder="Add any additional context or specific points to include in the follow-up message..."
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        This will be used to personalize the follow-up message along with your interview notes.
                                    </p>
                                </div>

                                {interview.followUpTemplate ? (
                                    <div className="space-y-4">
                                        <Textarea
                                            value={interview.followUpTemplate}
                                            readOnly
                                            rows={12}
                                            className="font-mono text-sm"
                                        />
                                        {interview.followUpSentDate && (
                                            <p className="text-sm text-muted-foreground flex items-center gap-2">
                                                <Clock className="h-4 w-4" />
                                                Sent on {new Date(interview.followUpSentDate).toLocaleDateString()}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground text-sm">
                                        Click "Generate" to create a personalized follow-up message.
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {interactionHistory.filter((h) => h.type === 'followup').length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Interaction History</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {interactionHistory
                                    .filter((h) => h.type === 'followup')
                                    .map((interaction) => (
                                        <div key={interaction.id} className="border rounded-lg p-4 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <Badge variant="outline">Follow-Up</Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    {new Date(interaction.sentDate).toLocaleString()}
                                                </span>
                                            </div>
                                            <p className="text-sm whitespace-pre-wrap">{interaction.message}</p>
                                        </div>
                                    ))}
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
