'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/components/ui/sidebar';
import { SideBar } from '@/components/app-sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import SimulationForm from '@/components/careerPath/SimulationForm';
import TrajectoryView from '@/components/careerPath/TrajectoryView';
import { CareerPathSimulationResult, CareerPathSimulationInput } from '@/types/careerPath.types';
import { careerPathApi } from '@/lib/careerPath.api';
import { apiClient } from '@/lib/api';

export default function CareerPathSimulationPage() {
  const { user } = useAuth();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const jobId = searchParams.get('jobId');
  const [loading, setLoading] = useState(false);
  const [simulation, setSimulation] = useState<CareerPathSimulationResult | null>(null);
  const [activeTab, setActiveTab] = useState(jobId ? 'trajectories' : 'form');
  const [cacheInfo, setCacheInfo] = useState<{ generatedAt: string; isFromCache: boolean } | null>(null);
  const [jobData, setJobData] = useState<any>(null);

  // Auto-generate simulation when coming from a job
  useEffect(() => {
    const autoGenerateSimulation = async () => {
      if (!jobId) return;

      try {
        setLoading(true);

        // Fetch job data
        const job = await apiClient.fetch<any>(`/job-opportunities/${jobId}`);
        setJobData(job);

        console.log('Fetched job for auto-simulation:', job);

        // Calculate average salary from job
        let avgSalary = 0;
        if (job.salaryMin && job.salaryMax) {
          avgSalary = (parseFloat(job.salaryMin) + parseFloat(job.salaryMax)) / 2;
        } else if (job.salaryMin) {
          avgSalary = parseFloat(job.salaryMin);
        } else if (job.salaryMax) {
          avgSalary = parseFloat(job.salaryMax);
        } else {
          avgSalary = 75000; // Default if no salary info
        }

        // Create simulation input based entirely on the job
        const simulationInput: CareerPathSimulationInput = {
          currentRole: job.title,
          targetRole: job.title, // Same role, we're simulating career growth from this position
          currentSalary: avgSalary,
          yearsOfExperience: 0, // Starting fresh in this role
          industry: job.industry,
          location: job.location,
          successCriteria: {
            workLifeBalance: 5,
            learningOpportunities: 5,
            impact: 5,
            salaryGrowth: 5,
            titleProgression: 5,
          },
          jobId
        };

        console.log('Generating simulation with input:', simulationInput);

        // Generate simulation
        const result = await careerPathApi.generateSimulation(simulationInput, false);

        setSimulation(result);
        setCacheInfo({
          generatedAt: result.metadata.generatedAt,
          isFromCache: true
        });
        setActiveTab('trajectories');
      } catch (err) {
        console.error('Failed to auto-generate simulation:', err);
      } finally {
        setLoading(false);
      }
    };

    autoGenerateSimulation();
  }, [jobId]);

  const handleSimulationGenerated = (result: CareerPathSimulationResult, fromCache: boolean = false) => {
    setSimulation(result);
    setCacheInfo({
      generatedAt: result.metadata.generatedAt,
      isFromCache: fromCache
    });
    setActiveTab('trajectories');
  };

  const handleRegenerate = async () => {
    if (!jobId || !jobData) return;

    try {
      setLoading(true);

      // Calculate average salary from job
      let avgSalary = 0;
      if (jobData.salaryMin && jobData.salaryMax) {
        avgSalary = (parseFloat(jobData.salaryMin) + parseFloat(jobData.salaryMax)) / 2;
      } else if (jobData.salaryMin) {
        avgSalary = parseFloat(jobData.salaryMin);
      } else if (jobData.salaryMax) {
        avgSalary = parseFloat(jobData.salaryMax);
      } else {
        avgSalary = 75000;
      }

      const simulationInput: CareerPathSimulationInput = {
        currentRole: jobData.title,
        targetRole: jobData.title,
        currentSalary: avgSalary,
        yearsOfExperience: 0,
        industry: jobData.industry,
        location: jobData.location,
        successCriteria: {
          workLifeBalance: 5,
          learningOpportunities: 5,
          impact: 5,
          salaryGrowth: 5,
          titleProgression: 5,
        },
        jobId
      };

      const result = await careerPathApi.generateSimulation(simulationInput, true); // Force refresh

      setSimulation(result);
      setCacheInfo({
        generatedAt: result.metadata.generatedAt,
        isFromCache: false
      });
    } catch (err) {
      console.error('Failed to regenerate simulation:', err);
    } finally {
      setLoading(false);
    }
  };

  // If coming from a job, show simplified view without tabs
  if (jobId) {
    return (
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <SideBar />
          <div className="flex-1 overflow-auto">
            <div className="container mx-auto p-6 max-w-7xl">
              <div className="mb-6">
                <div className="flex items-center gap-4 mb-4">
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/jobs/${user?.uid}?jobId=${jobId}`)}
                    className="shrink-0"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Job
                  </Button>
                </div>
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-3xl font-bold">Career Path Simulation</h1>
                    {jobData && (
                      <p className="text-gray-600 mt-2">
                        Career trajectory for: <span className="font-semibold">{jobData.title}</span> at <span className="font-semibold">{jobData.company}</span>
                      </p>
                    )}
                    {cacheInfo && (
                      <p className="text-sm text-gray-500 mt-1">
                        {cacheInfo.isFromCache ? (
                          <>Last generated: {new Date(cacheInfo.generatedAt).toLocaleDateString()}</>
                        ) : (
                          <>Generated just now</>
                        )}
                      </p>
                    )}
                  </div>
                  {simulation && !loading && (
                    <Button
                      variant="outline"
                      onClick={handleRegenerate}
                      className="shrink-0"
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Regenerate Simulation
                    </Button>
                  )}
                </div>
              </div>

              {simulation && <TrajectoryView simulation={simulation} />}

              {loading && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                  <div className="bg-white p-6 rounded-lg flex items-center space-x-3">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span>Generating career path simulation...</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  // If no job ID, show form-based view for manual simulation
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <SideBar />
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto p-6 max-w-7xl">
            <div className="mb-6">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-bold">Career Path Simulation</h1>
                  <p className="text-gray-600 mt-2">
                    Model different career trajectories and make strategic decisions aligned with your long-term goals
                  </p>
                  {cacheInfo && (
                    <p className="text-sm text-gray-500 mt-1">
                      {cacheInfo.isFromCache ? (
                        <>Last generated: {new Date(cacheInfo.generatedAt).toLocaleDateString()}</>
                      ) : (
                        <>Generated just now</>
                      )}
                    </p>
                  )}
                </div>
                {simulation && (
                  <Button
                    variant="outline"
                    onClick={() => setActiveTab('form')}
                    className="shrink-0"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    New Simulation
                  </Button>
                )}
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="form">Configure</TabsTrigger>
                <TabsTrigger value="trajectories" disabled={!simulation}>Results</TabsTrigger>
              </TabsList>

              <TabsContent value="form" className="mt-6">
                <SimulationForm
                  onSimulationGenerated={handleSimulationGenerated}
                  setLoading={setLoading}
                  existingSimulation={simulation}
                />
              </TabsContent>

              <TabsContent value="trajectories" className="mt-6">
                {simulation && <TrajectoryView simulation={simulation} />}
              </TabsContent>
            </Tabs>

            {loading && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg flex items-center space-x-3">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span>Generating career path simulation...</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}
