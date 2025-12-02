import { Response } from 'express';
import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { sendErrorResponse } from '../utils/errorResponse';
import { AuthRequest } from '../middleware/auth.middleware';
import { normalizeDate } from '../utils/formatters';
import { sendReferenceRequestEmail } from '../services/email';

export const createReferenceRequest = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const body = { ...req.body };

        // Ensure required fields
        if (!body.referenceId) {
            sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Reference ID is required');
            return;
        }

        // Verify reference belongs to user
        const reference = await prisma.professional_references.findFirst({
            where: {
                id: body.referenceId,
                user_id: userId,
            },
        });

        if (!reference) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Professional reference not found');
            return;
        }

        // Normalize dates
        const requestDate = body.requestDate
            ? new Date(body.requestDate)
            : new Date();

        if (body.dueDate) {
            const normalized = normalizeDate(body.dueDate);
            if (normalized) {
                body.dueDate = normalized;
            } else {
                delete body.dueDate;
            }
        }

        if (body.completedDate) {
            const normalized = normalizeDate(body.completedDate);
            if (normalized) {
                body.completedDate = normalized;
            } else {
                delete body.completedDate;
            }
        }

        const request = await prisma.reference_requests.create({
            data: {
                user_id: userId,
                reference_id: body.referenceId,
                job_id: body.jobId || null,
                status: body.status || 'pending',
                request_date: requestDate,
                due_date: body.dueDate || null,
                completed_date: body.completedDate || null,
                request_message: body.requestMessage || null,
                preparation_materials: body.preparationMaterials || null,
                talking_points: body.talkingPoints || [],
                feedback_received: body.feedbackReceived || null,
                recommendation: body.recommendation || null,
                rating: body.rating ? parseInt(body.rating) : null,
                follow_up_sent: body.followUpSent || false,
                thank_you_sent: body.thankYouSent || false,
            },
            include: {
                professional_references: {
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
                },
                job_opportunity: {
                    select: {
                        id: true,
                        title: true,
                        company: true,
                        currentStatus: true,
                    },
                },
            },
        });

        // Update reference usage statistics (increment for every request created)
        await prisma.professional_references.update({
            where: { id: body.referenceId },
            data: {
                times_used: { increment: 1 },
                last_used_date: new Date(),
            },
        });

        // Recalculate response rate after creating new request
        const referenceWithRequests = await prisma.professional_references.findUnique({
            where: { id: body.referenceId },
            include: {
                reference_requests: {
                    select: {
                        status: true,
                    },
                },
            },
        });

        if (referenceWithRequests) {
            const totalRequests = referenceWithRequests.reference_requests.length;
            const completedRequests = referenceWithRequests.reference_requests.filter(
                req => req.status === 'completed'
            ).length;

            const responseRate = totalRequests > 0
                ? Math.round((completedRequests / totalRequests) * 100)
                : 0;

            console.log(`[Response Rate DEBUG] After creating request:`);
            console.log(`  - Total requests found: ${totalRequests}`);
            console.log(`  - Completed requests: ${completedRequests}`);
            console.log(`  - Calculation: ${completedRequests}/${totalRequests} = ${(completedRequests / totalRequests * 100).toFixed(2)}%`);
            console.log(`  - Rounded response rate: ${responseRate}%`);
            console.log(`  - All request statuses:`, referenceWithRequests.reference_requests.map(r => r.status));

            await prisma.professional_references.update({
                where: { id: body.referenceId },
                data: {
                    success_rate: responseRate,
                },
            });

            console.log(`[Response Rate] Updated success_rate to ${responseRate}%`);
        }

        // Send email notification to the reference if requested
        if (body.sendEmail !== false) {
            try {
                // Get user information
                const user = await prisma.users.findUnique({
                    where: { id: userId },
                    select: { name: true, email: true },
                });

                // Get reference contact information
                const referenceContact = request.professional_references?.professional_contacts;

                if (user && referenceContact && referenceContact.email) {
                    // Get job information if provided
                    const jobInfo = request.job_opportunity;

                    await sendReferenceRequestEmail(
                        referenceContact.email,
                        referenceContact.fullName,
                        user.name || 'A User',
                        user.email,
                        jobInfo?.title,
                        jobInfo?.company,
                        body.requestMessage,
                        body.preparationMaterials,
                        body.talkingPoints,
                        body.dueDate
                    );
                } else if (referenceContact && !referenceContact.email) {
                    console.warn('Cannot send email: Reference contact has no email address');
                }
            } catch (emailError) {
                // Log error but don't fail the request creation
                console.error('Failed to send reference request email:', emailError);
            }
        }

        res.status(201).json(request);
    } catch (error) {
        console.error('Error creating reference request:', error);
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
            'Failed to create reference request'
        );
    }
};

export const listReferenceRequests = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const {
            status,
            jobId,
            referenceId,
            page = '1',
            limit = '20',
        } = req.query;

        const where: Prisma.reference_requestsWhereInput = {
            user_id: userId,
        };

        if (status) {
            where.status = status as any;
        }

        if (jobId) {
            where.job_id = jobId as string;
        }

        if (referenceId) {
            where.reference_id = referenceId as string;
        }

        const pageNum = parseInt(page as string);
        const limitNum = parseInt(limit as string);
        const skip = (pageNum - 1) * limitNum;

        const [requests, total] = await Promise.all([
            prisma.reference_requests.findMany({
                where,
                include: {
                    professional_references: {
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
                    },
                    job_opportunity: {
                        select: {
                            id: true,
                            title: true,
                            company: true,
                            currentStatus: true,
                        },
                    },
                },
                orderBy: {
                    request_date: 'desc',
                },
                skip,
                take: limitNum,
            }),
            prisma.reference_requests.count({ where }),
        ]);

        res.json({
            requests,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(total / limitNum),
            },
        });
    } catch (error) {
        console.error('Error listing reference requests:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to list reference requests'
        );
    }
};

export const getReferenceRequest = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;

        const request = await prisma.reference_requests.findFirst({
            where: {
                id,
                user_id: userId,
            },
            include: {
                professional_references: {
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
                                relationshipType: true,
                            },
                        },
                    },
                },
                job_opportunity: {
                    select: {
                        id: true,
                        title: true,
                        company: true,
                        description: true,
                        currentStatus: true,
                        postingUrl: true,
                    },
                },
            },
        });

        if (!request) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference request not found');
            return;
        }

        res.json(request);
    } catch (error) {
        console.error('Error getting reference request:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to get reference request'
        );
    }
};

export const updateReferenceRequest = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;
        const body = { ...req.body };

        // Verify request belongs to user
        const existingRequest = await prisma.reference_requests.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });

        if (!existingRequest) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference request not found');
            return;
        }

        // Normalize dates
        if (body.dueDate !== undefined) {
            if (body.dueDate === null || body.dueDate === '') {
                body.dueDate = null;
            } else {
                const normalized = normalizeDate(body.dueDate);
                if (normalized) {
                    body.dueDate = normalized;
                } else {
                    delete body.dueDate;
                }
            }
        }

        if (body.completedDate !== undefined) {
            if (body.completedDate === null || body.completedDate === '') {
                body.completedDate = null;
            } else {
                const normalized = normalizeDate(body.completedDate);
                if (normalized) {
                    body.completedDate = normalized;
                } else {
                    delete body.completedDate;
                }
            }
        }

        // Remove immutable fields
        delete body.userId;
        delete body.referenceId;
        delete body.requestDate;

        const request = await prisma.reference_requests.update({
            where: { id },
            data: body,
            include: {
                professional_references: {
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
                },
                job_opportunity: {
                    select: {
                        id: true,
                        title: true,
                        company: true,
                        currentStatus: true,
                    },
                },
            },
        });

        res.json(request);
    } catch (error) {
        console.error('Error updating reference request:', error);
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference request not found');
                return;
            }
        }
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to update reference request'
        );
    }
};

export const completeReferenceRequest = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;
        const {
            feedbackReceived,
            recommendation,
            rating,
            thankYouSent,
        } = req.body;

        // Verify request belongs to user
        const existingRequest = await prisma.reference_requests.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });

        if (!existingRequest) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference request not found');
            return;
        }

        const request = await prisma.reference_requests.update({
            where: { id },
            data: {
                status: 'completed',
                completed_date: new Date(),
                feedback_received: feedbackReceived || null,
                recommendation: recommendation || null,
                rating: rating ? parseInt(rating) : null,
                thank_you_sent: thankYouSent || false,
            },
            include: {
                professional_references: {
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
                },
                job_opportunity: {
                    select: {
                        id: true,
                        title: true,
                        company: true,
                        currentStatus: true,
                    },
                },
            },
        });

        // Update reference response rate (completed requests / total requests)
        const reference = await prisma.professional_references.findUnique({
            where: { id: existingRequest.reference_id },
            include: {
                reference_requests: {
                    select: {
                        status: true,
                    },
                },
            },
        });

        if (reference) {
            const totalRequests = reference.reference_requests.length;
            const completedRequests = reference.reference_requests.filter(
                req => req.status === 'completed'
            ).length;

            // Calculate response rate as percentage
            const responseRate = totalRequests > 0
                ? Math.round((completedRequests / totalRequests) * 100)
                : 0;

            console.log(`[Response Rate] Reference ${existingRequest.reference_id}: ${completedRequests}/${totalRequests} = ${responseRate}%`);

            await prisma.professional_references.update({
                where: { id: existingRequest.reference_id },
                data: {
                    success_rate: responseRate,
                    feedback: feedbackReceived || reference.feedback,
                },
            });

            console.log(`[Response Rate] Updated success_rate to ${responseRate}%`);
        }

        res.json(request);
    } catch (error) {
        console.error('Error completing reference request:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to complete reference request'
        );
    }
};

export const deleteReferenceRequest = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.userId!;

        // Verify request belongs to user
        const existingRequest = await prisma.reference_requests.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });

        if (!existingRequest) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference request not found');
            return;
        }

        const referenceId = existingRequest.reference_id;

        await prisma.reference_requests.delete({
            where: { id },
        });

        // Update reference response rate after deletion
        const reference = await prisma.professional_references.findUnique({
            where: { id: referenceId },
            include: {
                reference_requests: {
                    select: {
                        status: true,
                    },
                },
            },
        });

        if (reference) {
            const totalRequests = reference.reference_requests.length;
            const completedRequests = reference.reference_requests.filter(
                req => req.status === 'completed'
            ).length;

            // Calculate response rate as percentage
            const responseRate = totalRequests > 0
                ? Math.round((completedRequests / totalRequests) * 100)
                : 0;

            console.log(`[Response Rate] After deletion - Reference ${referenceId}: ${completedRequests}/${totalRequests} = ${responseRate}%`);

            await prisma.professional_references.update({
                where: { id: referenceId },
                data: {
                    success_rate: responseRate,
                },
            });

            console.log(`[Response Rate] Updated success_rate to ${responseRate}%`);
        }

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting reference request:', error);
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference request not found');
                return;
            }
        }
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to delete reference request'
        );
    }
};

export const getPendingRequests = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;

        const requests = await prisma.reference_requests.findMany({
            where: {
                user_id: userId,
                status: {
                    in: ['pending', 'requested', 'in_progress'],
                },
            },
            include: {
                professional_references: {
                    include: {
                        professional_contacts: {
                            select: {
                                id: true,
                                fullName: true,
                                email: true,
                                company: true,
                            },
                        },
                    },
                },
                job_opportunity: {
                    select: {
                        id: true,
                        title: true,
                        company: true,
                    },
                },
            },
            orderBy: [
                { due_date: 'asc' },
                { request_date: 'desc' },
            ],
        });

        res.json(requests);
    } catch (error) {
        console.error('Error getting pending requests:', error);
        sendErrorResponse(
            res,
            500,
            'INTERNAL_ERROR',
            'Failed to get pending reference requests'
        );
    }
};
