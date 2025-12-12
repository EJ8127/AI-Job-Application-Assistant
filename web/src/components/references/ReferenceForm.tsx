'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
    createProfessionalReference,
    updateProfessionalReference,
    type ProfessionalReference,
} from '@/lib/reference.api';
import { getProfessionalContacts, type ProfessionalContact } from '@/lib/contacts.api';

interface ReferenceFormProps {
    reference?: ProfessionalReference | null;
    onSuccess: () => void;
    onCancel: () => void;
}

const REFERENCE_TYPES = [
    { value: 'professional', label: 'Professional' },
    { value: 'academic', label: 'Academic' },
    { value: 'personal', label: 'Personal' },
    { value: 'character', label: 'Character' },
];

const CONTACT_METHODS = [
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Phone' },
    { value: 'either', label: 'Either' },
];

const BEST_FOR_OPTIONS = [
    'Software Engineering',
    'Technical Skills',
    'Leadership',
    'Teamwork',
    'Communication',
    'Problem Solving',
    'Project Management',
    'Research',
    'Teaching',
    'Character Reference',
];

export default function ReferenceForm({
    reference,
    onSuccess,
    onCancel,
}: ReferenceFormProps) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [contacts, setContacts] = useState<ProfessionalContact[]>([]);
    const [loadingContacts, setLoadingContacts] = useState(true);

    const [formData, setFormData] = useState({
        contactId: reference?.contactId || (reference as any)?.contact_id || '',
        referenceType: reference?.referenceType || (reference as any)?.reference_type || 'professional',
        relationship: reference?.relationship || '',
        yearsKnown: (reference?.yearsKnown || (reference as any)?.years_known)?.toString() || '',
        willingToProvide: reference?.willingToProvide ?? (reference as any)?.willing_to_provide ?? true,
        preferredContact: reference?.preferredContact || (reference as any)?.preferred_contact || '',
        bestFor: reference?.bestFor || (reference as any)?.best_for || [],
        preparationNotes: reference?.preparationNotes || (reference as any)?.preparation_notes || '',
        availabilityNotes: reference?.availabilityNotes || (reference as any)?.availability_notes || '',
        isActive: reference?.isActive ?? (reference as any)?.is_active ?? true,
    });

    const [bestForInput, setBestForInput] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        loadContacts();
    }, []);

    const loadContacts = async () => {
        try {
            const response = await getProfessionalContacts({ limit: 1000 });
            setContacts(response.contacts);
        } catch (error) {
            console.error('Failed to load contacts:', error);
        } finally {
            setLoadingContacts(false);
        }
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.contactId) {
            newErrors.contactId = 'Please select a contact';
        }
        if (!formData.relationship.trim()) {
            newErrors.relationship = 'Relationship description is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validate()) return;

        setLoading(true);
        try {
            const data: any = {
                contactId: formData.contactId,
                referenceType: formData.referenceType as any,
                relationship: formData.relationship,
                yearsKnown: formData.yearsKnown ? parseInt(formData.yearsKnown) : undefined,
                willingToProvide: formData.willingToProvide,
                preferredContact: formData.preferredContact || undefined,
                bestFor: formData.bestFor,
                preparationNotes: formData.preparationNotes || undefined,
                availabilityNotes: formData.availabilityNotes || undefined,
                isActive: formData.isActive,
            };

            if (reference) {
                await updateProfessionalReference(reference.id, data);
            } else {
                await createProfessionalReference(data);
            }

            onSuccess();
        } catch (error: any) {
            alert(error.message || 'Failed to save reference');
        } finally {
            setLoading(false);
        }
    };

    const addBestFor = (value: string) => {
        if (value && !formData.bestFor.includes(value)) {
            setFormData({
                ...formData,
                bestFor: [...formData.bestFor, value],
            });
            setBestForInput('');
        }
    };

    const removeBestFor = (value: string) => {
        setFormData({
            ...formData,
            bestFor: formData.bestFor.filter((item: string) => item !== value),
        });
    };

    const selectedContact = contacts.find(c => c.id === formData.contactId);

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    {reference ? 'Edit Reference' : 'Add New Reference'}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Contact Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="contactId">
                            Contact <span className="text-red-500">*</span>
                        </Label>
                        <Select
                            value={formData.contactId}
                            onValueChange={(value) =>
                                setFormData({ ...formData, contactId: value })
                            }
                            disabled={!!reference}
                        >
                            <SelectTrigger id="contactId">
                                <SelectValue placeholder="Select a contact" />
                            </SelectTrigger>
                            <SelectContent>
                                {loadingContacts ? (
                                    <SelectItem value="loading" disabled>
                                        Loading contacts...
                                    </SelectItem>
                                ) : contacts.length === 0 ? (
                                    <SelectItem value="none" disabled>
                                        No contacts available
                                    </SelectItem>
                                ) : (
                                    contacts.map((contact) => (
                                        <SelectItem key={contact.id} value={contact.id}>
                                            {contact.fullName} {contact.company && `- ${contact.company}`}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                        {errors.contactId && (
                            <p className="text-sm text-red-600">{errors.contactId}</p>
                        )}
                        {selectedContact && (
                            <div className="text-sm text-gray-600 mt-2">
                                {selectedContact.email && <div>Email: {selectedContact.email}</div>}
                                {selectedContact.phone && <div>Phone: {selectedContact.phone}</div>}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Reference Type */}
                        <div className="space-y-2">
                            <Label htmlFor="referenceType">Reference Type</Label>
                            <Select
                                value={formData.referenceType}
                                onValueChange={(value) =>
                                    setFormData({ ...formData, referenceType: value })
                                }
                            >
                                <SelectTrigger id="referenceType">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {REFERENCE_TYPES.map((type) => (
                                        <SelectItem key={type.value} value={type.value}>
                                            {type.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Years Known */}
                        <div className="space-y-2">
                            <Label htmlFor="yearsKnown">Years Known</Label>
                            <Input
                                id="yearsKnown"
                                type="number"
                                min="0"
                                value={formData.yearsKnown}
                                onChange={(e) =>
                                    setFormData({ ...formData, yearsKnown: e.target.value })
                                }
                                placeholder="e.g., 5"
                            />
                        </div>
                    </div>

                    {/* Relationship */}
                    <div className="space-y-2">
                        <Label htmlFor="relationship">
                            Relationship <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="relationship"
                            value={formData.relationship}
                            onChange={(e) =>
                                setFormData({ ...formData, relationship: e.target.value })
                            }
                            placeholder="e.g., Former Manager, Professor, Colleague"
                        />
                        {errors.relationship && (
                            <p className="text-sm text-red-600">{errors.relationship}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Preferred Contact Method */}
                        <div className="space-y-2">
                            <Label htmlFor="preferredContact">Preferred Contact Method</Label>
                            <Select
                                value={formData.preferredContact}
                                onValueChange={(value) =>
                                    setFormData({ ...formData, preferredContact: value })
                                }
                            >
                                <SelectTrigger id="preferredContact">
                                    <SelectValue placeholder="Select preferred method" />
                                </SelectTrigger>
                                <SelectContent>
                                    {CONTACT_METHODS.map((method) => (
                                        <SelectItem key={method.value} value={method.value}>
                                            {method.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Willing to Provide */}
                        <div className="space-y-2">
                            <Label>Status</Label>
                            <div className="flex gap-4 items-center pt-2">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.willingToProvide}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                willingToProvide: e.target.checked,
                                            })
                                        }
                                        className="w-4 h-4"
                                    />
                                    <span className="text-sm">Willing to provide</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.isActive}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                isActive: e.target.checked,
                                            })
                                        }
                                        className="w-4 h-4"
                                    />
                                    <span className="text-sm">Active</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Best For */}
                    <div className="space-y-2">
                        <Label htmlFor="bestFor">Best For (Skills/Areas)</Label>
                        <div className="flex gap-2">
                            <Input
                                id="bestFor"
                                value={bestForInput}
                                onChange={(e) => setBestForInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addBestFor(bestForInput);
                                    }
                                }}
                                placeholder="Type and press Enter to add"
                            />
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {BEST_FOR_OPTIONS.map((option) => (
                                <Button
                                    key={option}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => addBestFor(option)}
                                    disabled={formData.bestFor.includes(option)}
                                >
                                    {option}
                                </Button>
                            ))}
                        </div>
                        {formData.bestFor.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                                {formData.bestFor.map((item: string) => (
                                    <Badge key={item} variant="secondary">
                                        {item}
                                        <button
                                            type="button"
                                            onClick={() => removeBestFor(item)}
                                            className="ml-2 hover:text-red-600"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Preparation Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="preparationNotes">Preparation Notes</Label>
                        <Textarea
                            id="preparationNotes"
                            value={formData.preparationNotes}
                            onChange={(e) =>
                                setFormData({ ...formData, preparationNotes: e.target.value })
                            }
                            placeholder="Key points to highlight, specific projects to mention, etc."
                            rows={3}
                        />
                    </div>

                    {/* Availability Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="availabilityNotes">Availability Notes</Label>
                        <Textarea
                            id="availabilityNotes"
                            value={formData.availabilityNotes}
                            onChange={(e) =>
                                setFormData({ ...formData, availabilityNotes: e.target.value })
                            }
                            placeholder="Best times to contact, advance notice needed, etc."
                            rows={2}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-cyan-600 hover:bg-cyan-700">
                            {loading ? 'Saving...' : reference ? 'Update Reference' : 'Add Reference'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
