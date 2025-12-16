'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen,
  Lightbulb,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
} from 'lucide-react';
import { getInterviewQuestions, InterviewQuestionsBank, InterviewQuestion } from '@/lib/seedData.api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import analytics from '@/lib/analytics';

export default function InterviewPrep() {
  const [loading, setLoading] = useState(true);
  const [questionsBank, setQuestionsBank] = useState<InterviewQuestionsBank | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('behavioral');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showTips, setShowTips] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const data = await getInterviewQuestions();
      setQuestionsBank(data);
    } catch (error) {
      setError('Failed to load interview questions');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentQuestions = (): InterviewQuestion[] => {
    if (!questionsBank) return [];
    return questionsBank[selectedCategory as keyof InterviewQuestionsBank] || [];
  };

  const currentQuestions = getCurrentQuestions();
  const currentQuestion = currentQuestions[currentQuestionIndex];

  const handleNext = () => {
    if (currentQuestionIndex < currentQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setShowTips(false);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setShowTips(false);
    }
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setCurrentQuestionIndex(0);
    setShowTips(false);
    analytics.interviewQuestionViewed(category);
  };

  const handleRandomQuestion = () => {
    const randomIndex = Math.floor(Math.random() * currentQuestions.length);
    setCurrentQuestionIndex(randomIndex);
    setShowTips(false);
    analytics.featureUsed('interview_random_question', { category: selectedCategory });
  };

  const getCategoryLabel = (category: string): string => {
    const labels: Record<string, string> = {
      behavioral: 'Behavioral',
      technical: 'Technical',
      systemDesign: 'System Design',
      situational: 'Situational',
    };
    return labels[category] || category;
  };

  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      behavioral: 'bg-blue-100 text-blue-800',
      technical: 'bg-green-100 text-green-800',
      systemDesign: 'bg-purple-100 text-purple-800',
      situational: 'bg-yellow-100 text-yellow-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div>Loading interview questions...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={loadQuestions} className="bg-cyan-600 hover:bg-cyan-700">
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!questionsBank || !currentQuestion) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-gray-600">No interview questions available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Interview Preparation</h1>
        <p className="text-gray-600">
          Practice common interview questions and learn how to answer them effectively
        </p>
      </div>

      {/* Category Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Question Category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-center">
            <Select value={selectedCategory} onValueChange={handleCategoryChange}>
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="behavioral">Behavioral Questions</SelectItem>
                <SelectItem value="technical">Technical Questions</SelectItem>
                <SelectItem value="systemDesign">System Design</SelectItem>
                <SelectItem value="situational">Situational Questions</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={handleRandomQuestion}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Random Question
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-600" />
              <CardTitle>Question {currentQuestionIndex + 1} of {currentQuestions.length}</CardTitle>
            </div>
            <Badge className={getCategoryColor(selectedCategory)}>
              {getCategoryLabel(selectedCategory)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Question */}
          <div className="bg-gray-50 p-6 rounded-lg">
            <p className="text-lg font-medium">{currentQuestion.question}</p>
          </div>

          {/* Category Tag */}
          {currentQuestion.category && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Focus Area:</span>
              <Badge variant="outline">{currentQuestion.category}</Badge>
            </div>
          )}

          {/* Tips Toggle */}
          <div>
            <Button
              onClick={() => {
                const newShowTips = !showTips;
                setShowTips(newShowTips);
                if (newShowTips) {
                  analytics.featureUsed('interview_tips_viewed', {
                    category: selectedCategory,
                    question_index: currentQuestionIndex
                  });
                }
              }}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Lightbulb className="w-4 h-4" />
              {showTips ? 'Hide Tips' : 'Show Answer Tips'}
            </Button>
          </div>

          {/* Tips Content */}
          {showTips && (
            <div className="bg-cyan-50 border border-cyan-200 p-4 rounded-lg">
              <div className="flex items-start gap-2">
                <Lightbulb className="w-5 h-5 text-cyan-600 mt-0.5" />
                <div>
                  <p className="font-medium text-cyan-900 mb-2">Answer Tips:</p>
                  <p className="text-cyan-800">{currentQuestion.tips}</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
              variant="outline"
              className="flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <span className="text-sm text-gray-600">
              {currentQuestionIndex + 1} / {currentQuestions.length}
            </span>
            <Button
              onClick={handleNext}
              disabled={currentQuestionIndex === currentQuestions.length - 1}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {questionsBank && Object.entries(questionsBank).map(([category, questions]) => (
          <Card key={category}>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-cyan-600">{questions.length}</p>
                <p className="text-sm text-gray-600 mt-1">{getCategoryLabel(category)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
