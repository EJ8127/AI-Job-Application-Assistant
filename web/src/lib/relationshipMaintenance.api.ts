import { ProfessionalContact } from './contacts.api';
import { apiClient } from './api';

export interface RelationshipReminder {
    id: string;
    user_id: string;
    contact_id: string;
    reminder_type: string;
    reminder_date: string;
    message?: string;
    priority: number;
    completed: boolean;
    completed_date?: string;
    snooze_until?: string;
    notes?: string;
    created_at?: string;
    updated_at?: string;
    professional_contacts: {
        id: string;
        fullName: string;
        company?: string;
        jobTitle?: string;
        relationshipStrength?: number;
        lastContactDate?: string;
    };
}

export interface RelationshipHealthScore {
    healthScore: number;
    daysSinceLastContact: number;
    interactionFrequency: number;
    recentEngagements: number;
    relationshipStrength: number;
    recommendation: string;
}

export interface ContactEngagement {
    id: string;
    contactId: string;
    interactionType: string;
    interactionDate: string;
    notes?: string;
    outcome?: string;
    relationshipChange?: number;
    createdAt: string;
    updatedAt: string;
}

export interface CreateReminderInput {
    contactId: string;
    reminderType: string;
    reminderDate: string;
    message?: string;
    priority?: number;
}

export interface GetRemindersParams {
    completed?: boolean;
    upcoming?: boolean;
}

export async function getRelationshipReminders(params?: GetRemindersParams): Promise<RelationshipReminder[]> {
    const queryParams = new URLSearchParams();
    if (params?.completed !== undefined) {
        queryParams.append('completed', params.completed.toString());
    }
    if (params?.upcoming) {
        queryParams.append('upcoming', 'true');
    }

    const url = `/relationship-maintenance/reminders${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const data = await apiClient.fetch<{ success: boolean; data: RelationshipReminder[] }>(url);
    return data.data;
}

export async function createRelationshipReminder(input: CreateReminderInput): Promise<RelationshipReminder> {
    const data = await apiClient.fetch<{ success: boolean; data: RelationshipReminder }>(
        '/relationship-maintenance/reminders',
        {
            method: 'POST',
            body: JSON.stringify(input),
        }
    );
    return data.data;
}

export async function completeRelationshipReminder(reminderId: string, notes?: string): Promise<RelationshipReminder> {
    const data = await apiClient.fetch<{ success: boolean; data: RelationshipReminder }>(
        `/relationship-maintenance/reminders/${reminderId}/complete`,
        {
            method: 'PUT',
            body: JSON.stringify({ notes }),
        }
    );
    return data.data;
}

export async function snoozeRelationshipReminder(reminderId: string, snoozeUntil: string): Promise<RelationshipReminder> {
    const data = await apiClient.fetch<{ success: boolean; data: RelationshipReminder }>(
        `/relationship-maintenance/reminders/${reminderId}/snooze`,
        {
            method: 'PUT',
            body: JSON.stringify({ snoozeUntil }),
        }
    );
    return data.data;
}

export async function deleteRelationshipReminder(reminderId: string): Promise<void> {
    await apiClient.fetch<void>(
        `/relationship-maintenance/reminders/${reminderId}`,
        {
            method: 'DELETE',
        }
    );
}

export async function getRelationshipHealthScore(contactId: string): Promise<RelationshipHealthScore> {
    const data = await apiClient.fetch<{ success: boolean; data: RelationshipHealthScore }>(
        `/relationship-maintenance/health/${contactId}`
    );
    return data.data;
}

export async function getEngagementHistory(contactId: string): Promise<ContactEngagement[]> {
    const data = await apiClient.fetch<{ success: boolean; data: ContactEngagement[] }>(
        `/relationship-maintenance/engagement/${contactId}`
    );
    return data.data;
}

// AI Message Generation Functions

export async function generateRelationshipCheckIn(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    relationshipStrength?: number;
    lastContactDate?: string;
}): Promise<{ message: string }> {
    const data = await apiClient.fetch<{ success: boolean; data: { message: string } }>(
        '/ai/relationship/check-in',
        {
            method: 'POST',
            body: JSON.stringify(input),
        }
    );
    return data.data;
}

export async function generateCongratulationsMessage(input: {
    contactName: string;
    contactCompany?: string;
    achievement: string;
}): Promise<{ message: string }> {
    const data = await apiClient.fetch<{ success: boolean; data: { message: string } }>(
        '/ai/relationship/congratulations',
        {
            method: 'POST',
            body: JSON.stringify(input),
        }
    );
    return data.data;
}

export async function generateIndustryNewsMessage(input: {
    contactName: string;
    contactCompany?: string;
    contactIndustry?: string;
    newsItem: string;
}): Promise<{ message: string }> {
    const data = await apiClient.fetch<{ success: boolean; data: { message: string } }>(
        '/ai/relationship/industry-news',
        {
            method: 'POST',
            body: JSON.stringify(input),
        }
    );
    return data.data;
}

export async function generateThankYouMessage(input: {
    contactName: string;
    contactCompany?: string;
    reason: string;
}): Promise<{ message: string }> {
    const data = await apiClient.fetch<{ success: boolean; data: { message: string } }>(
        '/ai/relationship/thank-you',
        {
            method: 'POST',
            body: JSON.stringify(input),
        }
    );
    return data.data;
}

export interface RelationshipActivity {
    type: string;
    title: string;
    description: string;
    effort: 'low' | 'medium' | 'high';
}

export async function generateRelationshipActivities(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    relationshipType?: string;
    relationshipStrength?: number;
    sharedInterests?: string[];
    recentInteractions?: number;
    daysSinceLastContact?: number;
}): Promise<{ activities: RelationshipActivity[] }> {
    const data = await apiClient.fetch<{ success: boolean; data: { activities: RelationshipActivity[] } }>(
        '/ai/relationship/activities',
        {
            method: 'POST',
            body: JSON.stringify(input),
        }
    );
    return data.data;
}
