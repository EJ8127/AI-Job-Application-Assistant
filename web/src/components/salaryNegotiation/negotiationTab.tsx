import React, { useState } from 'react';
import { Loader2, MessageSquare, ChevronDown, ChevronUp, Plus, X, Award, Clock } from 'lucide-react';
import { generateNegotiationPoints } from '@/lib/salaryNegotiation.api';

const TalkingPointsTab = ({ marketData }: any) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [talkingPoints, setTalkingPoints] = useState<any | null>(null);
  const [expanded, setExpanded] = useState({ strengths: true, scripts: true, timing: true });
  
  const [form, setForm] = useState({
    roleTitle: '',
    companyName: '',
    yearsOfExperience: '',
    targetSalary: '',
    currentOffer: '',
    keyAchievements: [''],
    technicalSkills: ['']
  });

  const handleAddField = (field: string) => {
    setForm({
      ...form,
      [field]: [...((form as any)[field]), '']
    });
  };

  const handleRemoveField = (field: string, index: number) => {
    const newArray = ((form as any)[field] as any[])?.filter((_: any, i: number) => i !== index);
    setForm({
      ...form,
      [field]: newArray.length > 0 ? newArray : ['']
    });
  };

  const handleUpdateField = (field: string, index: number, value: string) => {
    const newArray = [...((form as any)[field] as any[])];
    newArray[index] = value;
    setForm({
      ...form,
      [field]: newArray
    });
  };

  const handleSubmit = async () => {
  if (!form.roleTitle || !form.companyName || !form.yearsOfExperience) {
    setError('Please fill in all required fields');
    return;
  }

  const achievements = form.keyAchievements.filter(a => a.trim());
  const skills = form.technicalSkills.filter(s => s.trim());

  if (achievements.length === 0) {
    setError('Please add at least one key achievement');
    return;
  }

  if (skills.length === 0) {
    setError('Please add at least one technical skill');
    return;
  }

  setLoading(true);
  setError('');

  try {
    const data = await generateNegotiationPoints({
      roleTitle: form.roleTitle,
      companyName: form.companyName,
      yearsOfExperience: parseInt(form.yearsOfExperience),

      keyAchievements: achievements,
      technicalSkills: skills,

      targetSalary: form.targetSalary
        ? parseFloat(form.targetSalary)
        : undefined,

      currentOffer: typeof form.currentOffer === "object" ? (form.currentOffer as any)?.baseSalary : form.currentOffer
        ? { baseSalary: parseFloat(form.currentOffer) }
        : undefined,

      marketData: marketData || undefined,
    });

    if (data.success) {
      setTalkingPoints(data.data);
    } else {
      setError(data.error || 'Failed to generate talking points');
    }

  } catch (err) {
    console.error(err);
    setError('An error occurred. Please try again.');
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border shadow-sm">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare size={24} className="text-green-600" />
            Negotiation Talking Points
          </h2>
          <p className="text-gray-600 mt-2">
            Generate personalized scripts and talking points based on your experience
          </p>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.roleTitle}
                onChange={(e) => setForm({...form, roleTitle: e.target.value})}
                placeholder="e.g., Senior Software Engineer"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({...form, companyName: e.target.value})}
                placeholder="e.g., Tech Corp"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Years of Experience <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={form.yearsOfExperience}
                onChange={(e) => setForm({...form, yearsOfExperience: e.target.value})}
                placeholder="e.g., 5"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Offer ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.currentOffer}
                onChange={(e) => setForm({...form, currentOffer: e.target.value})}
                placeholder="e.g., 150000"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Salary ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.targetSalary}
                onChange={(e) => setForm({...form, targetSalary: e.target.value})}
                placeholder="e.g., 180000"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Key Achievements <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {form.keyAchievements.map((achievement, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={achievement}
                    onChange={(e) => handleUpdateField('keyAchievements', idx, e.target.value)}
                    placeholder="e.g., Led team that increased revenue by 40%"
                    className="flex-1 px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                  {form.keyAchievements.length > 1 && (
                    <button
                      onClick={() => handleRemoveField('keyAchievements', idx)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={() => handleAddField('keyAchievements')}
                className="flex items-center gap-2 text-sm text-green-600 hover:text-green-700"
              >
                <Plus size={16} />
                Add Achievement
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Technical Skills <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {form.technicalSkills.map((skill, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={skill}
                    onChange={(e) => handleUpdateField('technicalSkills', idx, e.target.value)}
                    placeholder="e.g., React, Node.js, AWS"
                    className="flex-1 px-3 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                  {form.technicalSkills.length > 1 && (
                    <button
                      onClick={() => handleRemoveField('technicalSkills', idx)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={() => handleAddField('technicalSkills')}
                className="flex items-center gap-2 text-sm text-green-600 hover:text-green-700"
              >
                <Plus size={16} />
                Add Skill
              </button>
            </div>
          </div>
          
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full md:w-auto px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Generating...
              </>
            ) : (
              'Generate Talking Points'
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {talkingPoints && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, strengths: !expanded.strengths})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Award size={20} className="text-green-600" />
                <h3 className="text-lg font-semibold">Your Strengths</h3>
              </div>
              {expanded.strengths ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            
            {expanded.strengths && (
              <div className="px-6 pb-6 space-y-4">
                {talkingPoints.strengths.map((strength: any, idx: number) => (
                  <div key={idx} className="border rounded-lg p-4 bg-green-50">
                    <h4 className="font-semibold text-green-900 mb-3">{strength.category}</h4>
                    <ul className="space-y-2">
                      {strength.points.map((point: any, pIdx: number) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <span className="text-green-600 mt-1">•</span>
                          <span className="text-gray-700">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, scripts: !expanded.scripts})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <MessageSquare size={20} className="text-blue-600" />
                <h3 className="text-lg font-semibold">Negotiation Scripts</h3>
              </div>
              {expanded.scripts ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            
            {expanded.scripts && (
              <div className="px-6 pb-6 space-y-4">
                {talkingPoints.scripts.map((script: any, idx: number) => (
                  <div key={idx} className="border rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">{script.scenario}</h4>
                    <p className="text-gray-700 italic bg-blue-50 p-4 rounded border border-blue-100">
                      "{script.script}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, timing: !expanded.timing})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Clock size={20} className="text-purple-600" />
                <h3 className="text-lg font-semibold">Timing Strategies</h3>
              </div>
              {expanded.timing ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            
            {expanded.timing && (
              <div className="px-6 pb-6 space-y-4">
                {talkingPoints.timingStrategies.map((timing: any, idx: number) => (
                  <div key={idx} className="border rounded-lg p-4">
                    <h4 className="font-semibold text-purple-900 mb-2">{timing.phase}</h4>
                    <p className="text-gray-700 mb-2"><strong>Strategy:</strong> {timing.strategy}</p>
                    <p className="text-sm text-gray-600"><strong>Rationale:</strong> {timing.rationale}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TalkingPointsTab;