export type ReferenceType = 'professional' | 'academic' | 'personal' | 'character';

export type ReferenceRequestStatus =
    | 'pending'
    | 'requested'
    | 'in_progress'
    | 'completed'
    | 'declined'
    | 'expired';

export interface ProfessionalReference {
    id: string;
    userId: string;
    contactId: string;
    referenceType: ReferenceType;
    relationship: string;
    yearsKnown?: number | null;
    willingToProvide: boolean;
    preferredContact?: string | null;
    bestFor: string[];
    lastUsedDate?: string | null;
    timesUsed: number;
    preparationNotes?: string | null;
    feedback?: string | null;
    successRate?: number | null;
    availabilityNotes?: string | null;
    isActive: boolean;
    createdAt?: string | null;
    updatedAt?: string | null;

    // Related data
    professional_contacts?: {
        id: string;
        fullName: string;
        email?: string | null;
        phone?: string | null;
        company?: string | null;
        jobTitle?: string | null;
        linkedinUrl?: string | null;
        relationshipType?: string | null;
        relationshipStrength?: number | null;
    };
    reference_requests?: ReferenceRequest[];
}

export interface ReferenceRequest {
    id: string;
    userId: string;
    referenceId: string;
    jobId?: string | null;
    status: ReferenceRequestStatus;
    requestDate: string;
    dueDate?: string | null;
    completedDate?: string | null;
    requestMessage?: string | null;
    preparationMaterials?: string | null;
    talkingPoints: string[];
    feedbackReceived?: string | null;
    recommendation?: string | null;
    rating?: number | null;
    followUpSent: boolean;
    thankYouSent: boolean;
    createdAt?: string | null;
    updatedAt?: string | null;

    // Related data
    professional_references?: ProfessionalReference;
    job_opportunity?: {
        id: string;
        title: string;
        company: string;
        description?: string | null;
        currentStatus?: string | null;
        postingUrl?: string | null;
    } | null;
}

export interface CreateReferenceData {
    contactId: string;
    referenceType?: ReferenceType;
    relationship: string;
    yearsKnown?: number;
    willingToProvide?: boolean;
    preferredContact?: string;
    bestFor?: string[];
    preparationNotes?: string;
    availabilityNotes?: string;
    isActive?: boolean;
}

export interface UpdateReferenceData extends Partial<CreateReferenceData> {
    feedback?: string;
    successRate?: number;
    lastUsedDate?: string;
    timesUsed?: number;
}

export interface CreateReferenceRequestData {
    referenceId: string;
    jobId?: string;
    status?: ReferenceRequestStatus;
    requestDate?: string;
    dueDate?: string;
    requestMessage?: string;
    preparationMaterials?: string;
    talkingPoints?: string[];
}

export interface UpdateReferenceRequestData extends Partial<CreateReferenceRequestData> {
    completedDate?: string;
    feedbackReceived?: string;
    recommendation?: string;
    rating?: number;
    followUpSent?: boolean;
    thankYouSent?: boolean;
}

export interface CompleteReferenceRequestData {
    feedbackReceived?: string;
    recommendation?: string;
    rating?: number;
    thankYouSent?: boolean;
}

export interface ReferencesResponse {
    references: ProfessionalReference[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export interface ReferenceRequestsResponse {
    requests: ReferenceRequest[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}
