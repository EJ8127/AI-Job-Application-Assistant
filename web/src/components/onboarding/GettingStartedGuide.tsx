'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen,
  CheckCircle,
  Lightbulb,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getGettingStartedGuide, GettingStartedGuide as GuideType } from '@/lib/seedData.api';
import analytics from '@/lib/analytics';

export default function GettingStartedGuide() {
  const [loading, setLoading] = useState(true);
  const [guide, setGuide] = useState<GuideType | null>(null);
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadGuide();
  }, []);

  const loadGuide = async () => {
    setLoading(true);
    try {
      const data = await getGettingStartedGuide();
      setGuide(data);
      analytics.onboardingStarted();
    } catch (error) {
      setError('Failed to load getting started guide');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFAQ = (index: number) => {
    const isExpanding = expandedFAQ !== index;
    setExpandedFAQ(expandedFAQ === index ? null : index);
    if (isExpanding) {
      analytics.featureUsed('faq_viewed', { faq_index: index });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div>Loading guide...</div>
      </div>
    );
  }

  if (error || !guide) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-red-600">{error || 'Guide not found'}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">{guide.title}</h1>
        <p className="text-gray-600">
          Learn how to make the most of your job search platform
        </p>
      </div>

      {/* Guide Sections */}
      <div className="space-y-4">
        {guide.sections && Array.isArray(guide.sections) && guide.sections
          .sort((a, b) => a.order - b.order)
          .map((section, index) => (
            <Card key={index}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="bg-cyan-100 text-cyan-600 rounded-full w-8 h-8 flex items-center justify-center font-bold">
                    {section.order}
                  </div>
                  <CardTitle className="text-xl">{section.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none">
                  {section.content.split('\n\n').map((paragraph, pIndex) => {
                    // Check if it's a heading
                    if (paragraph.startsWith('**') && paragraph.endsWith('**')) {
                      return (
                        <p key={pIndex} className="font-semibold text-gray-900 mt-4 mb-2">
                          {paragraph.replace(/\*\*/g, '')}
                        </p>
                      );
                    }
                    // Check if it's a bullet list
                    if (paragraph.includes('\n- ')) {
                      const items = paragraph.split('\n- ').filter(Boolean);
                      return (
                        <ul key={pIndex} className="list-disc list-inside space-y-1 text-gray-700">
                          {items.map((item, iIndex) => (
                            <li key={iIndex}>{item.replace('- ', '')}</li>
                          ))}
                        </ul>
                      );
                    }
                    // Regular paragraph
                    return (
                      <p key={pIndex} className="text-gray-700 mb-4">
                        {paragraph}
                      </p>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      {/* Pro Tips */}
      {guide.tips && guide.tips.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              <CardTitle>Pro Tips</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.tips.map((tip, index) => (
                <div key={index} className="flex items-start gap-3 bg-yellow-50 p-4 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-gray-700">{tip}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* FAQs */}
      {guide.faqs && guide.faqs.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-blue-500" />
              <CardTitle>Frequently Asked Questions</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {guide.faqs.map((faq, index) => (
                <div key={index} className="border rounded-lg overflow-hidden">
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-medium text-left">{faq.question}</span>
                    {expandedFAQ === index ? (
                      <ChevronUp className="w-5 h-5 text-gray-500 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
                    )}
                  </button>
                  {expandedFAQ === index && (
                    <div className="px-4 pb-4 text-gray-700">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
