// skills.api.ts
import { apiClient } from "./api";

export interface Skill {
    id: string;
    userId: string;
    skillName: string;
    proficiencyLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    skillCategory: 'technical' | 'soft-skills' | 'languages' | 'industry-specific';
    displayOrder?: number;
    createdAt?: string;
    updatedAt?: string;
}

// what the client sends when creating/updating from the UI
export type CreateSkillInput = Omit<Skill, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;

export async function getUserSkills(userId: string): Promise<Skill[]> {
    return apiClient.fetch<Skill[]>(`/skills/user/${userId}`);
}

export async function createSkill(skill: CreateSkillInput): Promise<Skill> {
    return apiClient.fetch<Skill>('/skills', {
        method: 'POST',
        body: JSON.stringify(skill),
    });
}

export async function updateSkill(id: string, updates: Partial<CreateSkillInput>): Promise<Skill> {
    return apiClient.fetch<Skill>(`/skills/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
    });
}

export async function deleteSkill(id: string): Promise<void> {
    return apiClient.fetch<void>(`/skills/${id}`, {
        method: 'DELETE',
    });
}
