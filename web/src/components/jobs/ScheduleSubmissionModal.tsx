"use client";

import React, { useState, useEffect } from 'react';
import { X, Calendar, Check, Loader2, Info, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  scheduleApplication,
  submitScheduledApplicationNow,
  getScheduledApplications,
  updateScheduledApplication,
  cancelScheduledApplication,
  checkCanSubmit
} from '@/lib/scheduling.api';
import { ScheduledApplication } from '@/types/scheduling.types';

interface ScheduleSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobId: string;
  jobTitle: string;
  jobCompany: string;
  resumeId?: string;
  coverLetterId?: string;
  qualityScore: number | null;
  onSuccess?: () => void;
}

export default function ScheduleSubmissionModal({
  isOpen,
  onClose,
  jobId,
  jobTitle,
  jobCompany,
  resumeId,
  coverLetterId,
  qualityScore,
  onSuccess,
}: ScheduleSubmissionModalProps) {
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingSchedule, setExistingSchedule] = useState<ScheduledApplication | null>(null);
  const [fetchedQualityScore, setFetchedQualityScore] = useState<number | null>(null);
  const [loadingQuality, setLoadingQuality] = useState(false);

  const QUALITY_THRESHOLD = 50;
  // Use fetched score if available, otherwise use the passed qualityScore prop
  const currentQualityScore = fetchedQualityScore !== null ? fetchedQualityScore : qualityScore;
  const canSubmit = currentQualityScore !== null && currentQualityScore >= QUALITY_THRESHOLD;

  // Load existing scheduled submission and quality score when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('ScheduleSubmissionModal - modal opened with:', { qualityScore, resumeId, coverLetterId });
      loadExistingSchedule();
      // Fetch quality score if not already provided
      if (qualityScore === null) {
        console.log('ScheduleSubmissionModal - calling fetchQualityScore');
        fetchQualityScore();
      }
    } else {
      // Reset when modal closes
      resetForm();
      setExistingSchedule(null);
      setFetchedQualityScore(null);
    }
  }, [isOpen, jobId]);

  const loadExistingSchedule = async () => {
    try {
      setLoadingExisting(true);
      const schedules = await getScheduledApplications({ status: 'pending' });
      const existing = schedules.find(s => s.jobId === jobId);

      if (existing) {
        setExistingSchedule(existing);
        // Pre-fill form with existing data
        const scheduledDate = new Date(existing.scheduledTime);
        setScheduledTime(scheduledDate.toISOString().slice(0, 16));
        setNotes(existing.notes || '');
      }
    } catch (err) {
      console.error('Failed to load existing schedule:', err);
    } finally {
      setLoadingExisting(false);
    }
  };

  const fetchQualityScore = async () => {
    try {
      setLoadingQuality(true);
      console.log('ScheduleSubmissionModal - fetching quality score with:', { jobId, resumeId, coverLetterId });
      const result = await checkCanSubmit({
        jobId,
        resumeId,
        coverLetterId,
      });
      console.log('ScheduleSubmissionModal - quality check result:', result);
      setFetchedQualityScore(result.qualityScore);
    } catch (err) {
      console.error('Failed to fetch quality score:', err);
    } finally {
      setLoadingQuality(false);
    }
  };

  const handleSchedule = async () => {
    if (!scheduledTime) {
      setError('Please select a date and time');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (existingSchedule) {
        // Update existing schedule
        await updateScheduledApplication(existingSchedule.id, {
          scheduledTime: new Date(scheduledTime),
          notes,
        });
      } else {
        // Create new schedule
        await scheduleApplication({
          jobId,
          resumeId,
          coverLetterId,
          scheduledTime: new Date(scheduledTime),
          notes,
        });
      }

      onSuccess?.();
      onClose();
      resetForm();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule application');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!existingSchedule) return;

    try {
      setLoading(true);
      setError(null);

      await cancelScheduledApplication(existingSchedule.id);

      onSuccess?.();
      onClose();
      resetForm();
    } catch (err: any) {
      setError(err.message || 'Failed to cancel schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNow = async () => {
    if (!canSubmit) {
      setError(`Cannot submit: Quality score (${currentQualityScore}) is below threshold of ${QUALITY_THRESHOLD}`);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let scheduleId = existingSchedule?.id;

      if (!scheduleId) {
        // Create a scheduled application for "now"
        const scheduled = await scheduleApplication({
          jobId,
          resumeId,
          coverLetterId,
          scheduledTime: new Date(),
          notes: 'Submitted immediately',
        });
        scheduleId = scheduled.id;
      }

      // Submit it immediately
      await submitScheduledApplicationNow(scheduleId);

      onSuccess?.();
      onClose();
      resetForm();
    } catch (err: any) {
      setError(err.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setScheduledTime('');
    setNotes('');
    setError(null);
  };

  if (!isOpen) return null;

  // Get minimum datetime (now)
  const now = new Date();
  const minDateTime = now.toISOString().slice(0, 16);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-semibold">
            {existingSchedule ? 'Update Scheduled Submission' : 'Schedule Application Submission'}
          </h2>
          <button
            onClick={() => {
              onClose();
              resetForm();
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {loadingExisting ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={32} className="animate-spin text-blue-600" />
            </div>
          ) : (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <Info size={20} className="text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-900">{jobTitle}</p>
                    <p className="text-sm text-blue-700">at {jobCompany}</p>
                    {existingSchedule && (
                      <p className="text-xs text-blue-600 mt-1">
                        Existing schedule found - update or cancel below
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {currentQualityScore !== null && (
                <div className={`border rounded-lg p-4 ${canSubmit ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <div className="flex items-center gap-2">
                    {canSubmit ? (
                      <Check size={20} className="text-green-600" />
                    ) : (
                      <AlertCircle size={20} className="text-red-600" />
                    )}
                    <div>
                      <p className={`font-medium ${canSubmit ? 'text-green-900' : 'text-red-900'}`}>
                        Quality Score: {currentQualityScore}/100
                      </p>
                      <p className={`text-sm ${canSubmit ? 'text-green-700' : 'text-red-700'}`}>
                        {canSubmit
                          ? `Score meets threshold of ${QUALITY_THRESHOLD}`
                          : `Score is below threshold of ${QUALITY_THRESHOLD}. Improve your application materials before submitting.`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {loadingQuality && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 size={24} className="animate-spin text-blue-600" />
                  <span className="ml-2 text-gray-600">Checking quality score...</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scheduled Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  min={minDateTime}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Best times: Tuesday-Thursday, 8:00 AM - 11:00 AM
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add any notes about this submission..."
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={20} className="text-red-600" />
                    <p className="text-red-800">{error}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
          <div className="flex gap-2">
            <Button
              onClick={() => {
                onClose();
                resetForm();
              }}
              variant="outline"
              disabled={loading}
            >
              Cancel
            </Button>
            {existingSchedule && (
              <Button
                onClick={handleCancel}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Canceling...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} className="mr-2" />
                    Cancel Schedule
                  </>
                )}
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleSchedule}
              disabled={loading || !scheduledTime || loadingExisting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  {existingSchedule ? 'Updating...' : 'Scheduling...'}
                </>
              ) : (
                <>
                  <Calendar size={16} className="mr-2" />
                  {existingSchedule ? 'Update Schedule' : 'Schedule Reminder'}
                </>
              )}
            </Button>
            <Button
              onClick={handleSubmitNow}
              disabled={loading || !canSubmit || loadingExisting}
              className="bg-green-600 hover:bg-green-700"
              title={!canSubmit ? `Quality score must be at least ${QUALITY_THRESHOLD} to submit` : ''}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  Submitting...
                </>
              ) : (
                <>
                  <Check size={16} className="mr-2" />
                  Submit Now
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
