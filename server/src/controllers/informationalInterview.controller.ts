import { Response } from 'express';
import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import {
    validateInformationalInterview,
    validateInformationalInterviewUpdate,
} from '../validators/informationalInterview.validator';
import { sendErrorResponse } from '../utils/errorResponse';
import { AuthRequest } from '../middleware/auth.middleware';

export const createInformationalInterview = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const body = { ...req.body, userId };

        const validationErrors = validateInformationalInterview(body);
        if (validationErrors.length > 0) {
            sendErrorResponse(
                res,
                400,
                'VALIDATION_ERROR',
                'Invalid input data',
                validationErrors
            );
            return;
        }

        const contact = await prisma.professionalContact.findFirst({
            where: { id: body.contactId, userId },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        const interviewData: any = {
            userId,
            contactId: body.contactId,
            status: body.status || 'requested',
        };

        if (body.requestedDate) interviewData.requestedDate = new Date(body.requestedDate);
        if (body.scheduledDate) interviewData.scheduledDate = new Date(body.scheduledDate);
        if (body.completedDate) interviewData.completedDate = new Date(body.completedDate);
        if (body.interviewType) interviewData.interviewType = body.interviewType;
        if (body.durationMinutes !== undefined) interviewData.durationMinutes = body.durationMinutes;
        if (body.location) interviewData.location = body.location;
        if (body.meetingLink) interviewData.meetingLink = body.meetingLink;
        if (body.phoneNumber) interviewData.phoneNumber = body.phoneNumber;
        if (body.outreachTemplate) interviewData.outreachTemplate = body.outreachTemplate;
        if (body.outreachSentDate) interviewData.outreachSentDate = new Date(body.outreachSentDate);
        if (body.preparationFramework) interviewData.preparationFramework = body.preparationFramework;
        if (body.preparationNotes) interviewData.preparationNotes = body.preparationNotes;
        if (body.questionsToAsk) interviewData.questionsToAsk = body.questionsToAsk;
        if (body.topicsToDiscuss) interviewData.topicsToDiscuss = body.topicsToDiscuss;
        if (body.interviewNotes) interviewData.interviewNotes = body.interviewNotes;
        if (body.keyInsights) interviewData.keyInsights = body.keyInsights;
        if (body.industryIntelligence) interviewData.industryIntelligence = body.industryIntelligence;
        if (body.followUpTemplate) interviewData.followUpTemplate = body.followUpTemplate;
        if (body.followUpSentDate) interviewData.followUpSentDate = new Date(body.followUpSentDate);
        if (body.nextFollowUpDate) interviewData.nextFollowUpDate = new Date(body.nextFollowUpDate);
        if (body.relationshipOutcome) interviewData.relationshipOutcome = body.relationshipOutcome;
        if (body.relationshipImpact !== undefined) interviewData.relationshipImpact = body.relationshipImpact;
        if (body.linkedJobIds) interviewData.linkedJobIds = body.linkedJobIds;
        if (body.outcome) interviewData.outcome = body.outcome;
        if (body.success !== undefined) interviewData.success = body.success;

        const interview = await prisma.informationalInterview.create({
            data: interviewData,
            include: {
                contact: true,
            },
        });

        res.status(201).json(interview);
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2003') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Related record not found');
                return;
            }
        }
        console.error('[Create Informational Interview Error]', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const errorDetails = error instanceof Prisma.PrismaClientKnownRequestError
            ? `Prisma Error ${error.code}: ${error.message}`
            : errorMessage;
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            `Failed to create informational interview: ${errorDetails}`
        );
    }
};

export const getInformationalInterview = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;

        const interview = await prisma.informationalInterview.findFirst({
            where: {
                id,
                userId,
            },
            include: {
                contact: true,
            },
        });

        if (!interview) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Informational interview not found');
            return;
        }

        res.status(200).json(interview);
    } catch (error) {
        console.error('[Get Informational Interview Error]', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to fetch informational interview'
        );
    }
};

export const listInformationalInterviews = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId, status, fromDate, toDate } = req.query;

        const where: Prisma.InformationalInterviewWhereInput = {
            userId,
        };

        if (contactId) {
            where.contactId = contactId as string;
        }

        if (status) {
            where.status = status as any;
        }

        if (fromDate || toDate) {
            where.scheduledDate = {};
            if (fromDate) {
                where.scheduledDate.gte = new Date(fromDate as string);
            }
            if (toDate) {
                where.scheduledDate.lte = new Date(toDate as string);
            }
        }

        const interviews = await prisma.informationalInterview.findMany({
            where,
            include: {
                contact: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        res.status(200).json(interviews);
    } catch (error) {
        console.error('[List Informational Interviews Error]', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to fetch informational interviews'
        );
    }
};

export const updateInformationalInterview = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;
        const body = { ...req.body };

        const validationErrors = validateInformationalInterviewUpdate(body);
        if (validationErrors.length > 0) {
            sendErrorResponse(
                res,
                400,
                'VALIDATION_ERROR',
                'Invalid input data',
                validationErrors
            );
            return;
        }

        // Verify interview belongs to user
        const existing = await prisma.informationalInterview.findFirst({
            where: {
                id,
                userId,
            },
        });

        if (!existing) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Informational interview not found');
            return;
        }

        // Auto-update dates based on status changes
        if (body.status === 'scheduled' && existing.status !== 'scheduled' && !body.scheduledDate) {
            body.scheduledDate = new Date();
        }

        if (body.status === 'completed' && existing.status !== 'completed') {
            body.completedDate = new Date();
            if (body.success === undefined) {
                body.success = true;
            }
        }

        // Auto-update relationship impact based on status if not provided
        if (body.status && body.relationshipImpact === undefined) {
            if (body.status === 'completed') {
                body.relationshipImpact = 3; // Positive impact
            } else if (body.status === 'declined') {
                body.relationshipImpact = -1; // Slight negative impact
            } else if (body.status === 'no_response') {
                body.relationshipImpact = -2; // Negative impact
            }
        }

        const updateData: any = {};
        if (body.status) updateData.status = body.status;
        if (body.requestedDate !== undefined) updateData.requestedDate = body.requestedDate ? new Date(body.requestedDate) : null;
        if (body.scheduledDate !== undefined) updateData.scheduledDate = body.scheduledDate ? new Date(body.scheduledDate) : null;
        if (body.completedDate !== undefined) updateData.completedDate = body.completedDate ? new Date(body.completedDate) : null;
        if (body.interviewType) updateData.interviewType = body.interviewType;
        if (body.durationMinutes !== undefined) updateData.durationMinutes = body.durationMinutes;
        if (body.location !== undefined) updateData.location = body.location;
        if (body.meetingLink !== undefined) updateData.meetingLink = body.meetingLink;
        if (body.phoneNumber !== undefined) updateData.phoneNumber = body.phoneNumber;
        if (body.outreachTemplate !== undefined) updateData.outreachTemplate = body.outreachTemplate;
        if (body.outreachSentDate !== undefined) updateData.outreachSentDate = body.outreachSentDate ? new Date(body.outreachSentDate) : null;
        if (body.preparationFramework !== undefined) updateData.preparationFramework = body.preparationFramework;
        if (body.preparationNotes !== undefined) updateData.preparationNotes = body.preparationNotes;
        if (body.questionsToAsk !== undefined) updateData.questionsToAsk = body.questionsToAsk;
        if (body.topicsToDiscuss !== undefined) updateData.topicsToDiscuss = body.topicsToDiscuss;
        if (body.interviewNotes !== undefined) updateData.interviewNotes = body.interviewNotes;
        if (body.keyInsights !== undefined) updateData.keyInsights = body.keyInsights;
        if (body.industryIntelligence !== undefined) updateData.industryIntelligence = body.industryIntelligence;
        if (body.followUpTemplate !== undefined) updateData.followUpTemplate = body.followUpTemplate;
        if (body.followUpSentDate !== undefined) updateData.followUpSentDate = body.followUpSentDate ? new Date(body.followUpSentDate) : null;
        if (body.nextFollowUpDate !== undefined) updateData.nextFollowUpDate = body.nextFollowUpDate ? new Date(body.nextFollowUpDate) : null;
        if (body.relationshipOutcome !== undefined) updateData.relationshipOutcome = body.relationshipOutcome;
        if (body.relationshipImpact !== undefined) updateData.relationshipImpact = body.relationshipImpact;
        if (body.linkedJobIds !== undefined) updateData.linkedJobIds = body.linkedJobIds;
        if (body.outcome !== undefined) updateData.outcome = body.outcome;
        if (body.success !== undefined) updateData.success = body.success;

        const interview = await prisma.informationalInterview.update({
            where: { id },
            data: updateData,
            include: {
                contact: true,
            },
        });

        // Update contact relationship strength if relationship impact changed
        if (body.relationshipImpact !== undefined && body.relationshipImpact !== null) {
            const previousImpact = existing.relationshipImpact ?? 0;
            const newImpact = body.relationshipImpact;
            const deltaImpact = newImpact - previousImpact;

            if (deltaImpact !== 0) {
                try {
                    const contact = await prisma.professionalContact.findFirst({
                        where: {
                            id: existing.contactId,
                            userId,
                        },
                    });

                    if (contact) {
                        const currentStrength = contact.relationshipStrength ?? 50;
                        const newStrength = Math.max(
                            0,
                            Math.min(100, currentStrength + deltaImpact)
                        );

                        await prisma.professionalContact.update({
                            where: { id: contact.id },
                            data: {
                                relationshipStrength: newStrength,
                            },
                        });
                    }
                } catch (contactUpdateError) {
                    console.error(
                        '[Update Informational Interview] Failed to sync relationshipStrength to contact',
                        contactUpdateError
                    );
                }
            }
        }

        res.status(200).json(interview);
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Informational interview not found');
                return;
            }
        }
        console.error('[Update Informational Interview Error]', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to update informational interview'
        );
    }
};

export const deleteInformationalInterview = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;

        // Verify interview belongs to user
        const existing = await prisma.informationalInterview.findFirst({
            where: {
                id,
                userId,
            },
        });

        if (!existing) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Informational interview not found');
            return;
        }

        await prisma.informationalInterview.delete({
            where: { id },
        });

        res.status(204).send();
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Informational interview not found');
                return;
            }
        }
        console.error('[Delete Informational Interview Error]', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to delete informational interview'
        );
    }
};

