import { Request, Response } from 'express';
import { prisma } from '../db';

function extractUserId(req: Request): string | null {
    const anyReq = req as any;
    return anyReq.userId || anyReq.user?.id || anyReq.user?.userId || null;
}

// Get all A/B tests for a user
export async function getABTests(req: Request, res: Response) {
    try {
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const tests = await prisma.aBTest.findMany({
            where: { userId },
            include: {
                variants: {
                    include: {
                        results: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Calculate stats for each test
        const testsWithStats = tests.map(test => {
            const stats = calculateTestStats(test.variants);
            return {
                ...test,
                stats,
            };
        });

        return res.status(200).json(testsWithStats);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to fetch A/B tests',
            details: err?.message,
        });
    }
}

// Get a single A/B test with details
export async function getABTest(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const test = await prisma.aBTest.findUnique({
            where: { id },
            include: {
                variants: {
                    include: {
                        results: true,
                    },
                },
            },
        });

        if (!test) {
            return res.status(404).json({ error: 'A/B test not found' });
        }

        if (test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to view this test' });
        }

        const stats = calculateTestStats(test.variants);
        const statisticalSignificance = calculateStatisticalSignificance(test.variants);

        return res.status(200).json({
            ...test,
            stats,
            statisticalSignificance,
        });
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to fetch A/B test',
            details: err?.message,
        });
    }
}

// Create a new A/B test
export async function createABTest(req: Request, res: Response) {
    try {
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { name, description, testType, minSampleSize, variants } = req.body;

        if (!name || !testType) {
            return res.status(400).json({ error: 'Name and testType are required' });
        }

        if (!variants || variants.length < 2) {
            return res.status(400).json({ error: 'At least 2 variants are required' });
        }

        const test = await prisma.aBTest.create({
            data: {
                userId,
                name,
                description: description || null,
                testType,
                minSampleSize: minSampleSize || 10,
                variants: {
                    create: variants.map((v: any, index: number) => ({
                        name: v.name,
                        description: v.description || null,
                        resumeId: v.resumeId || null,
                        coverLetterId: v.coverLetterId || null,
                        isControl: index === 0,
                        weight: v.weight || 50,
                    })),
                },
            },
            include: {
                variants: true,
            },
        });

        return res.status(201).json(test);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to create A/B test',
            details: err?.message,
        });
    }
}

// Update an A/B test
export async function updateABTest(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const test = await prisma.aBTest.findUnique({
            where: { id },
        });

        if (!test) {
            return res.status(404).json({ error: 'A/B test not found' });
        }

        if (test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this test' });
        }

        const { name, description, status, minSampleSize } = req.body;

        const updated = await prisma.aBTest.update({
            where: { id },
            data: {
                name: name !== undefined ? name : test.name,
                description: description !== undefined ? description : test.description,
                status: status !== undefined ? status : test.status,
                minSampleSize: minSampleSize !== undefined ? minSampleSize : test.minSampleSize,
                startDate: status === 'active' && !test.startDate ? new Date() : test.startDate,
                endDate: status === 'completed' && !test.endDate ? new Date() : test.endDate,
            },
            include: {
                variants: true,
            },
        });

        return res.status(200).json(updated);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to update A/B test',
            details: err?.message,
        });
    }
}

// Delete an A/B test
export async function deleteABTest(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const test = await prisma.aBTest.findUnique({
            where: { id },
        });

        if (!test) {
            return res.status(404).json({ error: 'A/B test not found' });
        }

        if (test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to delete this test' });
        }

        await prisma.aBTest.delete({
            where: { id },
        });

        return res.status(204).send();
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to delete A/B test',
            details: err?.message,
        });
    }
}

// Record a result for a variant
export async function recordResult(req: Request, res: Response) {
    try {
        const { variantId } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { jobId, responseReceived, responseDate, responseType, interviewInvite, offerReceived, notes } = req.body;

        if (!jobId) {
            return res.status(400).json({ error: 'jobId is required' });
        }

        const variant = await prisma.aBTestVariant.findUnique({
            where: { id: variantId },
            include: {
                test: true,
            },
        });

        if (!variant) {
            return res.status(404).json({ error: 'Variant not found' });
        }

        if (variant.test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this test' });
        }

        // Calculate days to response if applicable
        let daysToResponse = null;
        if (responseReceived && responseDate) {
            const applicationDate = new Date();
            const response = new Date(responseDate);
            daysToResponse = Math.floor((response.getTime() - applicationDate.getTime()) / (1000 * 60 * 60 * 24));
        }

        const result = await prisma.aBTestResult.create({
            data: {
                variantId,
                jobId,
                applicationDate: new Date(),
                responseReceived: responseReceived || false,
                responseDate: responseDate ? new Date(responseDate) : null,
                responseType: responseType || null,
                daysToResponse,
                interviewInvite: interviewInvite || false,
                offerReceived: offerReceived || false,
                notes: notes || null,
            },
        });

        return res.status(201).json(result);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to record result',
            details: err?.message,
        });
    }
}

// Update a result
export async function updateResult(req: Request, res: Response) {
    try {
        const { resultId } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const result = await prisma.aBTestResult.findUnique({
            where: { id: resultId },
            include: {
                variant: {
                    include: {
                        test: true,
                    },
                },
            },
        });

        if (!result) {
            return res.status(404).json({ error: 'Result not found' });
        }

        if (result.variant.test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this result' });
        }

        const { responseReceived, responseDate, responseType, interviewInvite, offerReceived, notes } = req.body;

        // Calculate days to response if applicable
        let daysToResponse = result.daysToResponse;
        if (responseReceived && responseDate) {
            const response = new Date(responseDate);
            daysToResponse = Math.floor((response.getTime() - result.applicationDate.getTime()) / (1000 * 60 * 60 * 24));
        }

        const updated = await prisma.aBTestResult.update({
            where: { id: resultId },
            data: {
                responseReceived: responseReceived !== undefined ? responseReceived : result.responseReceived,
                responseDate: responseDate ? new Date(responseDate) : result.responseDate,
                responseType: responseType !== undefined ? responseType : result.responseType,
                daysToResponse,
                interviewInvite: interviewInvite !== undefined ? interviewInvite : result.interviewInvite,
                offerReceived: offerReceived !== undefined ? offerReceived : result.offerReceived,
                notes: notes !== undefined ? notes : result.notes,
            },
        });

        return res.status(200).json(updated);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to update result',
            details: err?.message,
        });
    }
}

// Get next variant to use (weighted random selection)
export async function getNextVariant(req: Request, res: Response) {
    try {
        const { testId } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const test = await prisma.aBTest.findUnique({
            where: { id: testId },
            include: {
                variants: true,
            },
        });

        if (!test) {
            return res.status(404).json({ error: 'A/B test not found' });
        }

        if (test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to access this test' });
        }

        if (test.status !== 'active') {
            return res.status(400).json({ error: 'Test is not active' });
        }

        // Weighted random selection
        const totalWeight = test.variants.reduce((sum, v) => sum + v.weight, 0);
        let random = Math.random() * totalWeight;

        for (const variant of test.variants) {
            random -= variant.weight;
            if (random <= 0) {
                return res.status(200).json(variant);
            }
        }

        // Fallback to first variant
        return res.status(200).json(test.variants[0]);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to get next variant',
            details: err?.message,
        });
    }
}

// Declare a winner
export async function declareWinner(req: Request, res: Response) {
    try {
        const { testId, variantId } = req.params;
        const userId = extractUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const test = await prisma.aBTest.findUnique({
            where: { id: testId },
            include: {
                variants: true,
            },
        });

        if (!test) {
            return res.status(404).json({ error: 'A/B test not found' });
        }

        if (test.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to modify this test' });
        }

        const variant = test.variants.find(v => v.id === variantId);
        if (!variant) {
            return res.status(404).json({ error: 'Variant not found in this test' });
        }

        const updated = await prisma.aBTest.update({
            where: { id: testId },
            data: {
                status: 'completed',
                winningVariantId: variantId,
                endDate: new Date(),
            },
            include: {
                variants: true,
            },
        });

        return res.status(200).json(updated);
    } catch (err: any) {
        return res.status(500).json({
            error: 'Failed to declare winner',
            details: err?.message,
        });
    }
}

// Helper function to calculate test statistics
function calculateTestStats(variants: any[]) {
    return variants.map(variant => {
        const results = variant.results || [];
        const totalApplications = results.length;
        const responsesReceived = results.filter((r: any) => r.responseReceived).length;
        const interviewInvites = results.filter((r: any) => r.interviewInvite).length;
        const offersReceived = results.filter((r: any) => r.offerReceived).length;

        const responseRate = totalApplications > 0 ? (responsesReceived / totalApplications) * 100 : 0;
        const interviewRate = totalApplications > 0 ? (interviewInvites / totalApplications) * 100 : 0;
        const offerRate = totalApplications > 0 ? (offersReceived / totalApplications) * 100 : 0;

        const avgDaysToResponse = results
            .filter((r: any) => r.daysToResponse !== null)
            .reduce((sum: number, r: any, _: number, arr: any[]) => sum + r.daysToResponse / arr.length, 0);

        return {
            variantId: variant.id,
            variantName: variant.name,
            isControl: variant.isControl,
            totalApplications,
            responsesReceived,
            interviewInvites,
            offersReceived,
            responseRate: Math.round(responseRate * 100) / 100,
            interviewRate: Math.round(interviewRate * 100) / 100,
            offerRate: Math.round(offerRate * 100) / 100,
            avgDaysToResponse: Math.round(avgDaysToResponse * 10) / 10,
        };
    });
}

// Helper function to calculate statistical significance (simplified z-test)
function calculateStatisticalSignificance(variants: any[]) {
    if (variants.length < 2) return null;

    const control = variants.find(v => v.isControl);
    const treatment = variants.find(v => !v.isControl);

    if (!control || !treatment) return null;

    const controlResults = control.results || [];
    const treatmentResults = treatment.results || [];

    const n1 = controlResults.length;
    const n2 = treatmentResults.length;

    if (n1 < 5 || n2 < 5) {
        return {
            isSignificant: false,
            confidenceLevel: 0,
            message: 'Need at least 5 samples per variant to calculate significance',
            sampleSizeReached: false,
        };
    }

    // Response rate comparison
    const p1 = controlResults.filter((r: any) => r.responseReceived).length / n1;
    const p2 = treatmentResults.filter((r: any) => r.responseReceived).length / n2;

    const pooledP = (p1 * n1 + p2 * n2) / (n1 + n2);
    const se = Math.sqrt(pooledP * (1 - pooledP) * (1/n1 + 1/n2));

    if (se === 0) {
        return {
            isSignificant: false,
            confidenceLevel: 0,
            message: 'Insufficient variance in data',
            sampleSizeReached: true,
        };
    }

    const zScore = (p2 - p1) / se;
    const pValue = 2 * (1 - normalCDF(Math.abs(zScore)));

    const isSignificant = pValue < 0.05;
    const confidenceLevel = (1 - pValue) * 100;

    return {
        isSignificant,
        confidenceLevel: Math.round(confidenceLevel * 100) / 100,
        zScore: Math.round(zScore * 1000) / 1000,
        pValue: Math.round(pValue * 10000) / 10000,
        controlResponseRate: Math.round(p1 * 10000) / 100,
        treatmentResponseRate: Math.round(p2 * 10000) / 100,
        improvement: Math.round(((p2 - p1) / (p1 || 1)) * 10000) / 100,
        sampleSizeReached: true,
        message: isSignificant
            ? `Results are statistically significant at ${Math.round(confidenceLevel)}% confidence`
            : 'Results are not yet statistically significant',
    };
}

// Standard normal cumulative distribution function
function normalCDF(x: number): number {
    const a1 =  0.254829592;
    const a2 = -0.284496736;
    const a3 =  1.421413741;
    const a4 = -1.453152027;
    const a5 =  1.061405429;
    const p  =  0.3275911;

    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x) / Math.sqrt(2);

    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return 0.5 * (1.0 + sign * y);
}
