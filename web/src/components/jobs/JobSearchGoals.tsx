import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Target, Plus, TrendingUp, CheckCircle2, Loader2 } from 'lucide-react';
import { 
  getJobSearchGoals, 
  createJobSearchGoal, 
  updateJobSearchGoal,
  JobSearchGoal 
} from '@/lib/jobs.api';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

export default function JobSearchGoals() {
  const [goals, setGoals] = useState<JobSearchGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    goalType: 'applications' as 'applications' | 'interviews' | 'offers' | 'networking_events' | 'custom',
    goalTitle: '',
    targetValue: 10,
    unit: '',
    startDate: new Date().toISOString().split('T')[0],
    targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    setLoading(true);
    try {
      const data = await getJobSearchGoals('active');
      setGoals(data);
    } catch (err) {
      console.error('Failed to load goals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGoal = async () => {
    if (!formData.goalTitle || !formData.targetValue) {
      return;
    }

    setSaving(true);
    try {
      await createJobSearchGoal(formData);
      setDialogOpen(false);
      setFormData({
        goalType: 'applications',
        goalTitle: '',
        targetValue: 10,
        unit: '',
        startDate: new Date().toISOString().split('T')[0],
        targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
      loadGoals();
    } catch (err) {
      console.error('Failed to create goal:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProgress = async (goalId: string, newValue: number) => {
    try {
      await updateJobSearchGoal(goalId, { currentValue: newValue });
      loadGoals();
    } catch (err) {
      console.error('Failed to update goal:', err);
    }
  };

  const getProgress = (goal: JobSearchGoal) => {
    return goal.targetValue > 0 ? (goal.currentValue / goal.targetValue) * 100 : 0;
  };

  const getDaysRemaining = (targetDate: string) => {
    const today = new Date();
    const target = new Date(targetDate);
    const diff = target.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Target className="text-blue-600" size={20} />
            Job Search Goals
          </CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              New Goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Goal</DialogTitle>
              <DialogDescription>
                Set a target to track your job search progress
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Goal Type</Label>
                <Select
                  value={formData.goalType}
                  onValueChange={(value: any) => setFormData({ ...formData, goalType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="applications">Applications</SelectItem>
                    <SelectItem value="interviews">Interviews</SelectItem>
                    <SelectItem value="offers">Offers</SelectItem>
                    <SelectItem value="networking_events">Networking Events</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Goal Title</Label>
                <Input
                  value={formData.goalTitle}
                  onChange={(e) => setFormData({ ...formData, goalTitle: e.target.value })}
                  placeholder="e.g., Apply to 20 jobs this month"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Target Value</Label>
                  <Input
                    type="number"
                    value={formData.targetValue}
                    onChange={(e) => setFormData({ ...formData, targetValue: Number(e.target.value) })}
                    min="1"
                  />
                </div>
                {formData.goalType === 'custom' && (
                  <div className="space-y-2">
                    <Label>Unit</Label>
                    <Input
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      placeholder="e.g., hours, contacts"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Target Date</Label>
                  <Input
                    type="date"
                    value={formData.targetDate}
                    onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateGoal} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Goal'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {goals.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Target className="mx-auto mb-4 text-gray-400" size={48} />
            <p>No active goals. Create one to track your progress!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => {
              const progress = getProgress(goal);
              const daysRemaining = getDaysRemaining(goal.targetDate);
              const isCompleted = progress >= 100;
              
              return (
                <Card key={goal.id} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{goal.goalTitle}</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {goal.currentValue} / {goal.targetValue} {goal.unit || goal.goalType}
                        </p>
                      </div>
                      {isCompleted && (
                        <div className="flex items-center gap-2 shrink-0">
                          <CheckCircle2 className="text-green-600" size={20} />
                          <Badge className="bg-green-100 text-green-800 border-green-300">
                            🎉 Completed!
                          </Badge>
                        </div>
                      )}
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{Math.round(progress)}% complete</span>
                      <span>{daysRemaining > 0 ? `${daysRemaining} days remaining` : 'Overdue'}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUpdateProgress(goal.id, goal.currentValue + 1)}
                        className="flex-1"
                      >
                        <TrendingUp className="mr-2 h-4 w-4" />
                        Increment
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUpdateProgress(goal.id, Math.max(0, goal.currentValue - 1))}
                        className="flex-1"
                      >
                        Decrement
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  );
}

