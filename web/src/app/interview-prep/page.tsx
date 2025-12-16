import InterviewPrep from '@/components/interview/InterviewPrep';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

// Make this page dynamic to support useSearchParams
export const dynamic = 'force-dynamic';

export default function InterviewPrepPage() {
  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-6">
        <Button variant="ghost" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Link>
        </Button>
      </div>
      <InterviewPrep />
    </div>
  );
}
