'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Mail,
    Phone,
    Briefcase,
    Star,
    CheckCircle2,
    XCircle,
    Edit2,
    Trash2,
    Clock,
    Award,
    AlertCircle,
} from 'lucide-react';
import type { ProfessionalReference } from '@/lib/reference.api';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreVertical } from 'lucide-react';

interface ReferenceCardProps {
    reference: ProfessionalReference;
    onEdit: (reference: ProfessionalReference) => void;
    onDelete: (id: string) => void;
    onClick?: () => void;
}

export default function ReferenceCard({
    reference,
    onEdit,
    onDelete,
    onClick,
}: ReferenceCardProps) {
    const contact = reference.professional_contacts;

    const getReferenceTypeColor = (type: string) => {
        switch (type) {
            case 'professional':
                return 'bg-blue-100 text-blue-800';
            case 'academic':
                return 'bg-purple-100 text-purple-800';
            case 'personal':
                return 'bg-green-100 text-green-800';
            case 'character':
                return 'bg-yellow-100 text-yellow-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getResponseRateColor = (rate?: number | null) => {
        if (!rate) return 'text-gray-500';
        if (rate >= 80) return 'text-green-600';
        if (rate >= 60) return 'text-yellow-600';
        return 'text-red-600';
    };

    return (
        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                    <div className="flex-1" onClick={onClick}>
                        <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-lg">{contact?.fullName || 'Unknown'}</h3>
                            {(reference.willingToProvide ?? (reference as any).willing_to_provide) &&
                             (reference.isActive ?? (reference as any).is_active) ? (
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                            ) : (
                                <XCircle className="w-4 h-4 text-red-500" />
                            )}
                        </div>
                        <Badge className={getReferenceTypeColor(reference.referenceType || (reference as any).reference_type)}>
                            {reference.referenceType || (reference as any).reference_type}
                        </Badge>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="sm">
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => onEdit(reference)}>
                                <Edit2 className="w-4 h-4 mr-2" />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => onDelete(reference.id)}
                                className="text-red-600"
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <div className="space-y-2 text-sm" onClick={onClick}>
                    {contact?.company && (
                        <div className="flex items-center text-gray-600">
                            <Briefcase className="w-4 h-4 mr-2" />
                            <span>{contact.company}</span>
                        </div>
                    )}
                    {contact?.jobTitle && (
                        <div className="flex items-center text-gray-600">
                            <Award className="w-4 h-4 mr-2" />
                            <span>{contact.jobTitle}</span>
                        </div>
                    )}
                    {contact?.email && (
                        <div className="flex items-center text-gray-600">
                            <Mail className="w-4 h-4 mr-2" />
                            <span className="truncate">{contact.email}</span>
                        </div>
                    )}
                    {contact?.phone && (
                        <div className="flex items-center text-gray-600">
                            <Phone className="w-4 h-4 mr-2" />
                            <span>{contact.phone}</span>
                        </div>
                    )}
                </div>

                <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center">
                                <Clock className="w-4 h-4 mr-1 text-gray-500" />
                                <span className="text-gray-600">Used {reference.timesUsed || (reference as any).times_used || 0}x</span>
                            </div>
                            <div className="flex items-center">
                                <Star className={`w-4 h-4 mr-1 ${getResponseRateColor(reference.successRate || (reference as any).success_rate)}`} />
                                <span className={getResponseRateColor(reference.successRate || (reference as any).success_rate)}>
                                    {reference.successRate || (reference as any).success_rate || 0}%
                                </span>
                            </div>
                        </div>
                    </div>

                    {reference.relationship && (
                        <div className="mt-2 text-xs text-gray-500">
                            <span className="font-medium">Relationship:</span> {reference.relationship}
                        </div>
                    )}

                    {reference.bestFor && reference.bestFor.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                            {reference.bestFor.slice(0, 3).map((item, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                    {item}
                                </Badge>
                            ))}
                            {reference.bestFor.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                    +{reference.bestFor.length - 3} more
                                </Badge>
                            )}
                        </div>
                    )}

                    {!(reference.isActive ?? (reference as any).is_active) && (
                        <div className="mt-2 flex items-center text-xs text-orange-600">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Inactive
                        </div>
                    )}
                    {!(reference.willingToProvide ?? (reference as any).willing_to_provide) && (
                        <div className="mt-2 flex items-center text-xs text-red-600">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Not available
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
