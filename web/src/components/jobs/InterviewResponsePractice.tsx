import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  MessageSquare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Loader2,
  Star,
  TrendingUp,
  Clock,
  History,
  BarChart3,
  Timer,
  Heart,
  Brain,
  Wind,
  Target,
  Zap
} from 'lucide-react';
import { analyzeInterviewResponse, AnalyzeResponseInput, ResponseAnalysis } from '@/lib/interviews.api';
import { 
  saveInterviewPractice, 
  getInterviewPracticeHistory, 
  getInterviewPracticeTrends,
  InterviewPractice,
  InterviewPracticeHistory,
  InterviewPracticeTrend
} from '@/lib/jobs.api';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function InterviewResponsePractice() {
  const [question, setQuestion] = useState('');
  const [questionCategory, setQuestionCategory] = useState<'technical' | 'behavioral' | 'cultural' | 'situational'>('behavioral');
  const [response, setResponse] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<ResponseAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Timer state
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timeLimit, setTimeLimit] = useState<number>(15);
  const [timeRemaining, setTimeRemaining] = useState<number>(15 * 60); // in seconds
  const [timeElapsed, setTimeElapsed] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);
  
  // History state
  const [history, setHistory] = useState<InterviewPracticeHistory | null>(null);
  const [trends, setTrends] = useState<InterviewPracticeTrend[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [activeTab, setActiveTab] = useState('practice');

  // Load history on mount
  useEffect(() => {
    loadHistory();
    loadTrends();
  }, []);

  // Timer effect
  useEffect(() => {
    if (timerRunning && timerEnabled) {
      timerIntervalRef.current = setInterval(() => {
        setTimeElapsed(prev => {
          const newElapsed = prev + 1;
          if (timeLimit > 0) {
            const remaining = timeLimit * 60 - newElapsed;
            setTimeRemaining(remaining);
            if (remaining <= 0) {
              handleTimerExpired();
              return prev;
            }
          }
          return newElapsed;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [timerRunning, timerEnabled, timeLimit]);

  const startTimer = () => {
    setTimerRunning(true);
    setTimeElapsed(0);
    setTimeRemaining(timeLimit * 60);
    startTimeRef.current = Date.now();
  };

  const stopTimer = () => {
    setTimerRunning(false);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setTimeElapsed(0);
    setTimeRemaining(timeLimit * 60);
    startTimeRef.current = null;
  };

  const handleTimerExpired = () => {
    setTimerRunning(false);
    alert('Time is up! Your response will be automatically analyzed.');
    // Auto-analyze when time expires
    if (response.trim()) {
      handleAnalyze();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await getInterviewPracticeHistory();
      setHistory(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadTrends = async () => {
    try {
      const data = await getInterviewPracticeTrends(undefined, 30);
      setTrends(data.trends);
    } catch (err) {
      console.error('Failed to load trends:', err);
    }
  };

  const handleAnalyze = async () => {
    if (!question.trim() || !response.trim()) {
      setError('Please provide both a question and your response');
      return;
    }

    setLoading(true);
    setError(null);
    setAnalysis(null);
    
    // Stop timer if running
    if (timerRunning) {
      stopTimer();
    }

    try {
      const input: AnalyzeResponseInput = {
        question: question.trim(),
        questionCategory,
        response: response.trim(),
        jobTitle: jobTitle.trim() || undefined,
        companyName: companyName.trim() || undefined,
      };

      const result = await analyzeInterviewResponse(input);
      
      if (result.success && result.data) {
        setAnalysis(result.data);
        
        // Save practice session
        try {
          await saveInterviewPractice({
            question: question.trim(),
            questionCategory,
            response: response.trim(),
            jobTitle: jobTitle.trim() || undefined,
            companyName: companyName.trim() || undefined,
            score: result.data.score,
            strengths: result.data.strengths,
            improvements: result.data.improvements,
            starFrameworkUsed: result.data.starFrameworkUsed,
            detailedFeedback: result.data.detailedFeedback,
            alternativeApproaches: result.data.alternativeApproaches,
            timeLimitMinutes: timerEnabled ? timeLimit : undefined,
            timeTakenSeconds: timeElapsed > 0 ? timeElapsed : undefined,
            completedWithinTime: timerEnabled && timeLimit > 0 
              ? timeRemaining > 0 
              : undefined
          });
          
          // Reload history
          loadHistory();
          loadTrends();
        } catch (saveErr) {
          console.error('Failed to save practice:', saveErr);
        }
      } else {
        setError(result.error || 'Failed to analyze response');
      }
    } catch (err: any) {
      console.error('Failed to analyze response:', err);
      setError(err.message || 'Failed to analyze response. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100 border-green-300';
    if (score >= 60) return 'bg-yellow-100 border-yellow-300';
    return 'bg-red-100 border-red-300';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <MessageSquare size={28} className="text-blue-600" />
          Interview Response Writing Practice
        </h2>
        <p className="text-gray-600 mt-1">
          Practice your interview responses with timed exercises and track your improvement over time
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="practice">Practice</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="nerves">Nerves & Tips</TabsTrigger>
        </TabsList>

        <TabsContent value="practice" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Your Response</span>
                  {timerEnabled && (
                    <div className="flex items-center gap-2">
                      <Timer className="text-blue-600" size={20} />
                      <span className={`text-lg font-bold ${timeRemaining < 60 ? 'text-red-600' : 'text-gray-700'}`}>
                        {formatTime(timeRemaining)}
                      </span>
                    </div>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Timer Controls */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                      <Clock size={16} />
                      Enable Timer
                    </Label>
                    <input
                      type="checkbox"
                      checked={timerEnabled}
                      onChange={(e) => {
                        setTimerEnabled(e.target.checked);
                        if (!e.target.checked) {
                          resetTimer();
                        }
                      }}
                      className="w-4 h-4"
                    />
                  </div>
                  {timerEnabled && (
                    <div className="space-y-2">
                      <Label>Time Limit (minutes)</Label>
                      <Select
                        value={timeLimit.toString()}
                        onValueChange={(value) => {
                          setTimeLimit(Number(value));
                          setTimeRemaining(Number(value) * 60);
                        }}
                        disabled={timerRunning}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5 minutes</SelectItem>
                          <SelectItem value="10">10 minutes</SelectItem>
                          <SelectItem value="15">15 minutes</SelectItem>
                          <SelectItem value="30">30 minutes</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="flex gap-2">
                        {!timerRunning ? (
                          <Button onClick={startTimer} size="sm" className="flex-1">
                            Start Timer
                          </Button>
                        ) : (
                          <Button onClick={stopTimer} size="sm" variant="destructive" className="flex-1">
                            Stop Timer
                          </Button>
                        )}
                        <Button onClick={resetTimer} size="sm" variant="outline">
                          Reset
                        </Button>
                      </div>
                      {timeElapsed > 0 && (
                        <p className="text-xs text-gray-500">
                          Time elapsed: {formatTime(timeElapsed)}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="question">Interview Question</Label>
                  <Textarea
                    id="question"
                    placeholder="e.g., Tell me about a time when you had to work under pressure..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Question Category</Label>
                  <Select
                    value={questionCategory}
                    onValueChange={(value: any) => setQuestionCategory(value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="behavioral">Behavioral</SelectItem>
                      <SelectItem value="technical">Technical</SelectItem>
                      <SelectItem value="cultural">Cultural Fit</SelectItem>
                      <SelectItem value="situational">Situational</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="response">Your Response</Label>
                  <Textarea
                    id="response"
                    placeholder="Write your response here. Be specific and use examples..."
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    rows={8}
                    className="resize-none"
                  />
                  <p className="text-xs text-gray-500">
                    {response.length} characters
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="jobTitle">Job Title (Optional)</Label>
                    <Input
                      id="jobTitle"
                      type="text"
                      placeholder="e.g., Software Engineer"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name (Optional)</Label>
                    <Input
                      id="companyName"
                      type="text"
                      placeholder="e.g., Google"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                    <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={16} />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                <Button
                  onClick={handleAnalyze}
                  disabled={loading || !question.trim() || !response.trim() || (timerRunning && timeRemaining <= 0)}
                  className="w-full"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Analyze Response
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Analysis Results */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="text-blue-600" size={20} />
                  AI Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!analysis && !loading && (
                  <div className="text-center py-12 text-gray-500">
                    <MessageSquare className="mx-auto mb-4 text-gray-400" size={48} />
                    <p>Submit a response to receive AI-powered feedback</p>
                  </div>
                )}

                {loading && (
                  <div className="text-center py-12">
                    <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-blue-600" />
                    <p className="text-gray-600">Analyzing your response...</p>
                  </div>
                )}

                {analysis && (
                  <div className="space-y-6">
                    {/* Score */}
                    <div className={`border-2 rounded-lg p-6 text-center ${getScoreBgColor(analysis.score)}`}>
                      <div className="flex items-center justify-center gap-2 mb-2">
                        <Star className={`${getScoreColor(analysis.score)}`} size={24} />
                        <span className="text-sm font-medium text-gray-700">Overall Score</span>
                      </div>
                      <div className={`text-5xl font-bold ${getScoreColor(analysis.score)}`}>
                        {analysis.score}
                      </div>
                      <p className="text-sm text-gray-600 mt-2">out of 100</p>
                      {analysis.score >= 80 && (
                        <p className="text-sm text-green-700 mt-2 font-medium">
                          Excellent! Your response demonstrates strong interview skills.
                        </p>
                      )}
                      {analysis.score >= 60 && analysis.score < 80 && (
                        <p className="text-sm text-yellow-700 mt-2 font-medium">
                          Good response with room for improvement.
                        </p>
                      )}
                      {analysis.score < 60 && (
                        <p className="text-sm text-red-700 mt-2 font-medium">
                          Consider revising your response using the suggestions below.
                        </p>
                      )}
                    </div>

                    {/* STAR Framework Usage */}
                    {analysis.starFrameworkUsed && (
                      <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                        <CheckCircle2 className="text-green-600 shrink-0 mt-0.5" size={20} />
                        <div>
                          <p className="font-medium text-green-900">STAR Framework Detected</p>
                          <p className="text-sm text-green-700 mt-1">
                            Great! Your response follows the STAR (Situation, Task, Action, Result) framework.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Strengths */}
                    {analysis.strengths.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <TrendingUp className="text-green-600" size={18} />
                          Strengths
                        </h3>
                        <ul className="space-y-2">
                          {analysis.strengths.map((strength, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <CheckCircle2 className="text-green-600 shrink-0 mt-0.5" size={16} />
                              <span className="text-sm text-gray-700">{strength}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Improvements */}
                    {analysis.improvements.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <AlertCircle className="text-orange-600" size={18} />
                          Areas for Improvement
                        </h3>
                        <ul className="space-y-2">
                          {analysis.improvements.map((improvement, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <AlertCircle className="text-orange-600 shrink-0 mt-0.5" size={16} />
                              <span className="text-sm text-gray-700">{improvement}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Detailed Feedback */}
                    {analysis.detailedFeedback && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <Lightbulb className="text-blue-600" size={18} />
                          Detailed Feedback
                        </h3>
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">
                            {analysis.detailedFeedback}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Alternative Approaches */}
                    {analysis.alternativeApproaches && analysis.alternativeApproaches.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <Lightbulb className="text-purple-600" size={18} />
                          Alternative Approaches
                        </h3>
                        <ul className="space-y-2">
                          {analysis.alternativeApproaches.map((approach, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <Lightbulb className="text-purple-600 shrink-0 mt-0.5" size={16} />
                              <span className="text-sm text-gray-700">{approach}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="text-blue-600" size={20} />
                Practice History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <div className="text-center py-12">
                  <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-blue-600" />
                  <p className="text-gray-600">Loading history...</p>
                </div>
              ) : history && history.practices.length > 0 ? (
                <div className="space-y-4">
                  {/* Stats Summary */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-600">Total Practices</p>
                      <p className="text-2xl font-bold text-blue-600">{history.stats.total}</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-sm text-gray-600">Average Score</p>
                      <p className="text-2xl font-bold text-green-600">{history.stats.averageScore}</p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <p className="text-sm text-gray-600">Recent Average</p>
                      <p className="text-2xl font-bold text-purple-600">{history.stats.recentAverage}</p>
                    </div>
                    <div className={`p-4 rounded-lg ${history.stats.improvement >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                      <p className="text-sm text-gray-600">Improvement</p>
                      <p className={`text-2xl font-bold ${history.stats.improvement >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {history.stats.improvement >= 0 ? '+' : ''}{history.stats.improvement} ({history.stats.improvementPercent >= 0 ? '+' : ''}{history.stats.improvementPercent}%)
                      </p>
                    </div>
                  </div>

                  {/* Practice List */}
                  <div className="space-y-3">
                    {history.practices.map((practice) => (
                      <Card key={practice.id} className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline">{practice.questionCategory}</Badge>
                              {practice.jobTitle && (
                                <span className="text-sm text-gray-600">{practice.jobTitle}</span>
                              )}
                              {practice.companyName && (
                                <span className="text-sm text-gray-500">@ {practice.companyName}</span>
                              )}
                            </div>
                            <p className="text-sm text-gray-700 mb-2 line-clamp-2">{practice.question}</p>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>Score: <span className={`font-bold ${getScoreColor(practice.score)}`}>{practice.score}</span></span>
                              {practice.timeTakenSeconds && (
                                <span>Time: {formatTime(practice.timeTakenSeconds)}</span>
                              )}
                              <span>{new Date(practice.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <History className="mx-auto mb-4 text-gray-400" size={48} />
                  <p>No practice history yet. Start practicing to see your progress!</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="text-blue-600" size={20} />
                Improvement Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trends.length > 0 ? (
                <div className="space-y-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={trends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="averageScore" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        name="Average Score"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="text-sm text-gray-600">
                    <p>Showing score trends over the last 30 days</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <BarChart3 className="mx-auto mb-4 text-gray-400" size={48} />
                  <p>Not enough data to show trends. Complete more practice sessions!</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comparison Analysis */}
          {history && history.practices.length >= 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="text-blue-600" size={20} />
                  Session Comparison
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Oldest 5 Sessions</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {history.practices.length >= 5
                          ? Math.round(
                              history.practices
                                .slice(-5)
                                .reduce((sum, p) => sum + p.score, 0) / 5
                            )
                          : history.practices.length > 0
                          ? Math.round(
                              history.practices
                                .slice(-history.practices.length)
                                .reduce((sum, p) => sum + p.score, 0) / history.practices.length
                            )
                          : 0}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Average Score</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Most Recent 5 Sessions</p>
                      <p className="text-2xl font-bold text-green-600">
                        {history.practices.slice(0, 5).length > 0
                          ? Math.round(
                              history.practices
                                .slice(0, 5)
                                .reduce((sum, p) => sum + p.score, 0) / 
                              history.practices.slice(0, 5).length
                            )
                          : 0}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Average Score</p>
                    </div>
                  </div>
                  {history.stats.improvement !== 0 && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <strong>Improvement:</strong> Your average score has{' '}
                        {history.stats.improvement >= 0 ? 'increased' : 'decreased'} by{' '}
                        <span className={`font-bold ${history.stats.improvement >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {history.stats.improvement >= 0 ? '+' : ''}{history.stats.improvement} points
                        </span>
                        {' '}({history.stats.improvementPercent >= 0 ? '+' : ''}{history.stats.improvementPercent}%)
                      </p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-900">Recent Practice Sessions</h4>
                    {history.practices.slice(0, 5).map((practice, index) => {
                      const previous = history.practices[index + 1];
                      const scoreChange = previous ? practice.score - previous.score : 0;
                      return (
                        <div key={practice.id} className="p-3 border rounded-lg flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {practice.questionCategory} - {new Date(practice.createdAt).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-gray-600 line-clamp-1">{practice.question}</p>
                          </div>
                          <div className="text-right">
                            <p className={`text-lg font-bold ${getScoreColor(practice.score)}`}>
                              {practice.score}
                            </p>
                            {previous && scoreChange !== 0 && (
                              <p className={`text-xs ${scoreChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {scoreChange > 0 ? '+' : ''}{scoreChange}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="nerves" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Breathing Exercise */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wind className="text-blue-600" size={20} />
                  Breathing Exercise
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    Use this breathing exercise to calm your nerves before or during an interview.
                  </p>
                  <BreathingExercise />
                </div>
              </CardContent>
            </Card>

            {/* Confidence Building Tips */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="text-green-600" size={20} />
                  Confidence Building Tips
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <TipItem
                    icon={<Zap className="text-yellow-600" size={18} />}
                    title="Power Poses"
                    description="Practice power poses before the interview. Stand tall, shoulders back, hands on hips for 2 minutes to boost confidence."
                  />
                  <TipItem
                    icon={<Brain className="text-purple-600" size={18} />}
                    title="Positive Affirmations"
                    description="Repeat positive affirmations: 'I am prepared', 'I am qualified', 'I will do my best'. Write them down and review before the interview."
                  />
                  <TipItem
                    icon={<Heart className="text-red-600" size={18} />}
                    title="Visualization"
                    description="Visualize yourself succeeding in the interview. Imagine answering questions confidently and receiving positive feedback."
                  />
                  <TipItem
                    icon={<Star className="text-blue-600" size={18} />}
                    title="Focus on Your Strengths"
                    description="Make a list of your top 5 strengths and achievements. Review this list before the interview to boost confidence."
                  />
                </div>
              </CardContent>
            </Card>

            {/* Anxiety Management Techniques */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="text-orange-600" size={20} />
                  Anxiety Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <TipItem
                    icon={<Clock className="text-blue-600" size={18} />}
                    title="Arrive Early"
                    description="Plan to arrive 10-15 minutes early. This gives you time to settle in, use the restroom, and calm your nerves."
                  />
                  <TipItem
                    icon={<Wind className="text-green-600" size={18} />}
                    title="Progressive Muscle Relaxation"
                    description="Tense and relax each muscle group for 5 seconds. Start from your toes and work up to your head. This reduces physical tension."
                  />
                  <TipItem
                    icon={<Brain className="text-purple-600" size={18} />}
                    title="Reframe Negative Thoughts"
                    description="Challenge negative thoughts. Instead of 'I'll mess up', think 'I'm prepared and will handle challenges as they come'."
                  />
                  <TipItem
                    icon={<Heart className="text-red-600" size={18} />}
                    title="Accept Imperfection"
                    description="Remember that no interview is perfect. It's okay to pause, ask for clarification, or take a moment to think."
                  />
                </div>
              </CardContent>
            </Card>

            {/* Pre-Interview Preparation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="text-green-600" size={20} />
                  Pre-Interview Checklist
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <ChecklistItem text="Research the company thoroughly" />
                  <ChecklistItem text="Review the job description and requirements" />
                  <ChecklistItem text="Prepare 3-5 questions to ask the interviewer" />
                  <ChecklistItem text="Practice common interview questions out loud" />
                  <ChecklistItem text="Prepare your STAR method examples" />
                  <ChecklistItem text="Test your technology (if virtual interview)" />
                  <ChecklistItem text="Plan your outfit the night before" />
                  <ChecklistItem text="Prepare copies of your resume" />
                  <ChecklistItem text="Get a good night's sleep (7-8 hours)" />
                  <ChecklistItem text="Eat a healthy meal before the interview" />
                  <ChecklistItem text="Review your notes and key talking points" />
                  <ChecklistItem text="Do a final confidence-building exercise" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Anxiety Relief Techniques */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="text-yellow-600" size={20} />
                Quick Anxiety Relief (During Interview)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">5-4-3-2-1 Grounding</h4>
                  <p className="text-sm text-gray-600">
                    Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste. This brings you back to the present moment.
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Box Breathing</h4>
                  <p className="text-sm text-gray-600">
                    Inhale for 4 counts, hold for 4, exhale for 4, hold for 4. Repeat 3-4 times. Works even during the interview.
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Positive Self-Talk</h4>
                  <p className="text-sm text-gray-600">
                    Silently remind yourself: "I've prepared for this", "I can handle this", "I'm doing my best". Be your own cheerleader.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Breathing Exercise Component
function BreathingExercise() {
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'inhale' | 'hold1' | 'exhale' | 'hold2'>('inhale');
  const [count, setCount] = useState(4);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        setCount(prev => {
          if (prev <= 1) {
            // Move to next phase
            if (phase === 'inhale') {
              setPhase('hold1');
              return 4;
            } else if (phase === 'hold1') {
              setPhase('exhale');
              return 4;
            } else if (phase === 'exhale') {
              setPhase('hold2');
              return 4;
            } else {
              setPhase('inhale');
              return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isActive, phase]);

  const reset = () => {
    setIsActive(false);
    setPhase('inhale');
    setCount(4);
  };

  const getPhaseText = () => {
    switch (phase) {
      case 'inhale': return 'Breathe In';
      case 'hold1': return 'Hold';
      case 'exhale': return 'Breathe Out';
      case 'hold2': return 'Hold';
    }
  };

  const getPhaseColor = () => {
    switch (phase) {
      case 'inhale': return 'bg-blue-500';
      case 'hold1': return 'bg-blue-400';
      case 'exhale': return 'bg-green-500';
      case 'hold2': return 'bg-green-400';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center">
        <div
          className={`w-32 h-32 rounded-full flex items-center justify-center text-white font-bold text-xl transition-all duration-1000 ${getPhaseColor()}`}
          style={{
            transform: isActive ? 'scale(1.2)' : 'scale(1)',
          }}
        >
          {count}
        </div>
      </div>
      <div className="text-center">
        <p className="text-lg font-semibold text-gray-900 mb-2">{getPhaseText()}</p>
        <p className="text-sm text-gray-600 mb-4">
          {phase === 'inhale' && 'Take a deep breath in through your nose'}
          {phase === 'hold1' && 'Hold your breath'}
          {phase === 'exhale' && 'Slowly exhale through your mouth'}
          {phase === 'hold2' && 'Hold before the next breath'}
        </p>
        <div className="flex gap-2 justify-center">
          {!isActive ? (
            <Button onClick={() => setIsActive(true)}>
              Start Exercise
            </Button>
          ) : (
            <Button onClick={reset} variant="destructive">
              Stop
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-gray-500 text-center">
        This is a 4-4-4-4 box breathing technique. Repeat for 3-5 cycles.
      </p>
    </div>
  );
}

// Tip Item Component
function TipItem({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3 p-3 border rounded-lg">
      <div className="shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1">
        <h4 className="font-semibold text-gray-900 text-sm mb-1">{title}</h4>
        <p className="text-xs text-gray-600">{description}</p>
      </div>
    </div>
  );
}

// Checklist Item Component
function ChecklistItem({ text }: { text: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer" onClick={() => setChecked(!checked)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={() => setChecked(!checked)}
        className="w-4 h-4"
      />
      <span className={`text-sm ${checked ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
        {text}
      </span>
    </div>
  );
}
