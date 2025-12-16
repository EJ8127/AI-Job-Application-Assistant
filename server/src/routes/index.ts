import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import userProfileRoutes from './userProfile.routes';
import workExperienceRoutes from './workExperience.routes';
import educationRoutes from './education.routes';
import skillRoutes from './skill.routes';
import certificationRoutes from './certification.routes';
import specialProjectRoutes from './specialProject.routes';
import resumeRoutes from './resume.routes';
import resumeTemplateRoutes from './resumeTemplate.route';

import jobOpportunityRoutes from "./jobOpportunity.routes";
import jobContactRoutes from "./jobContact.routes";
import applicationHistoryRoutes from "./applicationHistory.routes";
import aiRoutes from "./ai.routes";
import coverLetterRoutes from "./coverLetter.routes";
import companyRoutes from "./company.routes";
import interviewRoutes from "./interview.routes";
import professionalContactRoutes from "./professionalContact.routes";
import referralRequestRoutes from "./referralRequest.routes";
import networkingEventRoutes from "./networkingEvent.routes";
import informationalInterviewRoutes from "./informationalInterview.routes";
import relationshipMaintenanceRoutes from "./relationshipMaintenance.routes";
import contactDiscoveryRoutes from "./contactDiscovery.routes";
import teamRoutes from "./team.routes";
import teamInvitationRoutes from "./teamInvitation.routes";
import sharedJobRoutes from "./sharedJob.routes";
import teamTaskRoutes from "./teamTask.routes";
import teamFeedbackRoutes from "./teamFeedback.routes";
import teamActivityRoutes from "./teamActivity.routes";
import teamAnalyticsRoutes from "./teamAnalytics.routes";
import { authMiddleware } from "../middleware/auth.middleware";
import salaryNegotiationRoutes from './salaryNegotiation.routes';
import careerPathRoutes from './careerPath.routes';
import professionalReferenceRoutes from './professionalReference.routes';
import referenceRequestRoutes from './referenceRequest.routes';
import abTestRoutes from './abTest.routes';
import blsBenchmarksRoutes from './blsBenchmarks.routes';
import gmailRoutes from './gmail.routes';
import githubRoutes from './github.routes';
import repositoryRoutes from './repository.routes';
import scheduledApplicationRoutes from './scheduledApplication.routes';
import jobLocationRoutes from './jobLocation.routes';
import responseTimeRoutes from './responseTime.routes';
import successOptimizationRoutes from './successOptimization.routes';
import seedDataRoutes from './seedData.routes';
import platformApplicationsRoutes from './platformApplications.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/', githubRoutes);
router.use('/', repositoryRoutes);
router.use('/users', userRoutes);
router.use('/user-profiles', userProfileRoutes);
router.use('/work-experiences', workExperienceRoutes);
router.use('/educations', educationRoutes);
router.use('/skills', skillRoutes);
router.use('/certifications', certificationRoutes);
router.use('/special-projects', specialProjectRoutes);
router.use('/resumes', resumeRoutes);
router.use('/resume-templates', resumeTemplateRoutes);
router.use("/platform-applications", platformApplicationsRoutes);


router.use("/job-opportunities", jobOpportunityRoutes);
router.use("/job-contacts", jobContactRoutes);
router.use("/application-history", applicationHistoryRoutes);
router.use("/ai", aiRoutes);
router.use("/salary-negotiation", salaryNegotiationRoutes);
router.use("/career-path", careerPathRoutes);
router.use("/cover-letters", coverLetterRoutes);
router.use("/companies", companyRoutes);
router.use("/interviews", authMiddleware, interviewRoutes);
router.use("/professional-contacts", professionalContactRoutes);
router.use("/referral-requests", referralRequestRoutes);
router.use("/networking-events", networkingEventRoutes);
router.use("/informational-interviews", informationalInterviewRoutes);
router.use("/relationship-maintenance", relationshipMaintenanceRoutes);
router.use("/contact-discovery", contactDiscoveryRoutes);
router.use("/professional-references", professionalReferenceRoutes);
router.use("/reference-requests", referenceRequestRoutes);
router.use("/bls-benchmarks", blsBenchmarksRoutes);
router.use("/", gmailRoutes);

// Team collaboration routes
router.use("/teams", teamRoutes);
router.use("/teams", teamInvitationRoutes);
router.use("/teams", sharedJobRoutes);
router.use("/teams", teamTaskRoutes);
router.use("/teams", teamFeedbackRoutes);
router.use("/teams", teamActivityRoutes);
router.use("/teams", teamAnalyticsRoutes);
router.use("/team-invitations", teamInvitationRoutes);

// A/B Testing routes
router.use("/ab-tests", abTestRoutes);

// Scheduled Applications and Reminders
router.use("/", scheduledApplicationRoutes);

// Job Location and Geomapping routes
router.use("/locations", jobLocationRoutes);

// Response Time Tracking routes (UC-121)
router.use("/response-time", responseTimeRoutes);

// Success Optimization routes (UC-119)
router.use("/success-optimization", successOptimizationRoutes);

// Seed Data routes (UC-140) - Templates, guides, interview questions, legal docs
router.use("/seed-data", seedDataRoutes);

// Platform Applications routes (UC-125)
router.use("/platform-applications", platformApplicationsRoutes);

export default router;

