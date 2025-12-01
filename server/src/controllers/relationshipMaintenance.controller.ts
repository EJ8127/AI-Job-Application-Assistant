import { Response } from 'express';
import { prisma } from '../db';
import { sendErrorResponse } from '../utils/errorResponse';
import { AuthRequest } from '../middleware/auth.middleware';

export const getRelationshipReminders = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { completed, upcoming } = req.query;

        const where: any = { user_id: userId };

        if (completed === 'false') {
            where.completed = false;
        } else if (completed === 'true') {
            where.completed = true;
        }

        if (upcoming === 'true') {
            where.reminder_date = {
                lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            };
            where.completed = false;
        }

        const reminders = await prisma.relationship_reminders.findMany({
            where,
            include: {
                professional_contacts: {
                    select: {
                        id: true,
                        fullName: true,
                        company: true,
                        jobTitle: true,
                        relationshipStrength: true,
                        lastContactDate: true,
                    },
                },
            },
            orderBy: { reminder_date: 'asc' },
        });

        res.status(200).json({ success: true, data: reminders });
    } catch (error: any) {
        console.error('Error fetching relationship reminders:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to fetch reminders');
    }
};

export const createRelationshipReminder = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId, reminderType, reminderDate, message, priority } = req.body;

        const contact = await prisma.professionalContact.findFirst({
            where: { id: contactId, userId },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        // Validate reminder type - must be one of the enum values
        const validReminderTypes = [
            'check_in', 'follow_up', 'birthday', 'work_anniversary',
            'congratulations', 'industry_news', 'referral_thank_you', 'custom'
        ];

        const finalReminderType = validReminderTypes.includes(reminderType)
            ? reminderType
            : 'custom';

        const reminder = await prisma.relationship_reminders.create({
            data: {
                user_id: userId,
                contact_id: contactId,
                reminder_type: finalReminderType,
                reminder_date: new Date(reminderDate),
                message,
                priority: priority || 3,
            },
            include: {
                professional_contacts: true,
            },
        });

        res.status(201).json({ success: true, data: reminder });
    } catch (error: any) {
        console.error('Error creating relationship reminder:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to create reminder');
    }
};

export const completeRelationshipReminder = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { id } = req.params;
        const { notes } = req.body;

        const reminder = await prisma.relationship_reminders.findFirst({
            where: { id, user_id: userId },
        });

        if (!reminder) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reminder not found');
            return;
        }

        const updated = await prisma.relationship_reminders.update({
            where: { id },
            data: {
                completed: true,
                completed_date: new Date(),
                notes,
            },
        });

        await prisma.professionalContact.update({
            where: { id: reminder.contact_id },
            data: { lastContactDate: new Date() },
        });

        // Record engagement/interaction
        await prisma.contactInteraction.create({
            data: {
                contactId: reminder.contact_id,
                interactionType: reminder.reminder_type as string,
                interactionDate: new Date(),
                notes: notes || reminder.message || undefined,
                outcome: 'completed',
            },
        });

        res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
        console.error('Error completing reminder:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to complete reminder');
    }
};

export const snoozeRelationshipReminder = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { id } = req.params;
        const { snoozeUntil } = req.body;

        const reminder = await prisma.relationship_reminders.findFirst({
            where: { id, user_id: userId },
        });

        if (!reminder) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reminder not found');
            return;
        }

        const updated = await prisma.relationship_reminders.update({
            where: { id },
            data: {
                snooze_until: new Date(snoozeUntil),
                reminder_date: new Date(snoozeUntil),
            },
        });

        res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
        console.error('Error snoozing reminder:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to snooze reminder');
    }
};

export const deleteRelationshipReminder = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { id } = req.params;

        const reminder = await prisma.relationship_reminders.findFirst({
            where: { id, user_id: userId },
        });

        if (!reminder) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Reminder not found');
            return;
        }

        // If reminder was completed, delete the associated contact interaction
        if (reminder.completed && reminder.completed_date) {
            // Find interactions created within 1 minute of the completion time
            const completedTime = reminder.completed_date;
            const oneMinuteBefore = new Date(completedTime.getTime() - 60000);
            const oneMinuteAfter = new Date(completedTime.getTime() + 60000);

            await prisma.contactInteraction.deleteMany({
                where: {
                    contactId: reminder.contact_id,
                    interactionType: reminder.reminder_type as string,
                    interactionDate: {
                        gte: oneMinuteBefore,
                        lte: oneMinuteAfter,
                    },
                    outcome: 'completed',
                },
            });
        }

        await prisma.relationship_reminders.delete({
            where: { id },
        });

        res.status(200).json({ success: true, message: 'Reminder deleted successfully' });
    } catch (error: any) {
        console.error('Error deleting reminder:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to delete reminder');
    }
};

export const getRelationshipHealthScore = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId } = req.params;

        const contact = await prisma.professionalContact.findFirst({
            where: { id: contactId, userId },
            include: {
                interactions: {
                    orderBy: { interactionDate: 'desc' },
                    take: 10,
                },
            },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        const daysSinceLastContact = contact.lastContactDate
            ? Math.floor((Date.now() - contact.lastContactDate.getTime()) / (1000 * 60 * 60 * 24))
            : 999;

        const totalInteractions = contact.interactions.length;
        const relationshipStrength = contact.relationshipStrength || 50;

        // Calculate engagement metrics (last 90 days)
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
        const recentInteractions = contact.interactions.filter(
            i => i.interactionDate >= ninetyDaysAgo
        );
        const engagementRate = recentInteractions.length;

        let healthScore = relationshipStrength;

        // Days since last contact penalty
        if (daysSinceLastContact > 90) healthScore -= 30;
        else if (daysSinceLastContact > 60) healthScore -= 20;
        else if (daysSinceLastContact > 30) healthScore -= 10;

        // Total interaction frequency bonus/penalty
        if (totalInteractions < 2) healthScore -= 10;
        else if (totalInteractions >= 10) healthScore += 10;
        else if (totalInteractions >= 5) healthScore += 5;

        // Recent engagement bonus
        if (engagementRate >= 5) healthScore += 5;
        else if (engagementRate >= 3) healthScore += 3;
        else if (engagementRate >= 1) healthScore += 2;

        healthScore = Math.max(0, Math.min(100, healthScore));

        const recommendation =
            healthScore < 40 ? 'Urgent: Reach out soon to maintain this relationship' :
            healthScore < 60 ? 'Consider scheduling a check-in' :
            healthScore < 80 ? 'Relationship is healthy, maintain regular contact' :
            'Strong relationship, keep up the great work!';

        res.status(200).json({
            success: true,
            data: {
                healthScore,
                daysSinceLastContact,
                interactionFrequency: totalInteractions,
                recentEngagements: engagementRate,
                relationshipStrength,
                recommendation,
            },
        });
    } catch (error: any) {
        console.error('Error calculating health score:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to calculate health score');
    }
};

export const getEngagementHistory = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId } = req.params;

        // Verify contact belongs to user
        const contact = await prisma.professionalContact.findFirst({
            where: { id: contactId, userId },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        const interactions = await prisma.contactInteraction.findMany({
            where: { contactId },
            orderBy: { interactionDate: 'desc' },
            take: 50, // Last 50 interactions
        });

        res.status(200).json({
            success: true,
            data: interactions,
        });
    } catch (error: any) {
        console.error('Error fetching engagement history:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to fetch engagement history');
    }
};
