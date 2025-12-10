"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/emails">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Privacy Policy</CardTitle>
          <p className="text-sm text-muted-foreground">Last updated: December 2024</p>
        </CardHeader>
        <CardContent className="prose prose-sm max-w-none space-y-6">
          <section>
            <h2 className="text-lg font-semibold mb-2">Introduction</h2>
            <p className="text-muted-foreground">
              JobBuddy ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains
              how we collect, use, disclose, and safeguard your information when you use our job application
              tracking service, including our Gmail integration feature.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Information We Collect</h2>
            <h3 className="text-md font-medium mt-4 mb-2">Account Information</h3>
            <p className="text-muted-foreground">
              When you create an account, we collect your name, email address, and authentication credentials.
            </p>

            <h3 className="text-md font-medium mt-4 mb-2">Gmail Integration Data</h3>
            <p className="text-muted-foreground">
              When you connect your Gmail account, we request read-only access to your emails. We only scan for
              job-related emails containing specific keywords such as "interview", "application", "job offer",
              "recruiter", etc. We collect and store:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1">
              <li>Email subject lines</li>
              <li>Sender information (name and email address)</li>
              <li>Email content preview (for job-related emails only)</li>
              <li>Email timestamps</li>
              <li>Gmail message IDs (for tracking purposes)</li>
            </ul>
            <p className="text-muted-foreground mt-2">
              <strong>We do not:</strong>
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1">
              <li>Read or store emails unrelated to job applications</li>
              <li>Send emails on your behalf</li>
              <li>Modify or delete your emails</li>
              <li>Share your email content with third parties</li>
              <li>Use your email content for advertising purposes</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">How We Use Your Information</h2>
            <p className="text-muted-foreground">We use the information we collect to:</p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1">
              <li>Track and organize your job applications</li>
              <li>Identify job-related communications in your inbox</li>
              <li>Suggest status updates for your job applications based on email content</li>
              <li>Link emails to specific job opportunities you're tracking</li>
              <li>Provide analytics and insights about your job search</li>
              <li>Improve our services and develop new features</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Data Storage and Security</h2>
            <p className="text-muted-foreground">
              Your data is stored securely using industry-standard encryption. Gmail OAuth tokens are stored
              encrypted and are only used to access your email on your behalf. We implement appropriate
              technical and organizational measures to protect your personal information against unauthorized
              access, alteration, disclosure, or destruction.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Data Retention</h2>
            <p className="text-muted-foreground">
              We retain your email tracking data for as long as your account is active or as needed to provide
              you services. You can delete your tracked emails at any time through the application. When you
              disconnect your Gmail account, we revoke our access tokens and stop scanning your inbox.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Your Rights and Choices</h2>
            <p className="text-muted-foreground">You have the right to:</p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1">
              <li><strong>Disconnect:</strong> Revoke Gmail access at any time through the Email Tracking settings</li>
              <li><strong>Delete:</strong> Remove tracked emails from our system</li>
              <li><strong>Control:</strong> Adjust scanning frequency or disable automatic scanning</li>
              <li><strong>Export:</strong> Request a copy of your stored data</li>
              <li><strong>Account Deletion:</strong> Request complete deletion of your account and associated data</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Third-Party Services</h2>
            <p className="text-muted-foreground">
              Our Gmail integration uses Google's OAuth 2.0 protocol. When you connect your Gmail account,
              you're also subject to Google's Privacy Policy. We use AI services to analyze email content
              for classification purposes only. No personally identifiable information is shared with AI
              providers beyond what's necessary for email classification.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Changes to This Policy</h2>
            <p className="text-muted-foreground">
              We may update this Privacy Policy from time to time. We will notify you of any changes by
              posting the new Privacy Policy on this page and updating the "Last updated" date.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Contact Us</h2>
            <p className="text-muted-foreground">
              If you have any questions about this Privacy Policy or our data practices, please contact us
              at privacy@jobbuddy.app.
            </p>
          </section>

          <section className="border-t pt-6 mt-6">
            <h2 className="text-lg font-semibold mb-2">Google API Services User Data Policy</h2>
            <p className="text-muted-foreground">
              JobBuddy's use and transfer to any other app of information received from Google APIs will
              adhere to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
