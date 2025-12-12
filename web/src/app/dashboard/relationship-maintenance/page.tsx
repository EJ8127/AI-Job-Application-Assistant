'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Bell,
    Calendar,
    CheckCircle,
    Clock,
    Heart,
    Plus,
    Trash2,
    User,
    ArrowLeft,
    Sparkles,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SideBar } from '@/components/app-sidebar';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import {
    getRelationshipReminders,
    createRelationshipReminder,
    completeRelationshipReminder,
    snoozeRelationshipReminder,
    deleteRelationshipReminder,
    getRelationshipHealthScore,
    getEngagementHistory,
    generateRelationshipCheckIn,
    generateCongratulationsMessage,
    generateIndustryNewsMessage,
    generateThankYouMessage,
    generateRelationshipActivities,
    type RelationshipReminder,
    type RelationshipHealthScore,
    type ContactEngagement,
    type RelationshipActivity,
} from '@/lib/relationshipMaintenance.api';
import { getProfessionalContacts, type ProfessionalContact } from '@/lib/contacts.api';
import Link from 'next/link';

export default function RelationshipMaintenancePage() {
    const { user, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(false);
    const [reminders, setReminders] = useState<RelationshipReminder[]>([]);
    const [contacts, setContacts] = useState<ProfessionalContact[]>([]);
    const [selectedContact, setSelectedContact] = useState<string>('');
    const [reminderType, setReminderType] = useState<string>('check_in');
    const [customReminderType, setCustomReminderType] = useState<string>('');
    const [reminderDate, setReminderDate] = useState('');
    const [message, setMessage] = useState('');
    const [priority, setPriority] = useState(3);
    const [showCompleted, setShowCompleted] = useState(false);
    const [healthScores, setHealthScores] = useState<Record<string, RelationshipHealthScore>>({});
    const [generatingMessage, setGeneratingMessage] = useState(false);
    const [achievementInput, setAchievementInput] = useState<string>('');
    const [newsItemInput, setNewsItemInput] = useState<string>('');
    const [thankYouReasonInput, setThankYouReasonInput] = useState<string>('');
    const [engagements, setEngagements] = useState<Record<string, ContactEngagement[]>>({});
    const [showEngagementHistory, setShowEngagementHistory] = useState(false);
    const [activitySuggestions, setActivitySuggestions] = useState<Record<string, RelationshipActivity[]>>({});
    const [loadingActivities, setLoadingActivities] = useState(false);
    const [showActivities, setShowActivities] = useState(false);

    useEffect(() => {
        if (user) {
            loadData();
        }
    }, [user, showCompleted]);

    const loadData = async () => {
        setLoading(true);
        try {
            await Promise.all([loadReminders(), loadContacts()]);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadReminders = async () => {
        try {
            const data = await getRelationshipReminders({ completed: showCompleted ? undefined : false });
            setReminders(data);
        } catch (error) {
            console.error('Error loading reminders:', error);
        }
    };

    const loadContacts = async () => {
        try {
            const response = await getProfessionalContacts({ limit: 100 });
            setContacts(response.contacts);
        } catch (error) {
            console.error('Error loading contacts:', error);
        }
    };

    const loadHealthScore = async (contactId: string) => {
        if (healthScores[contactId]) return;

        try {
            const score = await getRelationshipHealthScore(contactId);
            setHealthScores(prev => ({ ...prev, [contactId]: score }));
        } catch (error) {
            console.error('Error loading health score:', error);
        }
    };

    const handleCreateReminder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedContact || !reminderDate) return;

        // Validate custom reminder type
        if (reminderType === 'custom' && !customReminderType.trim()) {
            alert('Please enter a custom reminder type');
            return;
        }

        // Prepare message: if custom type, prepend it to the message
        const finalMessage = reminderType === 'custom' && customReminderType
            ? `[${customReminderType}] ${message || ''}`.trim()
            : message;

        setLoading(true);
        try {
            await createRelationshipReminder({
                contactId: selectedContact,
                reminderType: reminderType, // Always send the enum value (e.g., 'custom')
                reminderDate,
                message: finalMessage,
                priority,
            });

            setSelectedContact('');
            setReminderType('check_in');
            setCustomReminderType('');
            setReminderDate('');
            setMessage('');
            setPriority(3);
            setAchievementInput('');
            setNewsItemInput('');
            setThankYouReasonInput('');

            await loadReminders();
        } catch (error) {
            console.error('Error creating reminder:', error);
            alert('Failed to create reminder');
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteReminder = async (reminderId: string, notes?: string) => {
        setLoading(true);
        try {
            const reminder = reminders.find(r => r.id === reminderId);
            await completeRelationshipReminder(reminderId, notes);

            // Clear cached health score for this contact to force reload
            if (reminder?.contact_id) {
                setHealthScores(prev => {
                    const updated = { ...prev };
                    delete updated[reminder.contact_id];
                    return updated;
                });
            }

            await loadReminders();

            // Reload health score for the contact
            if (reminder?.contact_id) {
                const score = await getRelationshipHealthScore(reminder.contact_id);
                setHealthScores(prev => ({ ...prev, [reminder.contact_id]: score }));
            }
        } catch (error) {
            console.error('Error completing reminder:', error);
            alert('Failed to complete reminder');
        } finally {
            setLoading(false);
        }
    };


    const handleDeleteReminder = async (reminderId: string) => {
        if (!confirm('Are you sure you want to delete this reminder?')) return;

        setLoading(true);
        try {
            const reminder = reminders.find(r => r.id === reminderId);
            await deleteRelationshipReminder(reminderId);
            await loadReminders();

            // If reminder was completed, refresh health score and engagement history
            if (reminder?.contact_id && reminder.completed) {
                // Clear cached health score to force reload
                setHealthScores(prev => {
                    const updated = { ...prev };
                    delete updated[reminder.contact_id];
                    return updated;
                });

                // Reload health score
                const score = await getRelationshipHealthScore(reminder.contact_id);
                setHealthScores(prev => ({ ...prev, [reminder.contact_id]: score }));

                // Reload engagement history
                const history = await getEngagementHistory(reminder.contact_id);
                setEngagements(prev => ({ ...prev, [reminder.contact_id]: history }));
            }
        } catch (error) {
            console.error('Error deleting reminder:', error);
            alert('Failed to delete reminder');
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateMessage = async () => {
        if (!selectedContact) {
            alert('Please select a contact first');
            return;
        }

        const contact = contacts.find(c => c.id === selectedContact);
        if (!contact) return;

        const currentType = reminderType === 'custom' && customReminderType
            ? customReminderType
            : reminderType;

        setGeneratingMessage(true);
        try {
            let result;

            switch (currentType) {
                case 'check_in':
                case 'follow_up':
                    result = await generateRelationshipCheckIn({
                        contactName: contact.fullName,
                        contactCompany: contact.company || undefined,
                        contactJobTitle: contact.jobTitle || undefined,
                        relationshipStrength: contact.relationshipStrength ?? undefined,
                        lastContactDate: contact.lastContactDate || undefined,
                    });
                    break;
                case 'congratulations':
                case 'birthday':
                case 'work_anniversary':
                    if (!achievementInput) {
                        alert('Please provide what you want to congratulate them on');
                        setGeneratingMessage(false);
                        return;
                    }
                    result = await generateCongratulationsMessage({
                        contactName: contact.fullName,
                        contactCompany: contact.company || undefined,
                        achievement: achievementInput,
                    });
                    break;
                case 'industry_news':
                    if (!newsItemInput) {
                        alert('Please provide the industry news you want to share');
                        setGeneratingMessage(false);
                        return;
                    }
                    result = await generateIndustryNewsMessage({
                        contactName: contact.fullName,
                        contactCompany: contact.company || undefined,
                        contactIndustry: contact.industry || undefined,
                        contactCompany: contact.company || undefined,
                        contactIndustry: contact.industry || undefined,
                        newsItem: newsItemInput,
                    });
                    break;
                case 'referral_thank_you':
                    if (!thankYouReasonInput) {
                        alert('Please provide what you want to thank them for');
                        setGeneratingMessage(false);
                        return;
                    }
                    result = await generateThankYouMessage({
                        contactName: contact.fullName,
                        contactCompany: contact.company || undefined,
                        reason: thankYouReasonInput,
                    });
                    break;
                default:
                    // For custom types, use check-in as the default template
                    result = await generateRelationshipCheckIn({
                        contactName: contact.fullName,
                        contactCompany: contact.company || undefined,
                        contactJobTitle: contact.jobTitle || undefined,
                        relationshipStrength: contact.relationshipStrength ?? undefined,
                        lastContactDate: contact.lastContactDate || undefined,
                    });
                    break;
            }

            if (result?.message) {
                setMessage(result.message);
            }
        } catch (error) {
            console.error('Error generating message:', error);
            alert('Failed to generate message');
        } finally {
            setGeneratingMessage(false);
        }
    };

    const handleLoadActivities = async () => {
        if (!selectedContact) {
            alert('Please select a contact first');
            return;
        }

        const contact = contacts.find(c => c.id === selectedContact);
        if (!contact) return;

        setLoadingActivities(true);
        try {
            const result = await generateRelationshipActivities({
                contactName: contact.fullName,
                contactCompany: contact.company || undefined,
                contactJobTitle: contact.jobTitle || undefined,
                contactIndustry: contact.industry || undefined,
                relationshipType: 'professional contact',
                relationshipStrength: contact.relationshipStrength ?? undefined,
                recentInteractions: healthScores[selectedContact]?.recentEngagements,
                daysSinceLastContact: healthScores[selectedContact]?.daysSinceLastContact,
            });

            if (result?.activities) {
                setActivitySuggestions(prev => ({ ...prev, [selectedContact]: result.activities }));
                setShowActivities(true);
            }
        } catch (error) {
            console.error('Error generating activity suggestions:', error);
            alert('Failed to generate activity suggestions');
        } finally {
            setLoadingActivities(false);
        }
    };

    const getReminderTypeColor = (type: string) => {
        const colors: Record<string, string> = {
            check_in: 'bg-blue-100 text-blue-800',
            follow_up: 'bg-green-100 text-green-800',
            birthday: 'bg-purple-100 text-purple-800',
            work_anniversary: 'bg-orange-100 text-orange-800',
            congratulations: 'bg-pink-100 text-pink-800',
            industry_news: 'bg-yellow-100 text-yellow-800',
            referral_thank_you: 'bg-teal-100 text-teal-800',
            custom: 'bg-gray-100 text-gray-800',
        };
        return colors[type] || colors.custom;
    };

    const getPriorityColor = (priority: number) => {
        if (priority >= 4) return 'bg-red-100 text-red-800';
        if (priority === 3) return 'bg-orange-100 text-orange-800';
        if (priority === 2) return 'bg-yellow-100 text-yellow-800';
        return 'bg-green-100 text-green-800';
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div>Loading...</div>
            </div>
        );
    }

    if (!user) {
        if (typeof window !== 'undefined') {
            window.location.href = '/';
        }
        return null;
    }

    const upcomingReminders = reminders.filter(r => !r.completed && new Date(r.reminder_date) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    const futureReminders = reminders.filter(r => !r.completed && new Date(r.reminder_date) > new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    const completedReminders = reminders.filter(r => r.completed);

    return (
        <SidebarProvider>
            <SideBar />
            <main className="flex-1 flex flex-col min-h-screen">
                <div className="flex items-center justify-between p-4 border-b">
                    <div className="flex items-center gap-3">
                        <SidebarTrigger />
                        <Link href="/dashboard/contacts">
                            <Button variant="ghost" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Back to Contacts
                            </Button>
                        </Link>
                    </div>
                </div>

                <div className="flex-1 overflow-auto p-6">
                    <div className="max-w-7xl mx-auto space-y-6">
                        {/* Header */}
                        <div className="flex items-center gap-3">
                            <Heart className="h-8 w-8 text-pink-500" />
                            <div>
                                <h1 className="text-3xl font-bold">Relationship Maintenance</h1>
                                <p className="text-muted-foreground">Stay connected with your professional network</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Create Reminder Form */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Plus className="h-5 w-5" />
                                        Create Reminder
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleCreateReminder} className="space-y-4">
                                        <div>
                                            <Label htmlFor="contact">Contact</Label>
                                            <Select value={selectedContact} onValueChange={async (value) => {
                                                setSelectedContact(value);
                                                loadHealthScore(value);
                                                // Load engagement history
                                                try {
                                                    const history = await getEngagementHistory(value);
                                                    setEngagements(prev => ({ ...prev, [value]: history }));
                                                } catch (error) {
                                                    console.error('Error loading engagement history:', error);
                                                }
                                            }}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a contact" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {contacts.map(contact => (
                                                        <SelectItem key={contact.id} value={contact.id}>
                                                            {contact.fullName} {contact.company && `- ${contact.company}`}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {selectedContact && healthScores[selectedContact] && (
                                            <Card className="border-2">
                                                <CardContent className="pt-4">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-sm font-medium">Relationship Health</span>
                                                        <Badge variant={healthScores[selectedContact].healthScore >= 70 ? 'default' : 'destructive'}>
                                                            {healthScores[selectedContact].healthScore}/100
                                                        </Badge>
                                                    </div>
                                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                                        <div
                                                            className={`h-2 rounded-full ${
                                                                healthScores[selectedContact].healthScore >= 70 ? 'bg-green-500' :
                                                                healthScores[selectedContact].healthScore >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                                                            }`}
                                                            style={{ width: `${healthScores[selectedContact].healthScore}%` }}
                                                        />
                                                    </div>
                                                    <p className="text-xs text-muted-foreground mt-2">
                                                        {healthScores[selectedContact].recommendation}
                                                    </p>
                                                    <div className="grid grid-cols-3 gap-2 mt-2 text-xs text-muted-foreground">
                                                        <div>
                                                            <div className="font-medium">Days Since Contact</div>
                                                            <div>{healthScores[selectedContact].daysSinceLastContact}</div>
                                                        </div>
                                                        <div>
                                                            <div className="font-medium">Total Interactions</div>
                                                            <div>{healthScores[selectedContact].interactionFrequency}</div>
                                                        </div>
                                                        <div>
                                                            <div className="font-medium">Recent (90d)</div>
                                                            <div>{healthScores[selectedContact].recentEngagements || 0}</div>
                                                        </div>
                                                    </div>
                                                    {engagements[selectedContact] && engagements[selectedContact].length > 0 && (
                                                        <div className="mt-3">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                className="w-full"
                                                                onClick={() => setShowEngagementHistory(!showEngagementHistory)}
                                                            >
                                                                {showEngagementHistory ? 'Hide' : 'View'} Engagement History ({engagements[selectedContact].length})
                                                            </Button>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        )}

                                        {showEngagementHistory && selectedContact && engagements[selectedContact] && (
                                            <Card className="border-2 border-blue-200">
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-sm">Engagement History</CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-2 max-h-60 overflow-y-auto">
                                                    {engagements[selectedContact].map((engagement) => (
                                                        <div key={engagement.id} className="text-xs border-l-2 border-blue-300 pl-3 py-1">
                                                            <div className="flex items-center justify-between">
                                                                <Badge variant="secondary" className="text-xs">
                                                                    {engagement.interactionType.replace('_', ' ')}
                                                                </Badge>
                                                                <span className="text-muted-foreground">
                                                                    {new Date(engagement.interactionDate).toLocaleDateString()}
                                                                </span>
                                                            </div>
                                                            {engagement.notes && (
                                                                <p className="text-muted-foreground mt-1">{engagement.notes}</p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </CardContent>
                                            </Card>
                                        )}

                                        {selectedContact && healthScores[selectedContact] && (
                                            <Card className="border-2 border-purple-200">
                                                <CardHeader className="pb-3">
                                                    <div className="flex items-center justify-between">
                                                        <CardTitle className="text-sm flex items-center gap-2">
                                                            <Sparkles className="h-4 w-4" />
                                                            Activity Suggestions
                                                        </CardTitle>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={handleLoadActivities}
                                                            disabled={loadingActivities}
                                                        >
                                                            {loadingActivities ? 'Generating...' : activitySuggestions[selectedContact] ? 'Refresh' : 'Generate'}
                                                        </Button>
                                                    </div>
                                                </CardHeader>
                                                {activitySuggestions[selectedContact] && showActivities && (
                                                    <CardContent className="space-y-3 max-h-80 overflow-y-auto">
                                                        {activitySuggestions[selectedContact].map((activity, index) => (
                                                            <div key={index} className="border-l-2 border-purple-300 pl-3 py-2 bg-purple-50 rounded-r">
                                                                <div className="flex items-start justify-between gap-2 mb-1">
                                                                    <span className="text-sm font-medium">{activity.title}</span>
                                                                    <Badge
                                                                        variant={
                                                                            activity.effort === 'low' ? 'default' :
                                                                            activity.effort === 'medium' ? 'secondary' :
                                                                            'destructive'
                                                                        }
                                                                        className="text-xs shrink-0"
                                                                    >
                                                                        {activity.effort} effort
                                                                    </Badge>
                                                                </div>
                                                                <p className="text-xs text-muted-foreground mb-1">{activity.description}</p>
                                                                <Badge variant="outline" className="text-xs">
                                                                    {activity.type}
                                                                </Badge>
                                                            </div>
                                                        ))}
                                                    </CardContent>
                                                )}
                                            </Card>
                                        )}

                                        <div>
                                            <Label htmlFor="reminderType">Reminder Type</Label>
                                            <Select value={reminderType} onValueChange={setReminderType}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="check_in">Check In</SelectItem>
                                                    <SelectItem value="follow_up">Follow Up</SelectItem>
                                                    <SelectItem value="birthday">Birthday</SelectItem>
                                                    <SelectItem value="work_anniversary">Work Anniversary</SelectItem>
                                                    <SelectItem value="congratulations">Congratulations</SelectItem>
                                                    <SelectItem value="industry_news">Industry News</SelectItem>
                                                    <SelectItem value="referral_thank_you">Referral Thank You</SelectItem>
                                                    <SelectItem value="custom">Custom</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {reminderType === 'custom' && (
                                            <div>
                                                <Label htmlFor="customReminderType">Custom Type</Label>
                                                <Input
                                                    id="customReminderType"
                                                    value={customReminderType}
                                                    onChange={(e) => setCustomReminderType(e.target.value)}
                                                    placeholder="e.g., Project Collaboration, Coffee Chat, etc."
                                                />
                                            </div>
                                        )}

                                        {(reminderType === 'congratulations' || reminderType === 'birthday' || reminderType === 'work_anniversary') && (
                                            <div>
                                                <Label htmlFor="achievementInput">
                                                    {reminderType === 'birthday' ? 'Birthday Message Context' :
                                                     reminderType === 'work_anniversary' ? 'Work Anniversary Details' :
                                                     'What to Congratulate'}
                                                </Label>
                                                <Input
                                                    id="achievementInput"
                                                    value={achievementInput}
                                                    onChange={(e) => setAchievementInput(e.target.value)}
                                                    placeholder={
                                                        reminderType === 'birthday' ? 'e.g., Their 30th birthday' :
                                                        reminderType === 'work_anniversary' ? 'e.g., 5 years at the company' :
                                                        'e.g., New promotion, project launch, etc.'
                                                    }
                                                />
                                            </div>
                                        )}

                                        {reminderType === 'industry_news' && (
                                            <div>
                                                <Label htmlFor="newsItemInput">Industry News to Share</Label>
                                                <Textarea
                                                    id="newsItemInput"
                                                    value={newsItemInput}
                                                    onChange={(e) => setNewsItemInput(e.target.value)}
                                                    placeholder="e.g., New AI regulations, market trends, etc."
                                                    rows={2}
                                                />
                                            </div>
                                        )}

                                        {reminderType === 'referral_thank_you' && (
                                            <div>
                                                <Label htmlFor="thankYouReasonInput">What to Thank Them For</Label>
                                                <Input
                                                    id="thankYouReasonInput"
                                                    value={thankYouReasonInput}
                                                    onChange={(e) => setThankYouReasonInput(e.target.value)}
                                                    placeholder="e.g., Referral, introduction, advice, etc."
                                                />
                                            </div>
                                        )}

                                        <div>
                                            <Label htmlFor="reminderDate">Reminder Date</Label>
                                            <Input
                                                id="reminderDate"
                                                type="date"
                                                value={reminderDate}
                                                onChange={(e) => setReminderDate(e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="priority">Priority</Label>
                                            <Select value={priority.toString()} onValueChange={(v) => setPriority(parseInt(v))}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="1">Low</SelectItem>
                                                    <SelectItem value="2">Medium-Low</SelectItem>
                                                    <SelectItem value="3">Medium</SelectItem>
                                                    <SelectItem value="4">Medium-High</SelectItem>
                                                    <SelectItem value="5">High</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <Label htmlFor="message">Message</Label>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={handleGenerateMessage}
                                                    disabled={!selectedContact || generatingMessage}
                                                    className="bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600"
                                                >
                                                    <Sparkles className="h-3 w-3 mr-1" />
                                                    {generatingMessage ? 'Generating...' : 'Generate with AI'}
                                                </Button>
                                            </div>
                                            <Textarea
                                                id="message"
                                                value={message}
                                                onChange={(e) => setMessage(e.target.value)}
                                                placeholder="Optional message or notes..."
                                                rows={4}
                                                disabled={generatingMessage}
                                            />
                                            {generatingMessage && (
                                                <p className="text-xs text-muted-foreground mt-1">Generating message...</p>
                                            )}
                                        </div>

                                        <Button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-600 text-white" disabled={loading}>
                                            {loading ? 'Creating...' : 'Create Reminder'}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            {/* Reminders List */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-lg">Your Reminders</h3>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setShowCompleted(!showCompleted)}
                                    >
                                        {showCompleted ? 'Hide Completed' : 'Show Completed'}
                                    </Button>
                                </div>

                                {loading && reminders.length === 0 ? (
                                    <div className="text-center py-8">
                                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                                    </div>
                                ) : (
                                    <>
                                        {/* Upcoming Reminders */}
                                        {upcomingReminders.length > 0 && (
                                            <Card className="border-orange-200 bg-orange-50">
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-sm flex items-center gap-2">
                                                        <Bell className="h-4 w-4 text-orange-600" />
                                                        Upcoming ({upcomingReminders.length})
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-2">
                                                    {upcomingReminders.map(reminder => (
                                                        <Card key={reminder.id} className="bg-white">
                                                            <CardContent className="p-3">
                                                                <div className="flex items-start justify-between">
                                                                    <div className="flex-1">
                                                                        <div className="flex items-center gap-2 mb-1">
                                                                            <User className="h-4 w-4" />
                                                                            <span className="font-medium">{reminder.professional_contacts.fullName}</span>
                                                                        </div>
                                                                        <div className="flex gap-2 mb-2">
                                                                            <Badge className={getReminderTypeColor(reminder.reminder_type)}>
                                                                                {reminder.reminder_type.replace('_', ' ')}
                                                                            </Badge>
                                                                            <Badge className={getPriorityColor(reminder.priority)}>
                                                                                Priority {reminder.priority}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                                                                            <Calendar className="h-3 w-3" />
                                                                            {new Date(reminder.reminder_date).toLocaleDateString()}
                                                                        </div>
                                                                        {reminder.message && (
                                                                            <p className="text-sm text-muted-foreground">{reminder.message}</p>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex gap-1 ml-2">
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => handleCompleteReminder(reminder.id)}
                                                                            title="Complete"
                                                                        >
                                                                            <CheckCircle className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => handleDeleteReminder(reminder.id)}
                                                                            title="Delete"
                                                                        >
                                                                            <Trash2 className="h-4 w-4 text-destructive" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </CardContent>
                                                        </Card>
                                                    ))}
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Future Reminders */}
                                        {futureReminders.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-sm flex items-center gap-2">
                                                        <Calendar className="h-4 w-4" />
                                                        Future ({futureReminders.length})
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-2">
                                                    {futureReminders.map(reminder => (
                                                        <Card key={reminder.id}>
                                                            <CardContent className="p-3">
                                                                <div className="flex items-start justify-between">
                                                                    <div className="flex-1">
                                                                        <div className="flex items-center gap-2 mb-1">
                                                                            <User className="h-4 w-4" />
                                                                            <span className="font-medium">{reminder.professional_contacts.fullName}</span>
                                                                        </div>
                                                                        <div className="flex gap-2 mb-2">
                                                                            <Badge className={getReminderTypeColor(reminder.reminder_type)}>
                                                                                {reminder.reminder_type.replace('_', ' ')}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                                            <Calendar className="h-3 w-3" />
                                                                            {new Date(reminder.reminder_date).toLocaleDateString()}
                                                                        </div>
                                                                    </div>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={() => handleDeleteReminder(reminder.id)}
                                                                    >
                                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                                    </Button>
                                                                </div>
                                                            </CardContent>
                                                        </Card>
                                                    ))}
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Completed Reminders */}
                                        {showCompleted && completedReminders.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-sm flex items-center gap-2">
                                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                                        Completed ({completedReminders.length})
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-2">
                                                    {completedReminders.map(reminder => (
                                                        <Card key={reminder.id} className="opacity-60">
                                                            <CardContent className="p-3">
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-2">
                                                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                                                        <span className="font-medium">{reminder.professional_contacts.fullName}</span>
                                                                        <Badge variant="secondary" className="text-xs">
                                                                            {new Date(reminder.completed_date!).toLocaleDateString()}
                                                                        </Badge>
                                                                    </div>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={() => handleDeleteReminder(reminder.id)}
                                                                        title="Delete"
                                                                    >
                                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                                    </Button>
                                                                </div>
                                                            </CardContent>
                                                        </Card>
                                                    ))}
                                                </CardContent>
                                            </Card>
                                        )}

                                        {reminders.length === 0 && (
                                            <Card>
                                                <CardContent className="text-center py-8">
                                                    <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                                                    <p className="text-muted-foreground">No reminders yet</p>
                                                    <p className="text-sm text-muted-foreground mt-1">Create your first reminder to get started</p>
                                                </CardContent>
                                            </Card>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </SidebarProvider>
    );
}
