import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import type {
  TrendingUp,
  TrendingDown,
  Brain,
  AlertCircle,
  Plus,
  Loader2,
  BarChart3
} from 'lucide-react';
import type {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { 
  saveInterviewConfidence, 
  getInterviewConfidenceTrends,
  InterviewConfidenceInput,
  InterviewConfidenceTracking,
  InterviewConfidenceTrends
} from '@/lib/jobs.api';

export default function InterviewConfidenceTracking() {
  const [trends, setTrends] = useState<InterviewConfidenceTrends | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    interviewId: '',
    confidenceLevelBefore: 5,
    confidenceLevelAfter: 5,
    anxietyLevelBefore: 5,
    anxietyLevelAfter: 5,
    preparationHours: 0,
    notes: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const trendsData = await getInterviewConfidenceTrends(90);
      setTrends(trendsData);
    } catch (err) {
      console.error('Failed to load confidence data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const input: InterviewConfidenceInput = {
        interviewId: formData.interviewId || undefined,
        confidenceLevelBefore: formData.confidenceLevelBefore,
        confidenceLevelAfter: formData.confidenceLevelAfter,
        anxietyLevelBefore: formData.anxietyLevelBefore,
        anxietyLevelAfter: formData.anxietyLevelAfter,
        preparationHours: formData.preparationHours > 0 ? formData.preparationHours : undefined,
        notes: formData.notes || undefined
      };
      await saveInterviewConfidence(input);
      setDialogOpen(false);
      setFormData({
        interviewId: '',
        confidenceLevelBefore: 5,
        confidenceLevelAfter: 5,
        anxietyLevelBefore: 5,
        anxietyLevelAfter: 5,
        preparationHours: 0,
        notes: ''
      });
      loadData();
    } catch (err) {
      console.error('Failed to save confidence tracking:', err);
    } finally {
      setSaving(false);
    }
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
    <div className="max-w-7xl mx-auto p-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Brain className="text-blue-600" size={20} />
          Interview Confidence & Anxiety Tracking
        </CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Track Interview
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Track Interview Confidence</DialogTitle>
              <DialogDescription>
                Record your confidence and anxiety levels before and after interviews
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Interview ID (Optional)</Label>
                <Input
                  value={formData.interviewId}
                  onChange={(e) => setFormData({ ...formData, interviewId: e.target.value })}
                  placeholder="Leave empty if not linked to a specific interview"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Confidence Before (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.confidenceLevelBefore}
                    onChange={(e) => setFormData({ ...formData, confidenceLevelBefore: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Confidence After (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.confidenceLevelAfter}
                    onChange={(e) => setFormData({ ...formData, confidenceLevelAfter: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Anxiety Before (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.anxietyLevelBefore}
                    onChange={(e) => setFormData({ ...formData, anxietyLevelBefore: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Anxiety After (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.anxietyLevelAfter}
                    onChange={(e) => setFormData({ ...formData, anxietyLevelAfter: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Preparation Hours</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.preparationHours}
                  onChange={(e) => setFormData({ ...formData, preparationHours: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  placeholder="Any additional notes about your interview experience..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Tracking'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {trends && trends.stats.totalTrackings > 0 ? (
          <div className="space-y-6">
            {/* Stats Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Avg Confidence Before</p>
                <p className="text-2xl font-bold text-blue-600">
                  {trends.stats.avgConfidenceBefore.toFixed(1)}/10
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Avg Confidence After</p>
                <p className="text-2xl font-bold text-green-600">
                  {trends.stats.avgConfidenceAfter.toFixed(1)}/10
                </p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Confidence Improvement</p>
                <p className="text-2xl font-bold text-purple-600 flex items-center gap-1">
                  {trends.stats.confidenceImprovement >= 0 ? (
                    <TrendingUp size={20} />
                  ) : (
                    <TrendingDown size={20} />
                  )}
                  {trends.stats.confidenceImprovement >= 0 ? '+' : ''}
                  {trends.stats.confidenceImprovement.toFixed(1)}
                </p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Anxiety Reduction</p>
                <p className="text-2xl font-bold text-orange-600 flex items-center gap-1">
                  {trends.stats.anxietyReduction >= 0 ? (
                    <TrendingDown size={20} />
                  ) : (
                    <TrendingUp size={20} />
                  )}
                  {trends.stats.anxietyReduction >= 0 ? '+' : ''}
                  {trends.stats.anxietyReduction.toFixed(1)}
                </p>
              </div>
            </div>

            {/* Trends Chart */}
            {trends.trends.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <BarChart3 className="text-blue-600" size={18} />
                  Confidence & Anxiety Trends
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trends.trends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 10]} />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="confidenceBefore" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      name="Confidence Before"
                      strokeDasharray="5 5"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="confidenceAfter" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      name="Confidence After"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="anxietyBefore" 
                      stroke="#ef4444" 
                      strokeWidth={2}
                      name="Anxiety Before"
                      strokeDasharray="5 5"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="anxietyAfter" 
                      stroke="#f97316" 
                      strokeWidth={2}
                      name="Anxiety After"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Brain className="mx-auto mb-4 text-gray-400" size={48} />
            <p>No confidence tracking data yet. Start tracking your interviews to see trends!</p>
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  );
}

