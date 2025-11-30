import React, { useState } from 'react';
import { X, Mail, Clock, Lightbulb, Copy, RefreshCw, Loader2, CheckCircle } from 'lucide-react';
import { generateFollowUpEmail } from '@/lib/interviews.api';

// Types
type FollowUpType = 'thank_you' | 'status_inquiry' | 'feedback_request';

interface InterviewFollowUpProps {
  jobId: string;
  jobTitle: string;
  companyName: string;
  onClose: () => void;
}

interface FollowUpFormData {
  type: FollowUpType;
  interviewDate: string;
  interviewerName: string;
  interviewerTitle: string;
  conversationReferences: string;
  specificTopics: string;
  nextSteps: string;
}

interface GeneratedEmail {
  subject: string;
  body: string;
  suggestedTiming: string;
  tips: string[];
}

const InterviewFollowUp: React.FC<InterviewFollowUpProps> = ({
  jobId,
  jobTitle,
  companyName,
  onClose,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [formData, setFormData] = useState<FollowUpFormData>({
    type: 'thank_you',
    interviewDate: '',
    interviewerName: '',
    interviewerTitle: '',
    conversationReferences: '',
    specificTopics: '',
    nextSteps: '',
  });
  const [generatedEmail, setGeneratedEmail] = useState<GeneratedEmail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const templateOptions = [
    {
      type: 'thank_you' as FollowUpType,
      title: 'Thank You Email',
      description: 'Express gratitude and reiterate your interest after an interview',
      icon: '💌',
      timing: 'Send within 24 hours',
    },
    {
      type: 'status_inquiry' as FollowUpType,
      title: 'Status Inquiry',
      description: 'Politely check on your application status',
      icon: '📋',
      timing: 'Send 1-2 weeks after expected timeline',
    },
    {
      type: 'feedback_request' as FollowUpType,
      title: 'Feedback Request',
      description: 'Request constructive feedback after a rejection',
      icon: '📝',
      timing: 'Send after rejection notification',
    },
  ];

  const handleInputChange = (
    field: keyof FollowUpFormData,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      // Call API to generate email
      const response = await generateFollowUpEmail({
        jobId,
        type: formData.type,
        interviewDate: formData.interviewDate || undefined,
        interviewerName: formData.interviewerName || undefined,
        interviewerTitle: formData.interviewerTitle || undefined,
        conversationReferences: formData.conversationReferences,
        specificTopics: formData.specificTopics || undefined,
        nextSteps: formData.nextSteps || undefined,
      });

      if (response.success && response.data) {
        setGeneratedEmail(response.data);
        setStep(3);
      } else {
        throw new Error('Failed to generate email');
      }
    } catch (err: any) {
      console.error('[Generate Follow-Up Email Error]', err);
      setError(
        err?.message || 'Failed to generate email. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getMockSubject = (): string => {
    switch (formData.type) {
      case 'thank_you':
        return `Thank You - ${jobTitle} Interview`;
      case 'status_inquiry':
        return `Following Up: ${jobTitle} Application`;
      case 'feedback_request':
        return `Request for Feedback - ${jobTitle} Position`;
      default:
        return '';
    }
  };

  const getMockBody = (): string => {
    const interviewerGreeting = formData.interviewerName
      ? `Dear ${formData.interviewerName},`
      : `Dear Hiring Manager,`;

    switch (formData.type) {
      case 'thank_you':
        return `${interviewerGreeting}

Thank you for taking the time to meet with me ${formData.interviewDate ? `on ${new Date(formData.interviewDate).toLocaleDateString()}` : 'recently'} to discuss the ${jobTitle} position at ${companyName}. I truly enjoyed our conversation and learning more about the role and your team.

${formData.conversationReferences ? `I was particularly excited to discuss ${formData.conversationReferences}. Our conversation reinforced my enthusiasm for this opportunity and confirmed that my skills and experience align well with what you're looking for.` : 'Our conversation reinforced my enthusiasm for this opportunity and confirmed that my skills and experience align well with what you\'re looking for.'}

${formData.specificTopics ? `I found our discussion about ${formData.specificTopics} especially interesting, and I'm eager to contribute to these initiatives.` : ''}

${formData.nextSteps ? `As mentioned, I look forward to ${formData.nextSteps}.` : 'I look forward to hearing about the next steps in your hiring process.'}

Thank you again for your time and consideration. Please don't hesitate to reach out if you need any additional information from me.

Best regards,
[Your Name]`;

      case 'status_inquiry':
        return `${interviewerGreeting}

I hope this email finds you well. I wanted to follow up regarding my application for the ${jobTitle} position at ${companyName}.

${formData.interviewDate ? `Since our interview on ${new Date(formData.interviewDate).toLocaleDateString()}, ` : ''}I remain very interested in this opportunity and excited about the possibility of joining your team.

${formData.conversationReferences ? `Our discussion about ${formData.conversationReferences} further solidified my interest in the role, and I believe I would be a strong fit for your team.` : ''}

I understand that hiring decisions take time, and I wanted to reiterate my strong interest while respectfully inquiring about the current status of my application and any updates on your timeline.

Please let me know if there's any additional information I can provide to assist in your decision-making process.

Thank you for your time and consideration.

Best regards,
[Your Name]`;

      case 'feedback_request':
        return `${interviewerGreeting}

Thank you for considering me for the ${jobTitle} position at ${companyName}. While I'm disappointed that I wasn't selected, I appreciate the time you and your team invested in the interview process.

${formData.conversationReferences ? `I particularly valued our conversation about ${formData.conversationReferences}, and ` : ''}I'm committed to continuous professional development and would greatly appreciate any feedback you could share about my interview performance or qualifications.

Understanding areas where I could improve would be invaluable as I continue my professional journey. Any insights you can provide—whether about my technical skills, presentation, or overall fit—would be tremendously helpful.

Thank you again for the opportunity to interview with ${companyName}. I wish you and your team continued success, and I hope our paths may cross again in the future.

Best regards,
[Your Name]`;

      default:
        return '';
    }
  };

  const getSuggestedTiming = (): string => {
    const option = templateOptions.find((opt) => opt.type === formData.type);
    return option?.timing || '';
  };

  const getMockTips = (): string[] => {
    switch (formData.type) {
      case 'thank_you':
        return [
          'Send within 24 hours while the interview is still fresh',
          'Keep it concise - aim for 3-4 short paragraphs',
          'Mention specific conversation points to show you were engaged',
          'Proofread carefully before sending',
          'If you met multiple interviewers, send personalized emails to each',
        ];
      case 'status_inquiry':
        return [
          'Wait at least 1-2 weeks past the expected timeline before following up',
          'Keep the tone professional and patient',
          'Reiterate your interest without seeming desperate',
          'Make it easy for them to respond with a simple yes/no',
          'If no response after 1 week, consider one more gentle follow-up',
        ];
      case 'feedback_request':
        return [
          'Only request feedback after receiving a rejection',
          'Keep expectations low - many companies have policies against providing detailed feedback',
          'Express genuine interest in professional growth',
          'Thank them for their time regardless of whether they provide feedback',
          'Use any feedback constructively for future interviews',
        ];
      default:
        return [];
    }
  };

  const handleCopyToClipboard = () => {
    if (!generatedEmail) return;

    const emailText = `Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`;
    navigator.clipboard.writeText(emailText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canProceed = () => {
    if (step === 1) return true;
    if (step === 2) return formData.conversationReferences.trim().length > 0;
    return false;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-[#3BAFBA] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Mail size={24} />
              Interview Follow-Up
            </h2>
            <p className="text-blue-100 text-sm mt-1">
              {jobTitle} at {companyName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="border-b bg-gray-50 px-6 py-4">
          <div className="flex items-center justify-center gap-4">
            {[1, 2, 3].map((num) => (
              <div key={num} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${
                    step >= num
                      ? 'bg-[#3BAFBA] text-white'
                      : 'bg-gray-300 text-gray-600'
                  }`}
                >
                  {num}
                </div>
                {num < 3 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      step > num ? 'bg-[#3BAFBA]' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-20 mt-2 text-sm">
            <span className={step >= 1 ? ' font-medium' : 'text-gray-500'}>
              Select Type
            </span>
            <span className={step >= 2 ? ' font-medium' : 'text-gray-500'}>
              Interview Details
            </span>
            <span className={step >= 3 ? ' font-medium' : 'text-gray-500'}>
              Generated Email
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Select Template Type */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Choose Email Type
                </h3>
                <p className="text-sm text-gray-600">
                  Select the type of follow-up email you'd like to send
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {templateOptions.map((option) => (
                  <button
                    key={option.type}
                    onClick={() => handleInputChange('type', option.type)}
                    className={`p-6 border-2 rounded-lg text-left transition-all ${
                      formData.type === option.type
                        ? 'bg-[#3BAFBA] bg-blue-50'
                        : 'border-gray-200 hover:border-[#2d9ba5] hover:bg-gray-50'
                    }`}
                  >
                    <div className="text-4xl mb-3">{option.icon}</div>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      {option.title}
                    </h4>
                    <p className="text-sm text-gray-600 mb-3">
                      {option.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock size={14} />
                      <span>{option.timing}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Interview Details */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Interview Details
                </h3>
                <p className="text-sm text-gray-600">
                  Provide context about your interview to personalize the email
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Interview Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.interviewDate}
                    onChange={(e) =>
                      handleInputChange('interviewDate', e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3BAFBA]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Interviewer Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.interviewerName}
                    onChange={(e) =>
                      handleInputChange('interviewerName', e.target.value)
                    }
                    placeholder="e.g., Jane Smith"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3BAFBA]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Interviewer Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.interviewerTitle}
                    onChange={(e) =>
                      handleInputChange('interviewerTitle', e.target.value)
                    }
                    placeholder="e.g., Senior Engineering Manager"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3BAFBA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Conversation References{' '}
                  <span className="text-red-500">*</span>
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  What did you discuss? Key topics? Memorable moments? Be
                  specific to make your email stand out.
                </p>
                <textarea
                  value={formData.conversationReferences}
                  onChange={(e) =>
                    handleInputChange('conversationReferences', e.target.value)
                  }
                  placeholder="e.g., We discussed the new microservices architecture you're implementing, the team's agile workflow, and the upcoming product launch in Q2..."
                  rows={5}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3BAFBA] resize-none"
                />
                <div className="text-xs text-gray-500 mt-1">
                  {formData.conversationReferences.length} characters
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Specific Topics (Optional)
                </label>
                <input
                  type="text"
                  value={formData.specificTopics}
                  onChange={(e) =>
                    handleInputChange('specificTopics', e.target.value)
                  }
                  placeholder="e.g., team culture, technical challenges, growth opportunities"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3BAFBA]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Next Steps Mentioned (Optional)
                </label>
                <input
                  type="text"
                  value={formData.nextSteps}
                  onChange={(e) =>
                    handleInputChange('nextSteps', e.target.value)
                  }
                  placeholder="e.g., hearing from the team by next Friday, technical assessment"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3BAFBA]"
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Generated Email */}
          {step === 3 && generatedEmail && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Your Generated Email
                </h3>
                <p className="text-sm text-gray-600">
                  Review and customize before sending
                </p>
              </div>

              {/* Suggested Timing */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Clock className="text-[#3BAFBA] mt-0.5" size={20} />
                  <div>
                    <h4 className="font-semibold text-blue-900 mb-1">
                      Suggested Timing
                    </h4>
                    <p className="text-sm text-blue-800">
                      {generatedEmail.suggestedTiming}
                    </p>
                  </div>
                </div>
              </div>

              {/* Email Preview */}
              <div className="border border-gray-300 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 border-b border-gray-300">
                  <div className="text-xs text-gray-600 mb-1">Subject:</div>
                  <div className="font-semibold text-gray-900">
                    {generatedEmail.subject}
                  </div>
                </div>
                <div className="p-4 bg-white">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800 leading-relaxed">
                    {generatedEmail.body}
                  </pre>
                </div>
              </div>

              {/* Tips */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Lightbulb className="text-yellow-600 mt-0.5" size={20} />
                  <div className="flex-1">
                    <h4 className="font-semibold text-yellow-900 mb-2">
                      Pro Tips
                    </h4>
                    <ul className="space-y-1">
                      {generatedEmail.tips.map((tip, index) => (
                        <li
                          key={index}
                          className="text-sm text-yellow-800 flex items-start gap-2"
                        >
                          <span className="text-yellow-600 mt-0.5">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Copy Confirmation */}
              {copied && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
                  <CheckCircle size={18} />
                  <span className="font-medium">
                    Email copied to clipboard!
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t bg-gray-50 px-6 py-4 flex items-center justify-between">
          <div>
            {step > 1 && step < 3 && (
              <button
                onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
              >
                ← Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step < 3 ? (
              <>
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
                >
                  Cancel
                </button>
                {step === 1 ? (
                  <button
                    onClick={() => setStep(2)}
                    disabled={!canProceed()}
                    className="px-6 py-2 bg-[#3BAFBA] text-white rounded-md hover:bg-[#2d9ba5] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  >
                    Next →
                  </button>
                ) : (
                  <button
                    onClick={handleGenerate}
                    disabled={!canProceed() || loading}
                    className="px-6 py-2 bg-[#3BAFBA] text-white rounded-md hover:bg-[#2d9ba5] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Mail size={18} />
                        Generate Email
                      </>
                    )}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setStep(2);
                    setGeneratedEmail(null);
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-2"
                >
                  <RefreshCw size={18} />
                  Regenerate
                </button>
                <button
                  onClick={handleCopyToClipboard}
                  className="px-6 py-2 bg-[#3BAFBA] text-white rounded-md hover:bg-[#2d9ba5] transition-colors flex items-center gap-2"
                >
                  <Copy size={18} />
                  Copy to Clipboard
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewFollowUp