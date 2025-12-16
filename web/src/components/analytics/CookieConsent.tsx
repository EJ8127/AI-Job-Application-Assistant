/**
 * Cookie Consent Banner
 *
 * GDPR-compliant cookie consent banner for analytics tracking
 * Part of UC-146: Analytics Implementation and Tracking
 */

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { X, Cookie } from 'lucide-react';
import { setAnalyticsConsent, getAnalyticsConsent } from '@/lib/analytics';
import Link from 'next/link';

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user has already made a choice
    const hasConsent = localStorage.getItem('analytics_consent');
    if (hasConsent === null) {
      setShowBanner(true);
    }
    setIsLoading(false);
  }, []);

  const handleAccept = () => {
    setAnalyticsConsent(true);
    setShowBanner(false);
  };

  const handleDecline = () => {
    setAnalyticsConsent(false);
    setShowBanner(false);
  };

  const handleClose = () => {
    // If user closes without choosing, default to decline
    setAnalyticsConsent(false);
    setShowBanner(false);
  };

  if (isLoading || !showBanner) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 animate-in slide-in-from-bottom-5">
      <Card className="mx-auto max-w-4xl border-2 shadow-2xl">
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div className="mt-1">
                <Cookie className="h-6 w-6 text-[#3BAFBA]" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2">
                  We value your privacy
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  We use cookies and similar technologies to help personalize content,
                  tailor and measure analytics, and provide a better experience. By clicking
                  "Accept", you agree to allow us to use cookies for analytics purposes.
                  You can learn more in our{' '}
                  <Link href="/privacy-policy" className="text-[#3BAFBA] hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleAccept}
                    className="bg-[#3BAFBA] hover:bg-[#3BAFBA]/90"
                  >
                    Accept Analytics
                  </Button>
                  <Button
                    onClick={handleDecline}
                    variant="outline"
                  >
                    Decline
                  </Button>
                  <Button
                    onClick={() => {
                      handleAccept();
                      window.location.href = '/privacy-policy';
                    }}
                    variant="ghost"
                    className="text-sm"
                  >
                    Manage Preferences
                  </Button>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
