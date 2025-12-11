"use client";

import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, AlertCircle, Check, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { scheduleApplication, submitScheduledApplicationNow, checkCanSubmit } from '@/lib/scheduling.api';
import { getResumesByUserId } from '@/lib/resume.api';
import { getAllCoverLettersByUserId } from '@/lib/cover-letters.api';
import { Resume } from '@/types/resumes.types';
import { CoverLetter } from '@/types/cover-letters.types';
import { useAuth } from '@/lib/firebase/useAuth';

interface ScheduleSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobId: string;
  jobTitle: string;
  jobCompany: string;
  onSuccess?: () => void;
}

export default function ScheduleSubmissionModal({
  isOpen,
  onClose,
  jobId,
  jobTitle,
  jobCompany,
  onSuccess,
}: ScheduleSubmissionModalProps) {
  const { user } = useAuth();
  const [scheduledTime, setScheduledTime] = useState('');
  const [resumeId, setResumeId] = useState('');
  const [coverLetterId, setCoverLetterId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [coverLetters, setCoverLetters] = useState<CoverLetter[]>([]);
  const [qualityCheck, setQualityCheck] = useState<{ canSubmit: boolean; qualityScore: number | null; message: string } | null>(null);
  const [checkingQuality, setCheckingQuality] = useState(false);

  useEffect(() => {
    if (isOpen && user?.uid) {
      loadDocuments();
    }
  }, [isOpen, user]);

  const loadDocuments = async () => {
    if (!user?.uid) return;

    try {
      const [resumesData, coverLettersData] = await Promise.all([
        getResumesByUserId(user.uid),
        getAllCoverLettersByUserId(user.uid)
      ]);
      setResumes(resumesData);
      setCoverLetters(coverLettersData);
    } catch (err) {
      console.error('Failed to load documents:', err);
    }
  };

  const handleCheckQuality = async () => {
    if (!resumeId && !coverLetterId) {
      setError('Please select a resume or cover letter to check quality');
      return;
    }

    try {
      setCheckingQuality(true);
      setError(null);
      const result = await checkCanSubmit({
        jobId,
        resumeId: resumeId || undefined,
        coverLetterId: coverLetterId || undefined,
      });
      setQualityCheck(result);
    } catch (err: any) {
      setError(err.message || 'Failed to check quality');
      setQualityCheck(null);
    } finally {
      setCheckingQuality(false);
    }
  };

  useEffect(() => {
    if ((resumeId || coverLetterId) && isOpen) {
      handleCheckQuality();
    } else {
      setQualityCheck(null);
    }
  }, [resumeId, coverLetterId, isOpen]);

  const handleSchedule = async () => {
    if (!scheduledTime) {
      setError('Please select a date and time');
      return;
    }

    if (!resumeId && !coverLetterId) {
      setError('Please select at least a resume or cover letter');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await scheduleApplication({
        jobId,
        resumeId: resumeId || undefined,
        coverLetterId: coverLetterId || undefined,
        scheduledTime: new Date(scheduledTime),
        notes,
      });

      onSuccess?.();
      onClose();
      resetForm();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule application');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNow = async () => {
    if (!qualityCheck?.canSubmit) {
      setError('Cannot submit: Quality score is below threshold of 70');
      return;
    }

    if (!resumeId && !coverLetterId) {
      setError('Please select at least a resume or cover letter');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // First create a scheduled application for "now"
      const scheduled = await scheduleApplication({
        jobId,
        resumeId: resumeId || undefined,
        coverLetterId: coverLetterId || undefined,
        scheduledTime: new Date(),
        notes: 'Submitted immediately',
      });

      // Then submit it immediately
      await submitScheduledApplicationNow(scheduled.id);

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
    setResumeId('');
    setCoverLetterId('');
    setNotes('');
    setError(null);
    setQualityCheck(null);
  };

  if (!isOpen) return null;

  // Get minimum datetime (now)
  const now = new Date();
  const minDateTime = now.toISOString().slice(0, 16);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-semibold">Schedule Application Submission</h2>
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
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Info size={20} className="text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900">{jobTitle}</p>
                <p className="text-sm text-blue-700">at {jobCompany}</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Resume
            </label>
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a resume (optional)</option>
              {resumes.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cover Letter
            </label>
            <select
              value={coverLetterId}
              onChange={(e) => setCoverLetterId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a cover letter (optional)</option>
              {coverLetters.map((letter) => (
                <option key={letter.id} value={letter.id}>
                  {letter.title}
                </option>
              ))}
            </select>
          </div>

          {qualityCheck && (
            <div className={`border rounded-lg p-4 ${qualityCheck.canSubmit ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <div className="flex items-center gap-2">
                {qualityCheck.canSubmit ? (
                  <Check size={20} className="text-green-600" />
                ) : (
                  <AlertCircle size={20} className="text-red-600" />
                )}
                <div>
                  <p className={`font-medium ${qualityCheck.canSubmit ? 'text-green-900' : 'text-red-900'}`}>
                    Quality Score: {qualityCheck.qualityScore}/100
                  </p>
                  <p className={`text-sm ${qualityCheck.canSubmit ? 'text-green-700' : 'text-red-700'}`}>
                    {qualityCheck.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {checkingQuality && (
            <div className="flex items-center gap-2 text-gray-600">
              <Loader2 size={20} className="animate-spin" />
              <span>Checking quality...</span>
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
        </div>

        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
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
          <div className="flex gap-3">
            <Button
              onClick={handleSchedule}
              disabled={loading || !scheduledTime || (!resumeId && !coverLetterId)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Calendar size={16} className="mr-2" />
                  Schedule Reminder
                </>
              )}
            </Button>
            <Button
              onClick={handleSubmitNow}
              disabled={loading || !qualityCheck?.canSubmit || (!resumeId && !coverLetterId)}
              className="bg-green-600 hover:bg-green-700"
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
