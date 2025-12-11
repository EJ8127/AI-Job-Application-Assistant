import { Request, Response } from 'express';
import * as schedulingService from '../services/schedulingService';
import { AuthRequest } from '../middleware/auth.middleware';

/**
 * Schedule an application submission
 * POST /api/scheduled-applications
 */
export async function scheduleApplication(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const {
      jobId,
      resumeId,
      coverLetterId,
      scheduledTime,
      notes,
    } = req.body;

    if (!jobId || !scheduledTime) {
      return res.status(400).json({ error: 'jobId and scheduledTime are required' });
    }

    const scheduledApp = await schedulingService.scheduleApplication({
      userId,
      jobId,
      resumeId,
      coverLetterId,
      scheduledTime: new Date(scheduledTime),
      notes,
    });

    res.status(201).json({
      success: true,
      data: scheduledApp,
    });
  } catch (error: any) {
    console.error('Error scheduling application:', error);
    res.status(500).json({ error: error.message || 'Failed to schedule application' });
  }
}

/**
 * Get scheduled applications for the logged-in user
 * GET /api/scheduled-applications
 */
export async function getScheduledApplications(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { status, startDate, endDate } = req.query;

    const filters: any = {};
    if (status) filters.status = status as string;
    if (startDate) filters.startDate = new Date(startDate as string);
    if (endDate) filters.endDate = new Date(endDate as string);

    const scheduled = await schedulingService.getScheduledApplications(userId, filters);

    res.json({
      success: true,
      data: scheduled,
    });
  } catch (error: any) {
    console.error('Error fetching scheduled applications:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch scheduled applications' });
  }
}

/**
 * Get a single scheduled application
 * GET /api/scheduled-applications/:id
 */
export async function getScheduledApplication(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const scheduledApps = await schedulingService.getScheduledApplications(userId);
    const scheduledApp = scheduledApps.find((app) => app.id === id);

    if (!scheduledApp) {
      return res.status(404).json({ error: 'Scheduled application not found' });
    }

    res.json({
      success: true,
      data: scheduledApp,
    });
  } catch (error: any) {
    console.error('Error fetching scheduled application:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch scheduled application' });
  }
}

/**
 * Update a scheduled application
 * PATCH /api/scheduled-applications/:id
 */
export async function updateScheduledApplication(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const updates = req.body;

    if (updates.scheduledTime) {
      updates.scheduledTime = new Date(updates.scheduledTime);
    }

    const updated = await schedulingService.updateScheduledApplication(id, userId, updates);

    res.json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    console.error('Error updating scheduled application:', error);
    res.status(400).json({ error: error.message || 'Failed to update scheduled application' });
  }
}

/**
 * Cancel a scheduled application
 * DELETE /api/scheduled-applications/:id
 */
export async function cancelScheduledApplication(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const cancelled = await schedulingService.cancelScheduledApplication(id, userId);

    res.json({
      success: true,
      data: cancelled,
    });
  } catch (error: any) {
    console.error('Error cancelling scheduled application:', error);
    res.status(400).json({ error: error.message || 'Failed to cancel scheduled application' });
  }
}

/**
 * Submit a scheduled application immediately
 * POST /api/scheduled-applications/:id/submit
 */
export async function submitScheduledApplicationNow(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const result = await schedulingService.submitScheduledApplicationNow(id, userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error submitting scheduled application:', error);
    res.status(400).json({ error: error.message || 'Failed to submit application' });
  }
}

/**
 * Check if user can submit application (quality threshold check)
 * POST /api/scheduled-applications/check-quality
 */
export async function checkCanSubmit(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { jobId, resumeId, coverLetterId } = req.body;

    if (!jobId) {
      return res.status(400).json({ error: 'jobId is required' });
    }

    const result = await schedulingService.checkCanSubmit(jobId, resumeId, coverLetterId, userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error checking quality:', error);
    res.status(500).json({ error: error.message || 'Failed to check quality' });
  }
}

/**
 * Get calendar events
 * GET /api/calendar/events
 */
export async function getCalendarEvents(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const events = await schedulingService.getCalendarEvents(
      userId,
      new Date(startDate as string),
      new Date(endDate as string)
    );

    res.json({
      success: true,
      data: events,
    });
  } catch (error: any) {
    console.error('Error fetching calendar events:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch calendar events' });
  }
}

/**
 * Get application timing best practices
 * GET /api/application-timing/best-practices
 */
export function getApplicationTimingBestPractices(req: Request, res: Response) {
  try {
    const bestPractices = schedulingService.getApplicationTimingBestPractices();

    res.json({
      success: true,
      data: bestPractices,
    });
  } catch (error: any) {
    console.error('Error fetching best practices:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch best practices' });
  }
}
