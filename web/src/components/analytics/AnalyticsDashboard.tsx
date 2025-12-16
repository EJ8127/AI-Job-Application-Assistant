/**
 * Analytics Dashboard
 *
 * Display analytics settings and privacy controls
 * Part of UC-146: Analytics Implementation and Tracking
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  BarChart3,
  Eye,
  EyeOff,
  Activity,
  Users,
  TrendingUp,
  CheckCircle,
  XCircle,
  Info,
  Shield,
  Cookie,
  Settings,
} from 'lucide-react';
import { getAnalyticsConsent, setAnalyticsConsent } from '@/lib/analytics';
import Link from 'next/link';

export default function AnalyticsDashboard() {
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setConsent(getAnalyticsConsent());
    setLoading(false);
  }, []);

  const handleConsentChange = (newConsent: boolean) => {
    setAnalyticsConsent(newConsent);
    setConsent(newConsent);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div>Loading analytics settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Analytics & Privacy</h1>
        <p className="text-gray-600">
          Manage your analytics preferences and understand how we track usage
        </p>
      </div>

      {/* Privacy Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-6 w-6 text-[#3BAFBA]" />
              <div>
                <CardTitle>Analytics Status</CardTitle>
                <CardDescription>Your current analytics preferences</CardDescription>
              </div>
            </div>
            <Badge
              variant={consent ? 'default' : 'secondary'}
              className={consent ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
            >
              {consent ? (
                <>
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Enabled
                </>
              ) : (
                <>
                  <XCircle className="h-3 w-3 mr-1" />
                  Disabled
                </>
              )}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex-1">
              <h3 className="font-medium mb-1 flex items-center gap-2">
                <Cookie className="h-4 w-4" />
                Allow Analytics Tracking
              </h3>
              <p className="text-sm text-gray-600">
                Help us improve JobBuddy by sharing anonymous usage data
              </p>
            </div>
            <Switch
              checked={consent}
              onCheckedChange={handleConsentChange}
              className="data-[state=checked]:bg-[#3BAFBA]"
            />
          </div>

          {consent ? (
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-green-900 mb-1">Analytics Enabled</p>
                  <p className="text-sm text-green-800">
                    Thank you for helping us improve JobBuddy! Your usage data helps us understand
                    which features are most valuable and where we can make improvements.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-gray-600 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900 mb-1">Analytics Disabled</p>
                  <p className="text-sm text-gray-800">
                    Analytics tracking is currently disabled. We respect your privacy choice.
                    You can enable it anytime to help us improve the platform.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* What We Track */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            What We Track
          </CardTitle>
          <CardDescription>
            Here's what data we collect when analytics is enabled
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Eye className="h-5 w-5 text-[#3BAFBA] mt-0.5" />
              <div>
                <h4 className="font-medium mb-1">Feature Usage</h4>
                <p className="text-sm text-gray-600">
                  Which features you use most (jobs, resumes, contacts, etc.)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <BarChart3 className="h-5 w-5 text-[#3BAFBA] mt-0.5" />
              <div>
                <h4 className="font-medium mb-1">Page Views</h4>
                <p className="text-sm text-gray-600">
                  Which pages you visit to understand navigation patterns
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Users className="h-5 w-5 text-[#3BAFBA] mt-0.5" />
              <div>
                <h4 className="font-medium mb-1">User Actions</h4>
                <p className="text-sm text-gray-600">
                  Button clicks and interactions (job saves, resume downloads, etc.)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <TrendingUp className="h-5 w-5 text-[#3BAFBA] mt-0.5" />
              <div>
                <h4 className="font-medium mb-1">Performance Metrics</h4>
                <p className="text-sm text-gray-600">
                  How long actions take to help us optimize speed
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* What We DON'T Track */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <EyeOff className="h-5 w-5" />
            What We DON'T Track
          </CardTitle>
          <CardDescription>
            Your privacy is important to us. We never collect:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              'Personal information (names, addresses, phone numbers)',
              'Resume or cover letter content',
              'Private contact details',
              'Job application materials',
              'Email content or messages',
              'Passwords or authentication tokens',
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-2 p-2 border-l-2 border-red-300 bg-red-50">
                <XCircle className="h-4 w-4 text-red-600" />
                <span className="text-sm text-red-900">{item}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Privacy Policy */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Additional Resources
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <h4 className="font-medium">Privacy Policy</h4>
              <p className="text-sm text-gray-600">
                Read our full privacy policy to understand data handling
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/privacy-policy">View Policy</Link>
            </Button>
          </div>

          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <h4 className="font-medium">Terms of Service</h4>
              <p className="text-sm text-gray-600">
                Review our terms of service and user agreement
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/terms-of-service">View Terms</Link>
            </Button>
          </div>

          {process.env.NEXT_PUBLIC_POSTHOG_KEY && (
            <div className="flex items-center justify-between p-3 border rounded-lg bg-[#3BAFBA]/5">
              <div>
                <h4 className="font-medium">PostHog Analytics</h4>
                <p className="text-sm text-gray-600">
                  Powered by PostHog - privacy-first product analytics
                </p>
              </div>
              <Button asChild variant="outline">
                <a href="https://posthog.com" target="_blank" rel="noopener noreferrer">
                  Learn More
                </a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
