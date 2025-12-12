import { Response } from 'express';
import { prisma } from '../db';
import { sendErrorResponse } from '../utils/errorResponse';
import { AuthRequest } from '../middleware/auth.middleware';
import { aiService } from '../services/aiService';

interface SuggestedContact {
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

export const getSuggestedContacts = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { limit = '10', diversityFocused } = req.query;

        // Get user profile with all relevant data for AI analysis
        const userProfile = await prisma.userProfile.findUnique({
            where: { userId },
            include: {
                professionalContacts: {
                    select: {
                        id: true,
                        fullName: true,
                        company: true,
                        industry: true,
                        jobTitle: true,
                    },
                },
                jobOpportunities: {
                    where: {
                        currentStatus: {
                            in: ['interested', 'applied', 'interview'],
                        },
                    },
                    include: {
                        companyRef: true,
                    },
                },
                education: {
                    select: {
                        institutionName: true,
                        degreeType: true,
                        major: true,
                    },
                },
                skills: {
                    select: {
                        skillName: true,
                        proficiencyLevel: true,
                    },
                },
                workExperiences: {
                    select: {
                        companyName: true,
                        positionTitle: true,
                    },
                },
                networkingEvents: {
                    where: {
                        status: {
                            in: ['planned', 'registered', 'attended'],
                        },
                    },
                    select: {
                        targetCompanies: true,
                        targetRoles: true,
                        industry: true,
                    },
                },
            },
        });

        if (!userProfile) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'User profile not found');
            return;
        }

        // Prepare data for AI to generate realistic contact suggestions
        const userContext  = {
            industry: userProfile.industry,
            headline: userProfile.headline,
            careerLevel: userProfile.careerLevel,
            targetCompanies: userProfile.jobOpportunities.map(j => j.company).filter(Boolean),
            targetIndustries: userProfile.jobOpportunities.map(j => j.industry).filter(Boolean),
            targetRoles: userProfile.jobOpportunities.map(j => j.title).filter(Boolean),
            currentCompanies: userProfile.workExperiences.map(w => w.companyName).filter(Boolean),
            skills: userProfile.skills.map(s => s.skillName),
            education: userProfile.education.map(e => ({
                institution: e.institutionName,
                degree: e.degreeType,
                major: e.major,
            })),
            networkingGoals: {
                companies: userProfile.networkingEvents.flatMap(e => e.targetCompanies),
                roles: userProfile.networkingEvents.flatMap(e => e.targetRoles),
                industries: userProfile.networkingEvents.map(e => e.industry || "").filter(Boolean),
            },
            existingNetwork: userProfile.professionalContacts.map(c => ({
                company: c.company,
                industry: c.industry,
                role: c.jobTitle,
            })),
        };

        // Use AI to generate realistic fictional contacts based on user's career goals
        const aiGenerated = await aiService.generateMockContactSuggestions({
            userContext,
            limit: parseInt(limit as string),
            diversityFocused: diversityFocused === 'true',
        });

        // Transform AI-generated contacts into our format
        const suggestions: SuggestedContact[] = aiGenerated.contacts.map((contact: any) => ({
            id: `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Temporary ID for mock contacts
            fullName: contact.fullName,
            company: contact.company,
            jobTitle: contact.jobTitle,
            industry: contact.industry,
            linkedinUrl: contact.linkedinUrl,
            profilePhotoUrl: undefined,
            connectionReason: contact.reasons || [],
            connectionScore: contact.score || 50,
            connectionPath: contact.connectionPaths || [],
            aiRecommendation: contact.recommendation,
        }));

        res.status(200).json({
            success: true,
            data: {
                suggestions,
                total: suggestions.length,
                aiInsights: aiGenerated.insights,
                criteria: {
                    targetCompanies: userContext.targetCompanies,
                    targetIndustries: userContext.targetIndustries,
                    targetRoles: userContext.targetRoles,
                },
            },
        });
    } catch (error: any) {
        console.error('Error getting suggested contacts:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to get contact suggestions');
    }
};

export const getConnectionPath = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId } = req.params;

        // For mock contacts, the connection paths are embedded in the contact data from AI
        // We need to look them up from the session or regenerate
        // For now, return a helpful message that paths are shown in the discovery view
        if (contactId.startsWith('mock-')) {
            res.status(200).json({
                success: true,
                data: {
                    targetContact: {
                        id: contactId,
                        name: 'Practice Contact',
                    },
                    connectionPaths: [
                        {
                            type: 'discovery',
                            strength: 'medium',
                            description: 'Connection paths are displayed in the discovery view. Send outreach to save this contact and track the relationship.',
                        },
                    ],
                    totalPaths: 1,
                },
            });
            return;
        }

        // For real contacts from database
        const targetContact = await prisma.professionalContact.findUnique({
            where: { id: contactId },
        });

        if (!targetContact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        const userContacts = await prisma.professionalContact.findMany({
            where: { userId },
        });

        const connectionPaths: any[] = [];

        if (targetContact.company) {
            const mutualCompanyContacts = userContacts.filter(
                c => c.company === targetContact.company
            );

            if (mutualCompanyContacts.length > 0) {
                connectionPaths.push({
                    type: 'company',
                    strength: 'strong',
                    description: `${mutualCompanyContacts.length} mutual connection(s) at ${targetContact.company}`,
                    contacts: mutualCompanyContacts.map(c => ({
                        id: c.id,
                        name: c.fullName,
                        jobTitle: c.jobTitle,
                    })),
                });
            }
        }

        if (targetContact.industry) {
            const industryContacts = userContacts.filter(
                c => c.industry === targetContact.industry && c.company !== targetContact.company
            );

            if (industryContacts.length > 0) {
                connectionPaths.push({
                    type: 'industry',
                    strength: 'medium',
                    description: `${industryContacts.length} connection(s) in ${targetContact.industry}`,
                    contacts: industryContacts.slice(0, 5).map(c => ({
                        id: c.id,
                        name: c.fullName,
                        company: c.company,
                    })),
                });
            }
        }

        if (targetContact.mutualConnections && targetContact.mutualConnections.length > 0) {
            connectionPaths.push({
                type: 'mutual',
                strength: 'strong',
                description: `${targetContact.mutualConnections.length} listed mutual connection(s)`,
                contacts: targetContact.mutualConnections.map(name => ({ name })),
            });
        }

        res.status(200).json({
            success: true,
            data: {
                targetContact: {
                    id: targetContact.id,
                    name: targetContact.fullName,
                    company: targetContact.company,
                    jobTitle: targetContact.jobTitle,
                },
                connectionPaths,
                totalPaths: connectionPaths.length,
            },
        });
    } catch (error: any) {
        console.error('Error getting connection path:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to get connection path');
    }
};

export const initiateOutreach = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId } = req.params;
        const { message, outreachType } = req.body;

        // Handle mock contacts - create as new contact
        if (contactId.startsWith('mock-')) {
            // Extract contact info from the request or generate placeholder
            const { contactData } = req.body;

            if (!contactData) {
                sendErrorResponse(res, 400, 'BAD_REQUEST', 'Contact data required for mock contacts');
                return;
            }

            // Create the contact in the database
            const newContact = await prisma.professionalContact.create({
                data: {
                    userId,
                    firstName: contactData.firstName || contactData.fullName?.split(' ')[0] || '',
                    lastName: contactData.lastName || contactData.fullName?.split(' ').slice(1).join(' ') || '',
                    fullName: contactData.fullName,
                    email: contactData.email,
                    company: contactData.company,
                    jobTitle: contactData.jobTitle,
                    industry: contactData.industry,
                    linkedinUrl: contactData.linkedinUrl,
                    relationshipType: 'networking',
                    relationshipStrength: 30,
                    category: 'discovered',
                    source: 'ai_discovery',
                    lastContactDate: new Date(),
                },
            });

            // Create interaction record
            await prisma.contactInteraction.create({
                data: {
                    contactId: newContact.id,
                    interactionType: outreachType || 'initial_outreach',
                    interactionDate: new Date(),
                    notes: message,
                    outcome: 'sent',
                },
            });

            res.status(201).json({
                success: true,
                data: {
                    contact: newContact,
                    message: 'Contact added and outreach initiated',
                },
            });
            return;
        }

        // Handle existing contacts
        const contact = await prisma.professionalContact.findUnique({
            where: { id: contactId },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        if (contact.userId !== userId) {
            const newContact = await prisma.professionalContact.create({
                data: {
                    userId,
                    firstName: contact.firstName,
                    lastName: contact.lastName,
                    fullName: contact.fullName,
                    email: contact.email,
                    phone: contact.phone,
                    linkedinUrl: contact.linkedinUrl,
                    websiteUrl: contact.websiteUrl,
                    profilePhotoUrl: contact.profilePhotoUrl,
                    company: contact.company,
                    jobTitle: contact.jobTitle,
                    industry: contact.industry,
                    locationCity: contact.locationCity,
                    locationState: contact.locationState,
                    locationCountry: contact.locationCountry,
                    relationshipType: 'networking',
                    relationshipStrength: 30,
                    category: 'discovered',
                    source: 'contact_discovery',
                    lastContactDate: new Date(),
                },
            });

            await prisma.contactInteraction.create({
                data: {
                    contactId: newContact.id,
                    interactionType: outreachType || 'initial_outreach',
                    interactionDate: new Date(),
                    notes: message,
                    outcome: 'sent',
                },
            });

            res.status(201).json({
                success: true,
                data: {
                    contact: newContact,
                    message: 'Outreach initiated and contact added to your network',
                },
            });
        } else {
            const interaction = await prisma.contactInteraction.create({
                data: {
                    contactId,
                    interactionType: outreachType || 'follow_up',
                    interactionDate: new Date(),
                    notes: message,
                    outcome: 'sent',
                },
            });

            res.status(201).json({
                success: true,
                data: {
                    interaction,
                    message: 'Outreach recorded',
                },
            });
        }
    } catch (error: any) {
        console.error('Error initiating outreach:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to initiate outreach');
    }
};

export const trackDiscoverySuccess = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactId, outcome, notes } = req.body;

        const contact = await prisma.professionalContact.findFirst({
            where: {
                id: contactId,
                userId,
            },
        });

        if (!contact) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'Contact not found');
            return;
        }

        const interaction = await prisma.contactInteraction.create({
            data: {
                contactId,
                interactionType: 'discovery_outcome',
                interactionDate: new Date(),
                notes: notes || '',
                outcome,
                relationshipChange: outcome === 'connected' ? 10 : outcome === 'meeting_scheduled' ? 15 : 0,
            },
        });

        if (outcome === 'connected' || outcome === 'meeting_scheduled') {
            const newStrength = Math.min(100, (contact.relationshipStrength || 30) + interaction.relationshipChange!);
            await prisma.professionalContact.update({
                where: { id: contactId },
                data: {
                    relationshipStrength: newStrength,
                    lastContactDate: new Date(),
                },
            });
        }

        res.status(200).json({
            success: true,
            data: {
                interaction,
                message: 'Discovery success tracked',
            },
        });
    } catch (error: any) {
        console.error('Error tracking discovery success:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to track discovery success');
    }
};

export const generateOutreachMessage = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.userId!;
        const { contactName, contactCompany, contactJobTitle, contactIndustry, connectionPaths } = req.body;

        // Get user profile for context
        const userProfile = await prisma.userProfile.findUnique({
            where: { userId },
            select: {
                firstName: true,
                lastName: true,
                headline: true,
                industry: true,
            },
        });

        if (!userProfile) {
            sendErrorResponse(res, 404, 'NOT_FOUND', 'User profile not found');
            return;
        }

        // Generate AI message
        const result = await aiService.generateOutreachMessage({
            contactName,
            contactCompany,
            contactJobTitle,
            contactIndustry,
            connectionPaths,
            userContext: {
                name: `${userProfile.firstName} ${userProfile.lastName}`,
                headline: userProfile.headline || undefined,
                industry: userProfile.industry || undefined,
            },
        });

        res.status(200).json({
            success: true,
            data: {
                message: result.message,
            },
        });
    } catch (error: any) {
        console.error('Error generating outreach message:', error);
        sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Failed to generate outreach message');
    }
};
