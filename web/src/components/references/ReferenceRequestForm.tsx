'use client';

import React, { useEffect, useState } from 'react';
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
    createReferenceRequest,
    type ProfessionalReference,
} from '@/lib/reference.api';
import { getJobOpportunitiesByUserId } from '@/lib/jobs.api';

interface ReferenceRequestFormProps {
    references: ProfessionalReference[];
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ReferenceRequestForm({
    references,
    onSuccess,
    onCancel,
}: ReferenceRequestFormProps) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [jobs, setJobs] = useState<any[]>([]);
    const [loadingJobs, setLoadingJobs] = useState(true);

    const [formData, setFormData] = useState({
        referenceId: '',
        jobId: 'none',
        requestMessage: '',
        preparationMaterials: '',
        talkingPoints: [] as string[],
        dueDate: '',
        sendEmail: true,
    });

    const [talkingPointInput, setTalkingPointInput] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        loadJobs();
    }, []);

    const loadJobs = async () => {
        if (!user?.uid) return;

        try {
            const response = await getJobOpportunitiesByUserId(user.uid);
            setJobs(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Failed to load jobs:', error);
        } finally {
            setLoadingJobs(false);
        }
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.referenceId) {
            newErrors.referenceId = 'Please select a reference';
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
                referenceId: formData.referenceId,
                jobId: formData.jobId && formData.jobId !== 'none' ? formData.jobId : undefined,
                requestMessage: formData.requestMessage || undefined,
                preparationMaterials: formData.preparationMaterials || undefined,
                talkingPoints: formData.talkingPoints,
                dueDate: formData.dueDate || undefined,
                status: formData.sendEmail ? 'requested' : 'pending',
                sendEmail: formData.sendEmail,
            };

            await createReferenceRequest(data);
            onSuccess();
        } catch (error: any) {
            alert(error.message || 'Failed to create reference request');
        } finally {
            setLoading(false);
        }
    };

    const addTalkingPoint = () => {
        if (talkingPointInput.trim() && !formData.talkingPoints.includes(talkingPointInput.trim())) {
            setFormData({
                ...formData,
                talkingPoints: [...formData.talkingPoints, talkingPointInput.trim()],
            });
            setTalkingPointInput('');
        }
    };

    const removeTalkingPoint = (point: string) => {
        setFormData({
            ...formData,
            talkingPoints: formData.talkingPoints.filter(p => p !== point),
        });
    };

    const selectedReference = references.find(r => r.id === formData.referenceId);
    const selectedJob = formData.jobId !== 'none' ? jobs.find(j => j.id === formData.jobId) : null;

    // Helper to check if reference is available
    const isReferenceAvailable = (r: ProfessionalReference) => {
        const willing = r.willingToProvide ?? (r as any).willing_to_provide;
        const active = r.isActive ?? (r as any).is_active;
        return willing && active;
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Reference Selection */}
            <div className="space-y-2">
                <Label htmlFor="referenceId">
                    Select Reference <span className="text-red-500">*</span>
                </Label>
                <Select
                    value={formData.referenceId}
                    onValueChange={(value) => setFormData({ ...formData, referenceId: value })}
                >
                    <SelectTrigger id="referenceId">
                        <SelectValue placeholder="Choose a reference" />
                    </SelectTrigger>
                    <SelectContent>
                        {references.length === 0 ? (
                            <SelectItem value="none" disabled>
                                No references found
                            </SelectItem>
                        ) : (
                            references.map((ref) => {
                                const available = isReferenceAvailable(ref);
                                const timesUsed = ref.timesUsed ?? (ref as any).times_used ?? 0;
                                return (
                                    <SelectItem key={ref.id} value={ref.id}>
                                        {ref.professional_contacts?.fullName || 'Unknown'} -{' '}
                                        {ref.relationship}
                                        {timesUsed > 0 && ` (Used ${timesUsed}x)`}
                                        {!available && ' (Unavailable)'}
                                    </SelectItem>
                                );
                            })
                        )}
                    </SelectContent>
                </Select>
                {errors.referenceId && (
                    <p className="text-sm text-red-600">{errors.referenceId}</p>
                )}
                {selectedReference && (
                    <div className="text-sm text-gray-600 p-3 bg-gray-50 rounded mt-2">
                        <div>
                            <strong>{selectedReference.professional_contacts?.fullName}</strong>
                            {!isReferenceAvailable(selectedReference) && (
                                <span className="ml-2 text-orange-600 text-xs">(Unavailable)</span>
                            )}
                        </div>
                        <div>Company: {selectedReference.professional_contacts?.company || 'N/A'}</div>
                        <div>Relationship: {selectedReference.relationship}</div>
                        {(selectedReference.bestFor || (selectedReference as any).best_for) &&
                         (selectedReference.bestFor || (selectedReference as any).best_for).length > 0 && (
                            <div className="mt-2">
                                <strong>Best for:</strong> {(selectedReference.bestFor || (selectedReference as any).best_for).join(', ')}
                            </div>
                        )}
                        {(selectedReference.preparationNotes || (selectedReference as any).preparation_notes) && (
                            <div className="mt-2">
                                <strong>Preparation Notes:</strong>{' '}
                                {selectedReference.preparationNotes || (selectedReference as any).preparation_notes}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Job Selection (Optional) */}
            <div className="space-y-2">
                <Label htmlFor="jobId">Related Job (Optional)</Label>
                <Select
                    value={formData.jobId}
                    onValueChange={(value) => setFormData({ ...formData, jobId: value })}
                >
                    <SelectTrigger id="jobId">
                        <SelectValue placeholder="Select a job opportunity" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {loadingJobs ? (
                            <SelectItem value="loading" disabled>
                                Loading jobs...
                            </SelectItem>
                        ) : (
                            jobs.map((job) => (
                                <SelectItem key={job.id} value={job.id}>
                                    {job.title} at {job.company}
                                </SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
                {selectedJob && (
                    <div className="text-sm text-gray-600 p-3 bg-gray-50 rounded mt-2">
                        <div>
                            <strong>{selectedJob.title}</strong> at {selectedJob.company}
                        </div>
                        {selectedJob.location && <div>Location: {selectedJob.location}</div>}
                    </div>
                )}
            </div>

            {/* Due Date */}
            <div className="space-y-2">
                <Label htmlFor="dueDate">Due Date</Label>
                <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                />
            </div>

            {/* Request Message */}
            <div className="space-y-2">
                <Label htmlFor="requestMessage">Request Message</Label>
                <Textarea
                    id="requestMessage"
                    value={formData.requestMessage}
                    onChange={(e) =>
                        setFormData({ ...formData, requestMessage: e.target.value })
                    }
                    placeholder="Your message to the reference when requesting..."
                    rows={4}
                />
            </div>

            {/* Preparation Materials */}
            <div className="space-y-2">
                <Label htmlFor="preparationMaterials">Preparation Materials</Label>
                <Textarea
                    id="preparationMaterials"
                    value={formData.preparationMaterials}
                    onChange={(e) =>
                        setFormData({ ...formData, preparationMaterials: e.target.value })
                    }
                    placeholder="Resume, job description, key achievements to mention, etc."
                    rows={4}
                />
            </div>

            {/* Talking Points */}
            <div className="space-y-2">
                <Label htmlFor="talkingPoints">Talking Points for Reference</Label>
                <div className="flex gap-2">
                    <Input
                        id="talkingPoints"
                        value={talkingPointInput}
                        onChange={(e) => setTalkingPointInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                addTalkingPoint();
                            }
                        }}
                        placeholder="Add a talking point and press Enter"
                    />
                    <Button type="button" onClick={addTalkingPoint} variant="outline">
                        Add
                    </Button>
                </div>
                {formData.talkingPoints.length > 0 && (
                    <div className="space-y-2 mt-3">
                        {formData.talkingPoints.map((point, index) => (
                            <div
                                key={index}
                                className="flex items-start gap-2 p-2 bg-blue-50 rounded"
                            >
                                <span className="flex-1 text-sm">{point}</span>
                                <button
                                    type="button"
                                    onClick={() => removeTalkingPoint(point)}
                                    className="text-red-600 hover:text-red-800"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                <p className="text-xs text-gray-500 mt-1">
                    Key points you'd like the reference to emphasize
                </p>
            </div>

            {/* Send Email Option */}
            <div className="flex items-center gap-2 p-4 bg-blue-50 rounded">
                <input
                    type="checkbox"
                    id="sendEmail"
                    checked={formData.sendEmail}
                    onChange={(e) => setFormData({ ...formData, sendEmail: e.target.checked })}
                    className="w-4 h-4"
                />
                <Label htmlFor="sendEmail" className="cursor-pointer font-normal">
                    Send email notification to reference with request details
                </Label>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={loading} className="bg-cyan-600 hover:bg-cyan-700">
                    {loading ? 'Creating...' : 'Create Request'}
                </Button>
            </div>
        </form>
    );
}
