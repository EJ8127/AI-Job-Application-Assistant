"use client";

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, 
  Users, 
  TrendingUp, 
  DollarSign,
  Briefcase,
  Target,
  Clock,
  Network
} from 'lucide-react';
import JobStatisticsDashboard from "./JobsAnalytics";
import ApplicationSuccessRateAnalysis from "./ApplicationSuccessRate";
import InterviewAnalytics from "./interviewAnalytics";
import NetworkingROI from "./NetworkingROI";
import SalaryProgression from "./SalaryProgression";
import JobSearchGoals from "./JobSearchGoals";
import InterviewConfidenceTracking from "./InterviewConfidenceTracking";
import SkillsDemandAnalysis from "./SkillsDemandAnalysis";
import TimeManagementAnalytics from "./TimeManagementAnalytics";
import SuccessOptimizationDashboard from "./SuccessOptimizationDashboard";
import ResponseTimeTracking from "./ResponseTimeTracking";

/**
 * Act 3: Analytics Dashboard and Performance Insights
 * 
 * This component organizes all Act 3 analytics into a tabbed interface:
 * - 3.1: Job Search Performance Dashboard
 * - 3.2: Interview Performance and Skills Analytics
 * - 3.3: Network and Time Management Analytics
 * - 3.4: Salary Progression and Goal Tracking
 */
export default function Act3AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState("job-search");

  return (
    <div className="w-full">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="job-search" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Job Search</span>
            <span className="sm:hidden">Search</span>
          </TabsTrigger>
          <TabsTrigger value="application-success" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            <span className="hidden sm:inline">Application Success</span>
            <span className="sm:hidden">Success</span>
          </TabsTrigger>
          <TabsTrigger value="interview" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Interview</span>
            <span className="sm:hidden">Interview</span>
          </TabsTrigger>
          <TabsTrigger value="network" className="flex items-center gap-2">
            <Network className="h-4 w-4" />
            <span className="hidden sm:inline">Network</span>
            <span className="sm:hidden">Network</span>
          </TabsTrigger>
          <TabsTrigger value="salary-goals" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Salary & Goals</span>
            <span className="sm:hidden">Goals</span>
          </TabsTrigger>
        </TabsList>

        {/* Act 3.1: Job Search Performance Dashboard */}
        <TabsContent value="job-search" className="space-y-6 mt-0">
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Job Search Performance Dashboard
              </h2>
              <p className="text-gray-600">
                Comprehensive analytics transform job search into data-driven strategy
              </p>
            </div>
            <JobStatisticsDashboard />
            <ApplicationSuccessRateAnalysis />
          </div>
        </TabsContent>

        {/* Application Success Optimization */}
        <TabsContent value="application-success" className="space-y-6 mt-0">
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Application Success Optimization
              </h2>
              <p className="text-gray-600">
                Optimize your application strategy with data-driven insights
              </p>
            </div>
            <SuccessOptimizationDashboard />
            <ResponseTimeTracking />
          </div>
        </TabsContent>

        {/* Act 3.2: Interview Performance and Skills Analytics */}
        <TabsContent value="interview" className="space-y-6 mt-0">
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Interview Performance and Skills Analytics
              </h2>
              <p className="text-gray-600">
                Deep insights into interview performance and market demands
              </p>
            </div>
            <Tabs defaultValue="performance" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="performance">Interview Performance</TabsTrigger>
                <TabsTrigger value="skills-demand">Skills Demand Analysis</TabsTrigger>
              </TabsList>
              
              <TabsContent value="performance" className="space-y-6 mt-6">
                <InterviewAnalytics />
                <InterviewConfidenceTracking />
              </TabsContent>
              
              <TabsContent value="skills-demand" className="space-y-6 mt-6">
                <SkillsDemandAnalysis />
              </TabsContent>
            </Tabs>
          </div>
        </TabsContent>

        {/* Act 3.3: Network and Time Management Analytics */}
        <TabsContent value="network" className="space-y-6 mt-0">
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Network and Time Management Analytics
              </h2>
              <p className="text-gray-600">
                Optimize networking effectiveness and time investment
              </p>
            </div>
            <Tabs defaultValue="network" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="network">Network ROI</TabsTrigger>
                <TabsTrigger value="time-management">Time Management</TabsTrigger>
              </TabsList>
              
              <TabsContent value="network" className="space-y-6 mt-6">
                <NetworkingROI />
              </TabsContent>
              
              <TabsContent value="time-management" className="space-y-6 mt-6">
                <TimeManagementAnalytics />
              </TabsContent>
            </Tabs>
          </div>
        </TabsContent>

        {/* Act 3.4: Salary Progression and Goal Tracking */}
        <TabsContent value="salary-goals" className="space-y-6 mt-0">
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Salary Progression and Goal Tracking
              </h2>
              <p className="text-gray-600">
                Track career progression and celebrate achievements
              </p>
            </div>
            <SalaryProgression />
            <JobSearchGoals />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

