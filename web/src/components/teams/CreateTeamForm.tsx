'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Users, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { createTeam } from '@/lib/team.api'; // ✅ Use API client
import type { CreateTeamInput } from '@/lib/team.api';

export default function CreateTeamForm({ onSuccess }: { onSuccess?: (team: any) => void }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateTeamInput>({
    name: '',
    description: '',
    type: 'job_search_group',
    maxMembers: undefined,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.type) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      // ✅ Use the API client instead of fetch
      const response = await createTeam(formData);
      
      if (onSuccess) {
        onSuccess(response.data);
      }
    } catch (error: any) {
      console.error('Failed to create team:', error);
      alert(error.message || 'Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  const teamTypes = [
    {
      value: 'career_center',
      label: 'Career Center',
      description: 'Professional career services with counselors and coaches',
      features: ['Multiple coaches', 'Student management', 'Resource library', 'Progress tracking']
    },
    {
      value: 'mentorship_program',
      label: 'Mentorship Program',
      description: '1-on-1 or group mentorship relationships',
      features: ['Mentor matching', 'Goal setting', 'Regular check-ins', 'Feedback system']
    },
    {
      value: 'job_search_group',
      label: 'Job Search Group',
      description: 'Collaborative job search support group',
      features: ['Peer support', 'Job sharing', 'Accountability', 'Group resources']
    }
  ];

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Choose Team Type</h3>
        <div className="grid gap-4">
          {teamTypes.map((type) => (
            <div
              key={type.value}
              onClick={() => setFormData({ ...formData, type: type.value as any })}
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                formData.type === type.value
                  ? 'border-cyan-500 bg-cyan-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-lg">{type.label}</h4>
                  <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                </div>
                {formData.type === type.value && (
                  <div className="w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {type.features.map((feature, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    {feature}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          onClick={() => setStep(2)}
          disabled={!formData.type}
          className="bg-cyan-500 hover:bg-cyan-600"
        >
          Continue
        </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <Label htmlFor="name">Team Name *</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., CS Department Career Services"
          required
          className="mt-2"
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Describe the purpose and goals of this team..."
          rows={4}
          className="mt-2"
        />
      </div>

      <div>
        <Label htmlFor="maxMembers">Maximum Members (Optional)</Label>
        <Input
          id="maxMembers"
          type="number"
          min="2"
          value={formData.maxMembers || ''}
          onChange={(e) => setFormData({ 
            ...formData, 
            maxMembers: e.target.value ? parseInt(e.target.value) : undefined 
          })}
          placeholder="Leave empty for unlimited"
          className="mt-2"
        />
        <p className="text-sm text-gray-500 mt-1">
          Set a limit on how many members can join this team
        </p>
      </div>

      <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-lg">
        <h4 className="font-semibold mb-2">Team Type Selected:</h4>
        <p className="text-sm">
          {teamTypes.find(t => t.value === formData.type)?.label}
        </p>
      </div>

      <div className="flex gap-3 justify-end pt-4 border-t">
        <Button
          type="button"
          variant="outline"
          onClick={() => setStep(1)}
        >
          Back
        </Button>
        <Button
          type="submit"
          disabled={loading}
          className="bg-cyan-500 hover:bg-cyan-600"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Users className="w-4 h-4 mr-2" />
              Create Team
            </>
          )}
        </Button>
      </div>
    </form>
  );

  return (
    <Card className="max-w-3xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <CardTitle>Create New Team</CardTitle>
          <div className="flex gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              step >= 1 ? 'bg-cyan-500 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              1
            </div>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              step >= 2 ? 'bg-cyan-500 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              2
            </div>
          </div>
        </div>
        <CardDescription>
          {step === 1 
            ? 'Select the type of team that best fits your needs'
            : 'Configure your team settings and preferences'
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        {step === 1 ? renderStep1() : renderStep2()}
      </CardContent>
    </Card>
  );
}