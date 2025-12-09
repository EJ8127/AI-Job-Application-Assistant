import { Request, Response } from 'express';
import { prisma } from '../db';
import { aiService } from '../services/aiService';

function extractUserId(req: Request): string | null {
    const anyReq = req as any;
    return anyReq.userId || anyReq.user?.id || anyReq.user?.userId || null;
}

// Get user profile data to pre-fill resume
async function getUserProfileData(userId: string) {
    try {
        // Fetch user profile
        const profile = await prisma.userProfile.findUnique({
            where: { userId },
        });

        // Fetch work experience
        const workExperience = await prisma.workExperience.findMany({
            where: { userId },
            orderBy: { startDate: 'desc' },
        });

        // Fetch education
        const education = await prisma.education.findMany({
            where: { userId },
            orderBy: { graduationDate: 'desc' },
        });

        // Fetch skills
        const skills = await prisma.skill.findMany({
            where: { userId },
        });

        return {
            profile,
            workExperience,
            education,
            skills,
        };
    } catch (error) {
        return {
            profile: null,
            workExperience: [],
            education: [],
            skills: [],
        };
    }
}

// Template-specific seed content with user data
function getTemplateContent(templateType: string, userData: any) {
    const lower = templateType.toLowerCase();

    const profile = userData.profile;
    const workExperience = userData.workExperience || [];
    const education = userData.education || [];
    const skills = userData.skills || [];

    // Build personal info
    const personalInfo = {
        fullName: profile?.fullName ||
            (profile?.firstName && profile?.lastName ? `${profile.firstName} ${profile.lastName}` : null) ||
            profile?.name ||
            'YOUR NAME',

        location: (profile?.locationCity && profile?.locationState ? `${profile.locationCity}, ${profile.locationState}` : null) ||
            profile?.location ||
            (profile?.city && profile?.state ? `${profile.city}, ${profile.state}` : null) ||
            (profile?.locationCity ? profile.locationCity : null) ||
            (profile?.city ? profile.city : null) ||
            'City, State',

        phone: profile?.phone_number ||
            profile?.phoneNumber ||
            profile?.phone ||
            profile?.contactNumber ||
            'Phone Number',

        email: profile?.email ||
            profile?.emailAddress ||
            'email address',

        linkedin: profile?.linkedinUrl ||
            profile?.linkedin ||
            profile?.linkedInUrl ||
            profile?.portfolioUrl ||
            profile?.githubUrl ||
            profile?.website ||
            profile?.websiteUrl ||
            'Personalized LinkedIn URL',
    };

    // Format work experience
    const formattedWorkExperience = workExperience.length > 0
        ? workExperience.slice(0, 3).map((job: any) => ({
            title: job.positionTitle || job.title || job.jobTitle || job.position || 'Job Title',
            company: job.companyName || job.company || job.organization || '',
            location: (job.locationCity && job.locationState ? `${job.locationCity}, ${job.locationState}` : null) ||
                job.location || '',
            startDate: job.startDate ? new Date(job.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '',
            endDate: job.isCurrent || job.current ? 'Present' : (job.endDate ? new Date(job.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : ''),
            current: job.isCurrent || job.current || false,
            bullets: job.description
                ? job.description.split('\n').filter((line: string) => line.trim()).map((line: string) => line.trim())
                : ['Write a concise description of your responsibilities (1-4 lines).', 'Add 3-6 accomplishment statements, starting with an action verb'],
        }))
        : [
            {
                title: 'Job title, organization/department, month and year of employment (Most Recent Job First)',
                company: '',
                location: '',
                startDate: '',
                endDate: 'Present',
                current: true,
                bullets: [
                    'Write a concise description of your responsibilities (1-4 lines).',
                    'Add 3-6 accomplishment statements, starting with an action verb',
                ],
            },
        ];

    // Format education
    const formattedEducation = education.length > 0
        ? education.map((edu: any) => ({
            degree: edu.degreeType || edu.degree || 'Degree/ Major',
            fieldOfStudy: edu.major || edu.fieldOfStudy || edu.field || '',
            institution: edu.institutionName || edu.institution || edu.school || edu.schoolName || edu.university || 'School, City, State',
            graduationDate: edu.graduationDate
                ? new Date(edu.graduationDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                : edu.endDate
                    ? new Date(edu.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                    : '',
        }))
        : [
            {
                degree: 'Degree/ Major',
                fieldOfStudy: '',
                institution: 'School, City, State',
                graduationDate: '',
            },
        ];

    // Get summary text
    const summaryText = profile?.bio || profile?.headline || `Paragraph or bullet points summarizing key strengths that qualify you for the position.
These may include your skills, experience, expertise, training, or professional traits.
You can use 4-8 statements.`;

    // ==================== CHRONOLOGICAL ====================
    if (lower.includes('chrono')) {
        const skillsList = skills.length > 0
            ? skills.slice(0, 10).map((skill: any) => skill.skillName || skill.name || 'Skill')
            : [];

        return {
            personalInfo,
            summary: summaryText,
            workExperience: formattedWorkExperience,
            education: formattedEducation,
            skillsList: skillsList,
            sectionConfig: [
                { id: 'personalInfo', name: 'personalInfo', label: 'Contact Information', enabled: true, order: 1, required: true },
                { id: 'summary', name: 'summary', label: 'Professional Summary', enabled: true, order: 2 },
                { id: 'workExperience', name: 'workExperience', label: 'Work Experience', enabled: true, order: 3 },
                { id: 'education', name: 'education', label: 'Education', enabled: true, order: 4 },
                { id: 'skills', name: 'skills', label: 'Skills', enabled: true, order: 5 },
                { id: 'certifications', name: 'certifications', label: 'Certifications', enabled: false, order: 6 },
                { id: 'projects', name: 'projects', label: 'Projects', enabled: false, order: 7 },
            ],
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 12,
                textColor: '#000000',
                headingColor: '#000000',
                headingAllCaps: true,
                headingFontSize: 10,
                sectionSpacing: 16,
            },
        };
    }

    // ==================== FUNCTIONAL ====================
    if (lower.includes('function')) {
        // Group skills by category
        const groupedSkills: { [key: string]: string[] } = {};

        skills.forEach((skill: any) => {
            const category = skill.skillCategory || skill.category || 'General Skills';
            const skillName = skill.skillName || skill.name || '';

            if (!groupedSkills[category]) {
                groupedSkills[category] = [];
            }
            if (skillName) {
                groupedSkills[category].push(skillName);
            }
        });

        // Convert to array format
        const skillCategories = Object.keys(groupedSkills).length > 0
            ? Object.keys(groupedSkills).slice(0, 3).map(category => ({
                category: category,
                items: groupedSkills[category].slice(0, 5),
            }))
            : [
                {
                    category: 'Expertise/Skill Area #1',
                    items: ['Add 3-6 accomplishment statements relevant to the job requirements, starting with an action verb'],
                },
                {
                    category: 'Expertise/Skill Area #2',
                    items: ['Add accomplishment statements, starting with an action verb'],
                },
                {
                    category: 'Expertise/Skill Area #3',
                    items: ['Add accomplishment statements, starting with an action verb'],
                },
            ];

        return {
            personalInfo,
            summary: summaryText,
            skills: skillCategories,
            workExperience: formattedWorkExperience.map((job: any) => ({
                title: job.title,
                company: job.company,
                location: job.location,
                startDate: job.startDate,
                endDate: job.endDate,
            })),
            education: formattedEducation,
            sectionConfig: [
                { id: 'personalInfo', name: 'personalInfo', label: 'Contact Information', enabled: true, order: 1, required: true },
                { id: 'summary', name: 'summary', label: 'Professional Summary', enabled: true, order: 2 },
                { id: 'skills', name: 'skills', label: 'Skills & Expertise', enabled: true, order: 3 },
                { id: 'projects', name: 'projects', label: 'Key Projects', enabled: false, order: 4 },
                { id: 'workExperience', name: 'workExperience', label: 'Employment History', enabled: true, order: 5 },
                { id: 'education', name: 'education', label: 'Education', enabled: true, order: 6 },
                { id: 'certifications', name: 'certifications', label: 'Certifications', enabled: false, order: 7 },
            ],
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 12,
                textColor: '#000000',
                headingColor: '#000000',
                headingAllCaps: true,
                headingFontSize: 10,
                sectionSpacing: 16,
            },
        };
    }

    // ==================== HYBRID ====================
    if (lower.includes('hybrid')) {
        // For hybrid, show individual skills with placeholder accomplishments
        const skillCategories = skills.length > 0
            ? skills.slice(0, 5).map((skill: any) => ({
                category: skill.skillName || skill.name || 'Skill',
                items: [
                    'Description of duty or accomplishment that validates skill',
                    'Description of duty or accomplishment that validates skill',
                ],
            }))
            : [
                {
                    category: 'Skill',
                    items: [
                        'Description of duty or accomplishment that validates skill',
                        'Description of duty or accomplishment that validates skill',
                    ],
                },
                {
                    category: 'Skill',
                    items: [
                        'Description of duty or accomplishment that validates skill',
                        'Description of duty or accomplishment that validates skill',
                    ],
                },
                {
                    category: 'Skill',
                    items: [
                        'Description of duty or accomplishment that validates skill',
                        'Description of duty or accomplishment that validates skill',
                    ],
                },
            ];

        return {
            personalInfo,
            skills: skillCategories,
            workExperience: formattedWorkExperience,
            education: formattedEducation,
            sectionConfig: [
                { id: 'personalInfo', name: 'personalInfo', label: 'Contact Information', enabled: true, order: 1, required: true },
                { id: 'skills', name: 'skills', label: 'Skills Summary', enabled: true, order: 2 },
                { id: 'workExperience', name: 'workExperience', label: 'Experience', enabled: true, order: 3 },
                { id: 'education', name: 'education', label: 'Education', enabled: true, order: 4 },
                { id: 'certifications', name: 'certifications', label: 'Certifications', enabled: false, order: 5 },
                { id: 'projects', name: 'projects', label: 'Projects', enabled: false, order: 6 },
                { id: 'summary', name: 'summary', label: 'Professional Summary', enabled: false, order: 7 },
            ],
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 12,
                textColor: '#000000',
                headingColor: '#000000',
                headingAllCaps: true,
                headingFontSize: 10,
                sectionSpacing: 16,
            },
        };
    }

    // Fallback
    return {
        personalInfo,
        summary: summaryText,
        workExperience: formattedWorkExperience,
        education: formattedEducation,
        skills: [],
        sectionConfig: [
            { id: 'personalInfo', name: 'personalInfo', label: 'Contact Information', enabled: true, order: 1, required: true },
            { id: 'summary', name: 'summary', label: 'Professional Summary', enabled: true, order: 2 },
            { id: 'workExperience', name: 'workExperience', label: 'Work Experience', enabled: true, order: 3 },
            { id: 'education', name: 'education', label: 'Education', enabled: true, order: 4 },
            { id: 'skills', name: 'skills', label: 'Skills', enabled: true, order: 5 },
            { id: 'certifications', name: 'certifications', label: 'Certifications', enabled: false, order: 6 },
            { id: 'projects', name: 'projects', label: 'Projects', enabled: false, order: 7 },
        ],
        style: {
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 12,
            textColor: '#000000',
            headingColor: '#000000',
            headingAllCaps: true,
            headingFontSize: 10,
            sectionSpacing: 16,
        },
    };
}

export async function getResumesByAuthUser(req: Request, res: Response) {
    try {
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized: no user id found on request' });
        }

        const resumes = await prisma.resume.findMany({
            where: { userId },
            orderBy: [{ isDefault: 'desc' }, { lastModified: 'desc' }],
            include: { template: true },
        });

        const payload = resumes.map((r) => ({
            id: r.id,
            name: r.name,
            userId: r.userId,
            isDefault: r.isDefault,
            isArchived: r.isArchived,
            currentVersion: r.currentVersion,
            createdAt: r.createdAt,
            lastModified: r.lastModified,
            template: {
                id: r.template.id,
                name: r.template.name,
                type: r.template.type,
                preview: r.template.previewUrl,
            },
            content: r.content,
        }));

        return res.status(200).json(payload);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to fetch resumes',
            details: err?.message,
        });
    }
}

export async function createResume(req: Request, res: Response) {
    try {
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized: no user id found on request' });
        }

        const { templateId, name } = req.body;
        if (!templateId) {
            return res.status(400).json({ error: 'templateId is required' });
        }

        const template = await prisma.resumeTemplate.findUnique({
            where: { id: templateId },
        });

        if (!template || !template.isActive) {
            return res.status(404).json({ error: 'Template not found or inactive' });
        }

        const existingResumeCount = await prisma.resume.count({
            where: { userId },
        });
        const shouldBeDefault = existingResumeCount === 0;

        // Fetch user profile data
        const userData = await getUserProfileData(userId);

        // Get template-specific content with user data
        const baseContent = getTemplateContent(template.type || '', userData);

        const newResume = await prisma.resume.create({
            data: {
                userId: userId,
                templateId: templateId,
                name: name || template.name || 'Untitled Resume',
                isDefault: shouldBeDefault,
                content: baseContent,
            },
            include: { template: true },
        });

        return res.status(201).json({
            id: newResume.id,
            name: newResume.name,
            userId: newResume.userId,
            isDefault: newResume.isDefault,
            createdAt: newResume.createdAt,
            lastModified: newResume.lastModified,
            template: {
                id: newResume.template.id,
                name: newResume.template.name,
                type: newResume.template.type,
                preview: newResume.template.previewUrl,
            },
            content: newResume.content,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to create resume',
            details: err?.message,
        });
    }
}

export async function getResumeById(req: Request, res: Response) {
    try {
        const { id } = req.params;

        const resume = await prisma.resume.findUnique({
            where: { id },
            include: { template: true },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        return res.status(200).json({
            id: resume.id,
            name: resume.name,
            userId: resume.userId,
            isDefault: resume.isDefault,
            createdAt: resume.createdAt,
            lastModified: resume.lastModified,
            template: {
                id: resume.template.id,
                name: resume.template.name,
                type: resume.template.type,
                preview: resume.template.previewUrl,
            },
            content: resume.content,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to fetch resume',
            details: err?.message,
        });
    }
}

export async function updateResume(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { name, content } = req.body;

        // Get current resume to check if content changed
        const currentResume = await prisma.resume.findUnique({
            where: { id },
            select: { content: true, name: true, currentVersion: true },
        });

        if (!currentResume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        let updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (content !== undefined) updateData.content = content;

        // Check if content actually changed (to avoid creating versions for no-op saves)
        const contentChanged = content !== undefined &&
            JSON.stringify(content) !== JSON.stringify(currentResume.content);

        // If content changed, create a new version
        if (contentChanged) {
            const newVersionNumber = (currentResume.currentVersion || 0) + 1;

            // Create version record with the NEW content
            await prisma.resumeVersion.create({
                data: {
                    resumeId: id,
                    versionNumber: newVersionNumber,
                    content: content,
                    name: name || currentResume.name,
                    changeNotes: 'Auto-saved',
                },
            });

            // Update version counter
            updateData.currentVersion = newVersionNumber;
        }

        const updated = await prisma.resume.update({
            where: { id },
            data: { ...updateData, lastModified: new Date() },
            include: { template: true },
        });

        return res.status(200).json({
            id: updated.id,
            name: updated.name,
            userId: updated.userId,
            isDefault: updated.isDefault,
            createdAt: updated.createdAt,
            lastModified: updated.lastModified,
            template: {
                id: updated.template.id,
                name: updated.template.name,
                type: updated.template.type,
                preview: updated.template.previewUrl,
            },
            content: updated.content,
            currentVersion: updated.currentVersion,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to update resume',
            details: err?.message,
        });
    }
}

export async function deleteResume(req: Request, res: Response) {
    try {
        const { id } = req.params;
        await prisma.resume.delete({ where: { id } });
        return res.status(204).send();
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to delete resume',
            details: err?.message,
        });
    }
}

export async function setDefaultResume(req: Request, res: Response) {
    try {
        const { id } = req.params;

        const targetResume = await prisma.resume.findUnique({
            where: { id },
        });

        if (!targetResume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        const userId = targetResume.userId;

        await prisma.resume.updateMany({
            where: { userId, NOT: { id } },
            data: { isDefault: false },
        });

        const updated = await prisma.resume.update({
            where: { id },
            data: { isDefault: true, lastModified: new Date() },
            include: { template: true },
        });

        return res.status(200).json({
            id: updated.id,
            name: updated.name,
            userId: updated.userId,
            isDefault: updated.isDefault,
            createdAt: updated.createdAt,
            lastModified: updated.lastModified,
            template: {
                id: updated.template.id,
                name: updated.template.name,
                type: updated.template.type,
                preview: updated.template.previewUrl,
            },
            content: updated.content,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to set default resume',
            details: err?.message,
        });
    }
}

// ============================================
// VERSION MANAGEMENT
// ============================================

export async function getResumeVersions(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resume = await prisma.resume.findUnique({
            where: { id },
            select: { userId: true },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        if (resume.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to view this resume' });
        }

        const versions = await prisma.resumeVersion.findMany({
            where: { resumeId: id },
            orderBy: { versionNumber: 'desc' },
            select: {
                id: true,
                versionNumber: true,
                name: true,
                changeNotes: true,
                createdAt: true,
            },
        });

        return res.status(200).json(versions);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to fetch resume versions',
            details: err?.message,
        });
    }
}

export async function getResumeVersion(req: Request, res: Response) {
    try {
        const { id, versionId } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resume = await prisma.resume.findUnique({
            where: { id },
            select: { userId: true },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        if (resume.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to view this resume' });
        }

        const version = await prisma.resumeVersion.findUnique({
            where: { id: versionId },
        });

        if (!version || version.resumeId !== id) {
            return res.status(404).json({ error: 'Version not found' });
        }

        return res.status(200).json(version);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to fetch resume version',
            details: err?.message,
        });
    }
}

export async function saveResumeVersion(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { changeNotes } = req.body;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resume = await prisma.resume.findUnique({
            where: { id },
            include: { template: true },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        if (resume.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this resume' });
        }

        // Create a new version with current content
        const newVersion = await prisma.resumeVersion.create({
            data: {
                resumeId: id,
                versionNumber: resume.currentVersion,
                content: resume.content as any,
                name: resume.name,
                changeNotes: changeNotes || null,
            },
        });

        // Increment the version number on the resume
        await prisma.resume.update({
            where: { id },
            data: {
                currentVersion: resume.currentVersion + 1,
                lastModified: new Date(),
            },
        });

        return res.status(201).json({
            id: newVersion.id,
            versionNumber: newVersion.versionNumber,
            name: newVersion.name,
            changeNotes: newVersion.changeNotes,
            createdAt: newVersion.createdAt,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to save resume version',
            details: err?.message,
        });
    }
}

export async function restoreResumeVersion(req: Request, res: Response) {
    try {
        const { id, versionId } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resume = await prisma.resume.findUnique({
            where: { id },
            include: { template: true },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        if (resume.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this resume' });
        }

        const version = await prisma.resumeVersion.findUnique({
            where: { id: versionId },
        });

        if (!version || version.resumeId !== id) {
            return res.status(404).json({ error: 'Version not found' });
        }

        // Get the highest version number to avoid conflicts
        const latestVersion = await prisma.resumeVersion.findFirst({
            where: { resumeId: id },
            orderBy: { versionNumber: 'desc' },
            select: { versionNumber: true },
        });
        const nextVersionNumber = (latestVersion?.versionNumber || resume.currentVersion || 0) + 1;

        // Save current state as a new version before restoring
        await prisma.resumeVersion.create({
            data: {
                resumeId: id,
                versionNumber: nextVersionNumber,
                content: resume.content as any,
                name: resume.name,
                changeNotes: `Auto-saved before restoring to version ${version.versionNumber}`,
            },
        });

        // Restore the content from the selected version
        const updated = await prisma.resume.update({
            where: { id },
            data: {
                content: version.content as any,
                name: version.name,
                currentVersion: nextVersionNumber + 1,
                lastModified: new Date(),
            },
            include: { template: true },
        });

        return res.status(200).json({
            id: updated.id,
            name: updated.name,
            userId: updated.userId,
            isDefault: updated.isDefault,
            createdAt: updated.createdAt,
            lastModified: updated.lastModified,
            currentVersion: updated.currentVersion,
            template: {
                id: updated.template.id,
                name: updated.template.name,
                type: updated.template.type,
                preview: updated.template.previewUrl,
            },
            content: updated.content,
            restoredFromVersion: version.versionNumber,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to restore resume version',
            details: err?.message,
        });
    }
}

export async function archiveResume(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resume = await prisma.resume.findUnique({
            where: { id },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        if (resume.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this resume' });
        }

        const updated = await prisma.resume.update({
            where: { id },
            data: { isArchived: true },
        });

        return res.status(200).json({ message: 'Resume archived', id: updated.id });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to archive resume',
            details: err?.message,
        });
    }
}

export async function unarchiveResume(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resume = await prisma.resume.findUnique({
            where: { id },
        });

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        if (resume.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this resume' });
        }

        const updated = await prisma.resume.update({
            where: { id },
            data: { isArchived: false },
        });

        return res.status(200).json({ message: 'Resume unarchived', id: updated.id });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to unarchive resume',
            details: err?.message,
        });
    }
}

// Get performance stats for all resumes (job application outcomes)
export async function getResumePerformanceStats(req: Request, res: Response) {
    try {
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Get all resumes for the user
        const resumes = await prisma.resume.findMany({
            where: { userId, isArchived: false },
            select: { id: true, name: true },
        });

        // Get all jobs with their resume links and current status
        const jobs = await prisma.jobOpportunity.findMany({
            where: {
                userId,
                resumeId: { not: null }
            },
            select: {
                id: true,
                resumeId: true,
                currentStatus: true,
                createdAt: true,
            },
        });

        // Calculate stats for each resume
        const resumeStats = resumes.map(resume => {
            const resumeJobs = jobs.filter(j => j.resumeId === resume.id);
            const totalApplications = resumeJobs.length;

            // Count different outcomes based on currentStatus
            const responses = resumeJobs.filter(j =>
                j.currentStatus && ['rejected', 'interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
            ).length;

            const interviews = resumeJobs.filter(j =>
                j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
            ).length;

            const offers = resumeJobs.filter(j =>
                j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
            ).length;

            const responseRate = totalApplications > 0 ? Math.round((responses / totalApplications) * 100) : 0;
            const interviewRate = totalApplications > 0 ? Math.round((interviews / totalApplications) * 100) : 0;
            const offerRate = totalApplications > 0 ? Math.round((offers / totalApplications) * 100) : 0;

            return {
                resumeId: resume.id,
                resumeName: resume.name,
                totalApplications,
                responses,
                interviews,
                offers,
                responseRate,
                interviewRate,
                offerRate,
            };
        });

        // Also include stats for jobs without a resume linked
        const unlinkedJobs = jobs.filter(j => !j.resumeId);

        // Overall stats
        const totalJobs = jobs.length;
        const totalResponses = jobs.filter(j =>
            j.currentStatus && ['rejected', 'interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
        ).length;
        const totalInterviews = jobs.filter(j =>
            j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
        ).length;
        const totalOffers = jobs.filter(j =>
            j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
        ).length;

        return res.status(200).json({
            resumeStats: resumeStats.filter(r => r.totalApplications > 0), // Only show resumes that have been used
            allResumes: resumeStats, // Include all resumes for selection purposes
            overall: {
                totalApplications: totalJobs,
                responses: totalResponses,
                interviews: totalInterviews,
                offers: totalOffers,
                responseRate: totalJobs > 0 ? Math.round((totalResponses / totalJobs) * 100) : 0,
                interviewRate: totalJobs > 0 ? Math.round((totalInterviews / totalJobs) * 100) : 0,
                offerRate: totalJobs > 0 ? Math.round((totalOffers / totalJobs) * 100) : 0,
            },
            unlinkedJobsCount: unlinkedJobs.length,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to get resume performance stats',
            details: err?.message,
        });
    }
}

export async function getDocumentPerformanceInsights(req: Request, res: Response) {
    try {
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const resumes = await prisma.resume.findMany({
            where: { userId, isArchived: false },
            select: {
                id: true,
                name: true,
                content: true,
                template: { select: { type: true } }
            },
        });

        const coverLetters = await prisma.cover_letters.findMany({
            where: { user_id: userId, is_archived: false },
            select: {
                id: true,
                title: true,
                content: true,
                tone: true,
            },
        });

        const jobs = await prisma.jobOpportunity.findMany({
            where: { userId },
            select: {
                id: true,
                title: true,
                company: true,
                industry: true,
                resumeId: true,
                coverLetterId: true,
                currentStatus: true,
                createdAt: true,
            },
        });

        const resumePerformance = resumes.map(resume => {
            const resumeJobs = jobs.filter(j => j.resumeId === resume.id);
            const totalApps = resumeJobs.length;
            const interviews = resumeJobs.filter(j =>
                j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
            ).length;
            const offers = resumeJobs.filter(j =>
                j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
            ).length;

            const content = resume.content as any;
            const hasObjective = !!(content?.summary || content?.objective);
            const experienceCount = content?.workExperience?.length || 0;
            const skillsCount = content?.skillsList?.length || content?.skills?.length || 0;
            const educationCount = content?.education?.length || 0;

            return {
                id: resume.id,
                name: resume.name,
                templateType: resume.template?.type || 'unknown',
                totalApplications: totalApps,
                interviewRate: totalApps > 0 ? Math.round((interviews / totalApps) * 100) : 0,
                offerRate: totalApps > 0 ? Math.round((offers / totalApps) * 100) : 0,
                structure: { hasObjective, experienceCount, skillsCount, educationCount },
                industries: [...new Set(resumeJobs.map(j => j.industry))],
            };
        });

        const coverLetterPerformance = coverLetters.map(cl => {
            const clJobs = jobs.filter(j => j.coverLetterId === cl.id);
            const totalApps = clJobs.length;
            const interviews = clJobs.filter(j =>
                j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
            ).length;
            const offers = clJobs.filter(j =>
                j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
            ).length;

            const content = cl.content as any;
            const contentLength = typeof content === 'string' ? content.length : JSON.stringify(content).length;

            return {
                id: cl.id,
                name: cl.title,
                tone: cl.tone,
                totalApplications: totalApps,
                interviewRate: totalApps > 0 ? Math.round((interviews / totalApps) * 100) : 0,
                offerRate: totalApps > 0 ? Math.round((offers / totalApps) * 100) : 0,
                contentLength,
                industries: [...new Set(clJobs.map(j => j.industry))],
            };
        });

        const analysisContext = {
            resumePerformance: resumePerformance.filter(r => r.totalApplications > 0),
            coverLetterPerformance: coverLetterPerformance.filter(c => c.totalApplications > 0),
            totalJobs: jobs.length,
            overallStats: {
                totalInterviews: jobs.filter(j =>
                    j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
                ).length,
                totalOffers: jobs.filter(j =>
                    j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
                ).length,
            }
        };

        if (analysisContext.resumePerformance.length === 0 && analysisContext.coverLetterPerformance.length === 0) {
            return res.status(200).json({
                insights: null,
                message: 'Not enough data to generate insights. Link documents to job applications and track outcomes to get AI-powered insights.',
            });
        }

        const insights = await aiService.generateDocumentPerformanceInsights(analysisContext);

        return res.status(200).json({
            insights,
            analyzedResumes: analysisContext.resumePerformance.length,
            analyzedCoverLetters: analysisContext.coverLetterPerformance.length,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to generate document insights',
            details: err?.message,
        });
    }
}