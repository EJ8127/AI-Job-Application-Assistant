import { apiClient } from './api';
import type {
    ProfessionalReference,
    ReferenceRequest,
    CreateReferenceData,
    UpdateReferenceData,
    CreateReferenceRequestData,
    UpdateReferenceRequestData,
    CompleteReferenceRequestData,
    ReferencesResponse,
    ReferenceRequestsResponse,
} from '@/types/reference.types';

export type {
    ProfessionalReference,
    ReferenceRequest,
    CreateReferenceData,
    UpdateReferenceData,
    CreateReferenceRequestData,
    UpdateReferenceRequestData,
    CompleteReferenceRequestData,
    ReferencesResponse,
    ReferenceRequestsResponse,
};

const REFERENCE_BASE = '/professional-references';
const REQUEST_BASE = '/reference-requests';

// Professional References

export const getProfessionalReferences = async (params?: {
    referenceType?: string;
    isActive?: boolean;
    willingToProvide?: boolean;
    search?: string;
    page?: number;
    limit?: number;
}): Promise<ReferencesResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.referenceType) queryParams.append('referenceType', params.referenceType);
    if (params?.isActive !== undefined) queryParams.append('isActive', String(params.isActive));
    if (params?.willingToProvide !== undefined) queryParams.append('willingToProvide', String(params.willingToProvide));
    if (params?.search) queryParams.append('search', params.search);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const query = queryParams.toString();
    const url = `${REFERENCE_BASE}${query ? `?${query}` : ''}`;

    return apiClient.fetch<ReferencesResponse>(url);
};

export const getProfessionalReference = async (id: string): Promise<ProfessionalReference> => {
    return apiClient.fetch<ProfessionalReference>(`${REFERENCE_BASE}/${id}`);
};

export const createProfessionalReference = async (
    data: CreateReferenceData
): Promise<ProfessionalReference> => {
    const payload: any = { ...data };

    if (!payload.contactId) {
        throw new Error('Contact ID is required');
    }

    if (!payload.relationship) {
        throw new Error('Relationship description is required');
    }

    // Ensure arrays
    if (!Array.isArray(payload.bestFor)) {
        payload.bestFor = [];
    }

    // Clean up empty values
    Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === null) {
            delete payload[key];
        }
    });

    return apiClient.fetch<ProfessionalReference>(REFERENCE_BASE, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
};

export const updateProfessionalReference = async (
    id: string,
    data: UpdateReferenceData
): Promise<ProfessionalReference> => {
    const payload: any = { ...data };

    // Clean up empty values
    Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === null) {
            delete payload[key];
        }
    });

    return apiClient.fetch<ProfessionalReference>(`${REFERENCE_BASE}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
};

export const deleteProfessionalReference = async (id: string): Promise<void> => {
    return apiClient.fetch<void>(`${REFERENCE_BASE}/${id}`, {
        method: 'DELETE',
    });
};

export const getAvailableReferences = async (): Promise<ProfessionalReference[]> => {
    return apiClient.fetch<ProfessionalReference[]>(`${REFERENCE_BASE}/available`);
};

export const updateReferenceAvailability = async (
    id: string,
    data: { isActive?: boolean; availabilityNotes?: string }
): Promise<ProfessionalReference> => {
    return apiClient.fetch<ProfessionalReference>(`${REFERENCE_BASE}/${id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
};

// Reference Requests

export const getReferenceRequests = async (params?: {
    status?: string;
    jobId?: string;
    referenceId?: string;
    page?: number;
    limit?: number;
}): Promise<ReferenceRequestsResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.jobId) queryParams.append('jobId', params.jobId);
    if (params?.referenceId) queryParams.append('referenceId', params.referenceId);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const query = queryParams.toString();
    const url = `${REQUEST_BASE}${query ? `?${query}` : ''}`;

    return apiClient.fetch<ReferenceRequestsResponse>(url);
};

export const getReferenceRequest = async (id: string): Promise<ReferenceRequest> => {
    return apiClient.fetch<ReferenceRequest>(`${REQUEST_BASE}/${id}`);
};

export const createReferenceRequest = async (
    data: CreateReferenceRequestData
): Promise<ReferenceRequest> => {
    const payload: any = { ...data };

    if (!payload.referenceId) {
        throw new Error('Reference ID is required');
    }

    // Ensure arrays
    if (!Array.isArray(payload.talkingPoints)) {
        payload.talkingPoints = [];
    }

    // Set default status if not provided
    if (!payload.status) {
        payload.status = 'pending';
    }

    // Clean up empty values
    Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === null) {
            delete payload[key];
        }
    });

    return apiClient.fetch<ReferenceRequest>(REQUEST_BASE, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
};

export const updateReferenceRequest = async (
    id: string,
    data: UpdateReferenceRequestData
): Promise<ReferenceRequest> => {
    const payload: any = { ...data };

    // Clean up empty values
    Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === null) {
            delete payload[key];
        }
    });

    return apiClient.fetch<ReferenceRequest>(`${REQUEST_BASE}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
};

export const completeReferenceRequest = async (
    id: string,
    data: CompleteReferenceRequestData
): Promise<ReferenceRequest> => {
    return apiClient.fetch<ReferenceRequest>(`${REQUEST_BASE}/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const deleteReferenceRequest = async (id: string): Promise<void> => {
    return apiClient.fetch<void>(`${REQUEST_BASE}/${id}`, {
        method: 'DELETE',
    });
};

export const getPendingReferenceRequests = async (): Promise<ReferenceRequest[]> => {
    return apiClient.fetch<ReferenceRequest[]>(`${REQUEST_BASE}/pending`);
};
