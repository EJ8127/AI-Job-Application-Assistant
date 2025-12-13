'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { careerPathApi } from '@/lib/careerPath.api';
import { CareerPathSimulationInput, CareerPathSimulationResult } from '@/types/careerPath.types';
import { AlertCircle, TrendingUp, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface SimulationFormProps {
  jobId?: string;
  initialData?: Partial<CareerPathSimulationInput>;
  onSimulationGenerated: (result: CareerPathSimulationResult, fromCache?: boolean) => void;
  setLoading: (loading: boolean) => void;
  existingSimulation?: CareerPathSimulationResult | null;
}

export default function SimulationForm({
  jobId,
  initialData,
  onSimulationGenerated,
  setLoading,
  existingSimulation
}: SimulationFormProps) {
  const [formData, setFormData] = useState<CareerPathSimulationInput>({
    currentRole: initialData?.currentRole || '',
    targetRole: initialData?.targetRole || '',
    currentSalary: initialData?.currentSalary || 0,
    yearsOfExperience: initialData?.yearsOfExperience || 0,
    industry: initialData?.industry || '',
    location: initialData?.location || '',
    companySize: initialData?.companySize,
    companyGrowthStage: initialData?.companyGrowthStage,
    successCriteria: {
      workLifeBalance: 5,
      learningOpportunities: 5,
      impact: 5,
      salaryGrowth: 5,
      titleProgression: 5,
      ...initialData?.successCriteria
    },
    jobId
  });

  const [error, setError] = useState('');
  const [forceRefresh, setForceRefresh] = useState(false);

  // Fetch job data and pre-fill form when jobId is provided
  useEffect(() => {
    const fetchJobData = async () => {
      if (!jobId) return;

      try {
        const job = await apiClient.fetch<any>(
          `/job-opportunities/${jobId}`
        );

        if (job) {
          console.log('Fetched job data:', job);

          // Pre-fill form with job data as the TARGET role
          // User still needs to fill in their CURRENT role and salary
          setFormData(prev => ({
            ...prev,
            targetRole: job.title || prev.targetRole,
            industry: job.industry || prev.industry,
            location: job.location || prev.location,
            jobId
          }));

          console.log('Pre-filled target role and location from job:', {
            targetRole: job.title,
            industry: job.industry,
            location: job.location
          });
        }
      } catch (err) {
        console.error('Failed to fetch job data:', err);
        // Don't show error to user, just continue with empty form
      }
    };

    fetchJobData();
  }, [jobId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.currentRole || !formData.currentSalary ||
        formData.yearsOfExperience === undefined || formData.yearsOfExperience === null ||
        !formData.industry || !formData.location) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const result = await careerPathApi.generateSimulation(formData, forceRefresh);
      onSimulationGenerated(result, !forceRefresh);
      setForceRefresh(false);
    } catch (err: any) {
      setError(err.message || 'Failed to generate simulation');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateClick = () => {
    setForceRefresh(true);
  };

  const updateField = (field: keyof CareerPathSimulationInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateCriteria = (field: keyof CareerPathSimulationInput['successCriteria'], value: number) => {
    setFormData(prev => ({
      ...prev,
      successCriteria: {
        ...prev.successCriteria,
        [field]: value
      }
    }));
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Current Situation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="currentRole">Current Role *</Label>
              <Input
                id="currentRole"
                value={formData.currentRole}
                onChange={(e) => updateField('currentRole', e.target.value)}
                placeholder="e.g., Senior Software Engineer"
                required
              />
            </div>

            <div>
              <Label htmlFor="currentSalary">Current Salary ($) *</Label>
              <Input
                id="currentSalary"
                type="number"
                min="0"
                value={formData.currentSalary === 0 ? 0 : (formData.currentSalary || '')}
                onChange={(e) => updateField('currentSalary', parseFloat(e.target.value) || 0)}
                placeholder="e.g., 120000 (enter 0 for students/unpaid)"
                required
              />
            </div>

            <div>
              <Label htmlFor="yearsOfExperience">Years of Experience *</Label>
              <Input
                id="yearsOfExperience"
                type="number"
                step="0.1"
                min="0"
                value={formData.yearsOfExperience === 0 ? 0 : (formData.yearsOfExperience || '')}
                onChange={(e) => updateField('yearsOfExperience', parseFloat(e.target.value) || 0)}
                placeholder="e.g., 5 (enter 0 for internships)"
                required
              />
            </div>

            <div>
              <Label htmlFor="industry">Industry *</Label>
              <Input
                id="industry"
                value={formData.industry}
                onChange={(e) => updateField('industry', e.target.value)}
                placeholder="e.g., Technology"
                required
              />
            </div>

            <div>
              <Label htmlFor="location">Location *</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="e.g., San Francisco, CA"
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Target & Company Info */}
        <Card>
          <CardHeader>
            <CardTitle>Target & Company Context</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="targetRole">Target Role (Optional)</Label>
              <Input
                id="targetRole"
                value={formData.targetRole}
                onChange={(e) => updateField('targetRole', e.target.value)}
                placeholder="e.g., Engineering Manager"
              />
            </div>

            <div>
              <Label htmlFor="companySize">Company Size</Label>
              <Select
                value={formData.companySize}
                onValueChange={(value) => updateField('companySize', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select company size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="startup">Startup (1-50)</SelectItem>
                  <SelectItem value="small">Small (51-200)</SelectItem>
                  <SelectItem value="medium">Medium (201-1000)</SelectItem>
                  <SelectItem value="large">Large (1001-10000)</SelectItem>
                  <SelectItem value="enterprise">Enterprise (10000+)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="companyGrowthStage">Company Growth Stage</Label>
              <Select
                value={formData.companyGrowthStage}
                onValueChange={(value) => updateField('companyGrowthStage', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select growth stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="early">Early Stage (Seed/Series A)</SelectItem>
                  <SelectItem value="growth">Growth (Series B-D)</SelectItem>
                  <SelectItem value="mature">Mature (Late Stage)</SelectItem>
                  <SelectItem value="public">Public Company</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Success Criteria */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Success Criteria</CardTitle>
          <p className="text-sm text-gray-600">
            Rate the importance of each factor (1-10). This will influence path recommendations.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label>Work-Life Balance: {formData.successCriteria.workLifeBalance}</Label>
            <Slider
              value={[formData.successCriteria.workLifeBalance]}
              onValueChange={([value]) => updateCriteria('workLifeBalance', value)}
              min={1}
              max={10}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Learning Opportunities: {formData.successCriteria.learningOpportunities}</Label>
            <Slider
              value={[formData.successCriteria.learningOpportunities]}
              onValueChange={([value]) => updateCriteria('learningOpportunities', value)}
              min={1}
              max={10}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Impact: {formData.successCriteria.impact}</Label>
            <Slider
              value={[formData.successCriteria.impact]}
              onValueChange={([value]) => updateCriteria('impact', value)}
              min={1}
              max={10}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Salary Growth: {formData.successCriteria.salaryGrowth}</Label>
            <Slider
              value={[formData.successCriteria.salaryGrowth]}
              onValueChange={([value]) => updateCriteria('salaryGrowth', value)}
              min={1}
              max={10}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Title Progression: {formData.successCriteria.titleProgression}</Label>
            <Slider
              value={[formData.successCriteria.titleProgression]}
              onValueChange={([value]) => updateCriteria('titleProgression', value)}
              min={1}
              max={10}
              step={1}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
          <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      <div className="mt-6 flex justify-between items-center">
        {existingSimulation && (
          <div className="flex items-center space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleRegenerateClick}
              size="lg"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Force Regenerate (Bypass Cache)
            </Button>
            <span className="text-sm text-gray-500">
              Cached simulation is less than 1 week old
            </span>
          </div>
        )}
        <Button type="submit" size="lg" className="ml-auto">
          <TrendingUp className="mr-2 h-5 w-5" />
          {forceRefresh ? 'Regenerate Simulation' : 'Generate Career Path Simulation'}
        </Button>
      </div>
    </form>
  );
}
