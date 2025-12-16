'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { FileText } from 'lucide-react';
import { LegalDocument as LegalDocType } from '@/lib/seedData.api';

interface LegalDocumentProps {
  title: string;
  fetchDocument: () => Promise<LegalDocType>;
}

export default function LegalDocument({ title, fetchDocument }: LegalDocumentProps) {
  const [loading, setLoading] = useState(true);
  const [document, setDocument] = useState<LegalDocType | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDocument();
  }, []);

  const loadDocument = async () => {
    setLoading(true);
    try {
      const data = await fetchDocument();
      setDocument(data);
    } catch (error) {
      setError('Failed to load document');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div>Loading {title}...</div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-red-600">{error || 'Document not found'}</p>
        </CardContent>
      </Card>
    );
  }

  // Convert markdown-style content to HTML-ish rendering
  const renderContent = (content: string) => {
    const lines = content.split('\n');
    const elements: React.ReactElement[] = [];
    let listItems: string[] = [];

    lines.forEach((line, index) => {
      // Heading 1
      if (line.startsWith('# ')) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${index}`} className="list-disc list-inside space-y-2 mb-6 ml-4">
              {listItems.map((item, i) => (
                <li key={i} className="text-gray-700">{item}</li>
              ))}
            </ul>
          );
          listItems = [];
        }
        elements.push(
          <h1 key={index} className="text-3xl font-bold mb-6 mt-8">
            {line.replace('# ', '')}
          </h1>
        );
      }
      // Heading 2
      else if (line.startsWith('## ')) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${index}`} className="list-disc list-inside space-y-2 mb-6 ml-4">
              {listItems.map((item, i) => (
                <li key={i} className="text-gray-700">{item}</li>
              ))}
            </ul>
          );
          listItems = [];
        }
        elements.push(
          <h2 key={index} className="text-2xl font-semibold mb-4 mt-6">
            {line.replace('## ', '')}
          </h2>
        );
      }
      // Heading 3
      else if (line.startsWith('### ')) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${index}`} className="list-disc list-inside space-y-2 mb-6 ml-4">
              {listItems.map((item, i) => (
                <li key={i} className="text-gray-700">{item}</li>
              ))}
            </ul>
          );
          listItems = [];
        }
        elements.push(
          <h3 key={index} className="text-xl font-semibold mb-3 mt-4">
            {line.replace('### ', '')}
          </h3>
        );
      }
      // List item
      else if (line.startsWith('- ')) {
        listItems.push(line.replace('- ', ''));
      }
      // Bold text
      else if (line.startsWith('**') && line.endsWith('**')) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${index}`} className="list-disc list-inside space-y-2 mb-6 ml-4">
              {listItems.map((item, i) => (
                <li key={i} className="text-gray-700">{item}</li>
              ))}
            </ul>
          );
          listItems = [];
        }
        elements.push(
          <p key={index} className="font-semibold text-gray-900 mb-3">
            {line.replace(/\*\*/g, '')}
          </p>
        );
      }
      // Empty line
      else if (line.trim() === '') {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${index}`} className="list-disc list-inside space-y-2 mb-6 ml-4">
              {listItems.map((item, i) => (
                <li key={i} className="text-gray-700">{item}</li>
              ))}
            </ul>
          );
          listItems = [];
        }
      }
      // Regular paragraph
      else if (line.trim()) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${index}`} className="list-disc list-inside space-y-2 mb-6 ml-4">
              {listItems.map((item, i) => (
                <li key={i} className="text-gray-700">{item}</li>
              ))}
            </ul>
          );
          listItems = [];
        }
        elements.push(
          <p key={index} className="text-gray-700 mb-4 leading-relaxed">
            {line}
          </p>
        );
      }
    });

    // Add any remaining list items
    if (listItems.length > 0) {
      elements.push(
        <ul key="list-final" className="list-disc list-inside space-y-2 mb-6 ml-4">
          {listItems.map((item, i) => (
            <li key={i} className="text-gray-700">{item}</li>
          ))}
        </ul>
      );
    }

    return elements;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <FileText className="w-8 h-8 text-cyan-600" />
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-sm text-gray-600 mt-1">
            Last Updated: {new Date(document.lastUpdated).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Content */}
      <Card>
        <CardContent className="pt-6 prose max-w-none">
          {renderContent(document.content)}
        </CardContent>
      </Card>
    </div>
  );
}
