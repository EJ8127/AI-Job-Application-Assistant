"use client";

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, 
  MessageSquare,
  Lightbulb,
  Target
} from 'lucide-react';
import InterviewAnalyticsDashboard from './interviewAnalytics';
import InterviewResponsePractice from './InterviewResponsePractice';

/**
 * Interview Preparation Dashboard
 * 
 * This component organizes all Act 1 Interview Preparation features into a tabbed interface:
 * - Analytics: Interview performance analytics and insights
 * - Practice: Interview response writing practice (UC-084)
 * 
 * According to sprint3req.txt:
 * - Act 1.2: Role-Specific Question Banks and Response Coaching
 * - UC-084: Interview Response Writing Practice
 */
export default function InterviewPreparationDashboard() {
  const [activeTab, setActiveTab] = useState("analytics");

  return (
    <div className="w-full space-y-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Interview Preparation Suite
        </h1>
        <p className="text-gray-600">
          Comprehensive tools to prepare for and excel in your interviews
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span>Interview Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="practice" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            <span>Response Practice</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analytics" className="space-y-6 mt-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Interview Performance Analytics
            </h2>
            <p className="text-gray-600 mb-4">
              Track your interview performance, identify strengths and weaknesses, and improve your success rate
            </p>
            <InterviewAnalyticsDashboard />
          </div>
        </TabsContent>

        <TabsContent value="practice" className="space-y-6 mt-0">
          <InterviewResponsePractice />
        </TabsContent>
      </Tabs>
    </div>
  );
}

