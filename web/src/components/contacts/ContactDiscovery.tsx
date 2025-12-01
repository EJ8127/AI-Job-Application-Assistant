'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
    getSuggestedContacts,
    initiateOutreach,
    generateOutreachMessage,
    type SuggestedContact,
} from '@/lib/contactDiscovery.api';
import { Linkedin, Users, Building2, Briefcase, Sparkles, ArrowRight, Send, X, Wand2 } from 'lucide-react';

interface ContactDiscoveryProps {
    onClose: () => void;
    onContactAdded?: () => void;
}

export default function ContactDiscovery({ onClose, onContactAdded }: ContactDiscoveryProps) {
    const [suggestions, setSuggestions] = useState<SuggestedContact[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedContact, setSelectedContact] = useState<SuggestedContact | null>(null);
    const [outreachMessage, setOutreachMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [diversityFocused, setDiversityFocused] = useState(false);
    const [showDialog, setShowDialog] = useState(false);
    const [generatingMessage, setGeneratingMessage] = useState(false);

    useEffect(() => {
        loadSuggestions();
    }, [diversityFocused]);

    const loadSuggestions = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getSuggestedContacts({
                limit: 10,
                diversityFocused,
            });
            setSuggestions(data);
        } catch (err: any) {
            console.error('Error loading suggestions:', err);
            setError(err.message || 'Failed to load contact suggestions');
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = (contact: SuggestedContact) => {
        setSelectedContact(contact);
        setOutreachMessage('');
        setShowDialog(true);
    };

    const handleGenerateMessage = async () => {
        if (!selectedContact) return;

        try {
            setGeneratingMessage(true);
            setError(null);

            const generatedMessage = await generateOutreachMessage({
                contactName: selectedContact.fullName,
                contactCompany: selectedContact.company,
                contactJobTitle: selectedContact.jobTitle,
                contactIndustry: selectedContact.industry,
                connectionPaths: selectedContact.connectionPath,
            });

            setOutreachMessage(generatedMessage);
        } catch (err: any) {
            console.error('Error generating message:', err);
            setError(err.message || 'Failed to generate message');
        } finally {
            setGeneratingMessage(false);
        }
    };

    const handleSendOutreach = async () => {
        if (!selectedContact || !outreachMessage.trim()) return;

        try {
            setSending(true);

            // For mock contacts, pass the full contact data so it can be saved to database
            const contactData = selectedContact.id.startsWith('mock-') ? {
                fullName: selectedContact.fullName,
                firstName: selectedContact.fullName.split(' ')[0],
                lastName: selectedContact.fullName.split(' ').slice(1).join(' '),
                company: selectedContact.company,
                jobTitle: selectedContact.jobTitle,
                industry: selectedContact.industry,
                linkedinUrl: selectedContact.linkedinUrl,
            } : undefined;

            await initiateOutreach(
                selectedContact.id,
                outreachMessage,
                'initial_outreach',
                contactData
            );

            setOutreachMessage('');
            setSelectedContact(null);
            setShowDialog(false);
            loadSuggestions(); // Refresh to remove contacted person from suggestions
            if (onContactAdded) {
                onContactAdded();
            }
        } catch (err: any) {
            console.error('Error sending outreach:', err);
            setError(err.message || 'Failed to send outreach');
        } finally {
            setSending(false);
        }
    };

    const getScoreColor = (score: number) => {
        if (score >= 80) return 'bg-green-100 text-green-800 border-green-200';
        if (score >= 60) return 'bg-blue-100 text-blue-800 border-blue-200';
        if (score >= 40) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        return 'bg-gray-100 text-gray-800 border-gray-200';
    };

    return (
        <>
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Discover New Contacts</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        AI-powered practice contacts based on your career goals
                    </p>
                    <p className="text-xs text-orange-600 mt-1 font-medium">
                        These are fictional practice contacts for networking skill development
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant={diversityFocused ? 'outline' : 'default'}
                        size="sm"
                        onClick={() => setDiversityFocused(false)}
                    >
                        Industry Focused
                    </Button>
                    <Button
                        variant={diversityFocused ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setDiversityFocused(true)}
                    >
                        Diversity Focused
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose}>
                        <X className="h-4 w-4 mr-1" />
                        Close
                    </Button>
                </div>
            </div>

            {error && (
                <Alert variant="destructive" className="mb-6">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {loading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[...Array(6)].map((_, i) => (
                        <Card key={i}>
                            <CardHeader>
                                <Skeleton className="h-6 w-3/4 mb-2" />
                                <Skeleton className="h-4 w-1/2" />
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-20 w-full" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : suggestions.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                        <p className="text-lg font-medium mb-2">No suggestions available</p>
                        <p className="text-sm text-muted-foreground">
                            Add job applications and networking goals to receive personalized contact suggestions
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {suggestions.map((contact) => (
                        <Card key={contact.id} className="hover:shadow-lg transition-shadow">
                            <CardHeader>
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <CardTitle className="text-base mb-1">{contact.fullName}</CardTitle>
                                        {contact.jobTitle && (
                                            <CardDescription className="flex items-center gap-1 text-xs">
                                                <Briefcase className="h-3 w-3" />
                                                {contact.jobTitle}
                                            </CardDescription>
                                        )}
                                    </div>
                                    <Badge className={`${getScoreColor(contact.connectionScore)} border text-xs`}>
                                        {contact.connectionScore}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {contact.company && (
                                    <div className="flex items-center gap-2 text-xs">
                                        <Building2 className="h-3 w-3 text-muted-foreground" />
                                        <span>{contact.company}</span>
                                    </div>
                                )}
                                {contact.industry && (
                                    <div className="flex items-center gap-2 text-xs">
                                        <Sparkles className="h-3 w-3 text-muted-foreground" />
                                        <span>{contact.industry}</span>
                                    </div>
                                )}

                                <Separator />

                                <div className="space-y-1">
                                    <p className="text-xs font-medium">Why connect:</p>
                                    <ul className="space-y-1">
                                        {contact.connectionReason.slice(0, 2).map((reason, idx) => (
                                            <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1">
                                                <ArrowRight className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                                <span>{reason}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {contact.aiRecommendation && (
                                    <div className="bg-blue-50 p-2 rounded-md">
                                        <p className="text-xs font-medium text-blue-900 mb-1">AI Insight</p>
                                        <p className="text-xs text-blue-800">{contact.aiRecommendation}</p>
                                    </div>
                                )}

                                <div className="flex gap-2 pt-2">
                                    {contact.linkedinUrl && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1 text-xs h-8"
                                            onClick={() => window.open(contact.linkedinUrl, '_blank')}
                                        >
                                            <Linkedin className="h-3 w-3 mr-1" />
                                            LinkedIn
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        className="flex-1 text-xs h-8"
                                        onClick={() => handleViewDetails(contact)}
                                    >
                                        <Send className="h-3 w-3 mr-1" />
                                        Connect
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{selectedContact?.fullName}</DialogTitle>
                        <DialogDescription>
                            {selectedContact?.jobTitle} {selectedContact?.company && `at ${selectedContact.company}`}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedContact && (
                        <div className="space-y-6">
                            {selectedContact.connectionPath && selectedContact.connectionPath.length > 0 && (
                                <div>
                                    <h3 className="font-medium mb-3">Connection Paths</h3>
                                    <div className="space-y-2">
                                        {selectedContact.connectionPath.map((path, idx) => (
                                            <div key={idx} className="bg-blue-50 border border-blue-200 p-3 rounded-md">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Badge variant="outline" className="capitalize">{path.type.replace('_', ' ')}</Badge>
                                                    {path.through && (
                                                        <span className="text-xs text-muted-foreground">via {path.through}</span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-gray-700">{path.details}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="font-medium">Send Connection Request</h3>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleGenerateMessage}
                                        disabled={generatingMessage}
                                        className="text-xs"
                                    >
                                        <Wand2 className="h-3 w-3 mr-1" />
                                        {generatingMessage ? 'Generating...' : 'AI Generate'}
                                    </Button>
                                </div>
                                <Textarea
                                    placeholder="Write a personalized message or click 'AI Generate' to create one..."
                                    value={outreachMessage}
                                    onChange={(e) => setOutreachMessage(e.target.value)}
                                    rows={6}
                                    className="mb-3"
                                />
                                <Button
                                    onClick={handleSendOutreach}
                                    disabled={sending || !outreachMessage.trim()}
                                    className="w-full"
                                >
                                    {sending ? 'Sending...' : 'Send Outreach & Add to Contacts'}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
