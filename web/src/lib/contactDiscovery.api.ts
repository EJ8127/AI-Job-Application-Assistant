import { apiClient } from './api';

export interface SuggestedContact {
    id: string;
    fullName: string;
    company?: string;
    jobTitle?: string;
    industry?: string;
    linkedinUrl?: string;
    profilePhotoUrl?: string;
    connectionReason: string[];
    connectionScore: number;
    connectionPath?: {
        type: 'direct' | 'second_degree' | 'third_degree' | 'alumni' | 'industry' | 'event';
        through?: string;
        details?: string;
    }[];
    mutualConnections?: string[];
    aiRecommendation?: string;
}

export interface ContactSuggestionsResponse {
    success: boolean;
    data: {
        suggestions: SuggestedContact[];
        total: number;
        aiInsights?: string;
        criteria?: {
            targetCompanies: string[];
            targetIndustries: string[];
            targetRoles: string[];
        };
    };
}

export interface ConnectionPath {
    type: string;
    strength: string;
    description: string;
    contacts?: Array<{
        id?: string;
        name: string;
        jobTitle?: string;
        company?: string;
    }>;
}

export interface ConnectionPathResponse {
    success: boolean;
    data: {
        targetContact: {
            id: string;
            name: string;
            company?: string;
            jobTitle?: string;
        };
        connectionPaths: ConnectionPath[];
        totalPaths: number;
    };
}

export async function getSuggestedContacts(params?: {
    limit?: number;
    diversityFocused?: boolean;
}): Promise<SuggestedContact[]> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.diversityFocused) queryParams.append('diversityFocused', 'true');

    const url = `/contact-discovery/suggestions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const data = await apiClient.fetch<ContactSuggestionsResponse>(url);
    return data.data.suggestions;
}

export async function getConnectionPath(contactId: string): Promise<ConnectionPath[]> {
    const data = await apiClient.fetch<ConnectionPathResponse>(
        `/contact-discovery/connection-path/${contactId}`
    );
    return data.data.connectionPaths;
}

export async function initiateOutreach(
    contactId: string,
    message: string,
    outreachType?: string,
    contactData?: {
        fullName: string;
        firstName?: string;
        lastName?: string;
        email?: string;
        company?: string;
        jobTitle?: string;
        industry?: string;
        linkedinUrl?: string;
    }
): Promise<void> {
    await apiClient.fetch<void>(
        `/contact-discovery/initiate-outreach/${contactId}`,
        {
            method: 'POST',
            body: JSON.stringify({ message, outreachType, contactData }),
        }
    );
}

export async function trackDiscoverySuccess(contactId: string, outcome: string, notes?: string): Promise<void> {
    await apiClient.fetch<void>(
        '/contact-discovery/track-success',
        {
            method: 'POST',
            body: JSON.stringify({ contactId, outcome, notes }),
        }
    );
}

export async function generateOutreachMessage(params: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    connectionPaths?: Array<{
        type: 'direct' | 'second_degree' | 'third_degree' | 'alumni' | 'industry' | 'event';
        through?: string;
        details?: string;
    }>;
}): Promise<string> {
    const response = await apiClient.fetch<{ success: boolean; data: { message: string } }>(
        '/contact-discovery/generate-message',
        {
            method: 'POST',
            body: JSON.stringify(params),
        }
    );
    return response.data.message;
}
