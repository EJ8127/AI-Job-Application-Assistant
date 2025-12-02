import { Response } from 'express';
import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { sendErrorResponse } from '../utils/errorResponse';
import { AuthRequest } from '../middleware/auth.middleware';
import { normalizeDate } from '../utils/formatters';

export const createProfessionalReference = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const body = { ...req.body };

        // Normalize dates
        if (body.lastUsedDate) {
            const normalized = normalizeDate(body.lastUsedDate);
            if (normalized) {
                body.lastUsedDate = normalized;
            } else {
                delete body.lastUsedDate;
            }
        }

        // Ensure required fields
        if (!body.contactId) {
            sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Contact ID is required');
            return;
        }

        // Verify contact belongs to user
        const contact = await prisma.professionalContact.findFirst({
            where: {
                id: body.contactId,
                userId,
            },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        const reference = await prisma.professional_references.create({
            data: {
                user_id: userId,
                contact_id: body.contactId,
                reference_type: body.referenceType || 'professional',
                relationship: body.relationship,
                years_known: body.yearsKnown ? parseInt(body.yearsKnown) : null,
                willing_to_provide: body.willingToProvide !== false,
                preferred_contact: body.preferredContact || null,
                best_for: body.bestFor || [],
                last_used_date: body.lastUsedDate || null,
                times_used: body.timesUsed || 0,
                preparation_notes: body.preparationNotes || null,
                feedback: body.feedback || null,
                success_rate: body.successRate || 0,
                availability_notes: body.availabilityNotes || null,
                is_active: body.isActive !== false,
            },
            include: {
                professional_contacts: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        phone: true,
                        company: true,
                        jobTitle: true,
                    },
                },
            },
        });

        res.status(201).json(reference);
    } catch (error) {
        console.error('Error creating reference:', error);
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2003') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Referenced entity not found');
                return;
            }
        }
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to create professional reference'
        );
    }
};

export const listProfessionalReferences = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const {
            referenceType,
            isActive,
            willingToProvide,
            search,
            page = '1',
            limit = '20',
        } = req.query;

        const where: Prisma.professional_referencesWhereInput = {
            user_id: userId,
        };

        if (referenceType) {
            where.reference_type = referenceType as any;
        }

        if (isActive !== undefined) {
            where.is_active = isActive === 'true';
        }

        if (willingToProvide !== undefined) {
            where.willing_to_provide = willingToProvide === 'true';
        }

        if (search) {
            where.OR = [
                { professional_contacts: { full_name: { contains: search as string, mode: 'insensitive' } } },
                { professional_contacts: { company: { contains: search as string, mode: 'insensitive' } } },
                { relationship: { contains: search as string, mode: 'insensitive' } },
            ];
        }

        const pageNum = parseInt(page as string);
        const limitNum = parseInt(limit as string);
        const skip = (pageNum - 1) * limitNum;

        const [references, total] = await Promise.all([
            prisma.professional_references.findMany({
                where,
                include: {
                    professional_contacts: {
                        select: {
                            id: true,
                            fullName: true,
                            email: true,
                            phone: true,
                            company: true,
                            jobTitle: true,
                            linkedinUrl: true,
                        },
                    },
                    reference_requests: {
                        select: {
                            id: true,
                            status: true,
                            request_date: true,
                        },
                        orderBy: {
                            request_date: 'desc',
                        },
                        take: 5,
                    },
                },
                orderBy: {
                    created_at: 'desc',
                },
                skip,
                take: limitNum,
            }),
            prisma.professional_references.count({ where }),
        ]);

        res.json({
            references,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(total / limitNum),
            },
        });
    } catch (error) {
        console.error('Error listing references:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to list professional references'
        );
    }
};

export const getProfessionalReference = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;

        const reference = await prisma.professional_references.findFirst({
            where: {
                id,
                user_id: userId,
            },
            include: {
                professional_contacts: {
                    select: {
                        id: true,
                        full_name: true,
                        email: true,
                        phone: true,
                        company: true,
                        job_title: true,
                        linkedinUrl: true,
                        relationshipType: true,
                        relationshipStrength: true,
                    },
                },
                reference_requests: {
                    include: {
                        job_opportunity: {
                            select: {
                                id: true,
                                title: true,
                                company: true,
                            },
                        },
                    },
                    orderBy: {
                        request_date: 'desc',
                    },
                },
            },
        });

        if (!reference) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
            return;
        }

        res.json(reference);
    } catch (error) {
        console.error('Error getting reference:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to get professional reference'
        );
    }
};

export const updateProfessionalReference = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;
        const body = { ...req.body };

        // Verify reference belongs to user
        const existingReference = await prisma.professional_references.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });

        if (!existingReference) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
            return;
        }

        // Normalize dates
        if (body.lastUsedDate !== undefined) {
            if (body.lastUsedDate === null || body.lastUsedDate === '') {
                body.lastUsedDate = null;
            } else {
                const normalized = normalizeDate(body.lastUsedDate);
                if (normalized) {
                    body.lastUsedDate = normalized;
                } else {
                    delete body.lastUsedDate;
                }
            }
        }

        // Remove userId and contactId from update (shouldn't be changed)
        delete body.userId;
        delete body.contactId;

        // Transform camelCase to snake_case for database
        const updateData: any = {};
        if (body.referenceType !== undefined) updateData.reference_type = body.referenceType;
        if (body.relationship !== undefined) updateData.relationship = body.relationship;
        if (body.yearsKnown !== undefined) updateData.years_known = body.yearsKnown ? parseInt(body.yearsKnown) : null;
        if (body.willingToProvide !== undefined) updateData.willing_to_provide = body.willingToProvide;
        if (body.preferredContact !== undefined) updateData.preferred_contact = body.preferredContact || null;
        if (body.bestFor !== undefined) updateData.best_for = body.bestFor;
        if (body.lastUsedDate !== undefined) updateData.last_used_date = body.lastUsedDate;
        if (body.timesUsed !== undefined) updateData.times_used = body.timesUsed;
        if (body.preparationNotes !== undefined) updateData.preparation_notes = body.preparationNotes || null;
        if (body.feedback !== undefined) updateData.feedback = body.feedback || null;
        if (body.successRate !== undefined) updateData.success_rate = body.successRate;
        if (body.availabilityNotes !== undefined) updateData.availability_notes = body.availabilityNotes || null;
        if (body.isActive !== undefined) updateData.is_active = body.isActive;

        const reference = await prisma.professional_references.update({
            where: { id },
            data: updateData,
            include: {
                professional_contacts: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        phone: true,
                        company: true,
                        jobTitle: true,
                    },
                },
            },
        });

        res.json(reference);
    } catch (error) {
        console.error('Error updating reference:', error);
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
                return;
            }
        }
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to update professional reference'
        );
    }
};

export const deleteProfessionalReference = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;

        // Verify reference belongs to user
        const existingReference = await prisma.professional_references.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });

        if (!existingReference) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
            return;
        }

        await prisma.professional_references.delete({
            where: { id },
        });

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting reference:', error);
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
                return;
            }
        }
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to delete professional reference'
        );
    }
};

export const getAvailableReferences = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;

        const references = await prisma.professional_references.findMany({
            where: {
                user_id: userId,
                is_active: true,
                willing_to_provide: true,
            },
            include: {
                professional_contacts: {
                    select: {
                        id: true,
                        full_name: true,
                        email: true,
                        phone: true,
                        company: true,
                        job_title: true,
                        relationship_type: true,
                    },
                },
            },
            orderBy: [
                { success_rate: 'desc' },
                { times_used: 'asc' },
            ],
        });

        res.json(references);
    } catch (error) {
        console.error('Error getting available references:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to get available references'
        );
    }
};

export const updateReferenceAvailability = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;
        const { isActive, availabilityNotes } = req.body;

        // Verify reference belongs to user
        const existingReference = await prisma.professional_references.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });

        if (!existingReference) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
            return;
        }

        const reference = await prisma.professional_references.update({
            where: { id },
            data: {
                is_active: isActive !== undefined ? isActive : existingReference.is_active,
                availability_notes: availabilityNotes !== undefined ? availabilityNotes : existingReference.availability_notes,
            },
        });

        res.json(reference);
    } catch (error) {
        console.error('Error updating reference availability:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to update reference availability'
        );
    }
};
