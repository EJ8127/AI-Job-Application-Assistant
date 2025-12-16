'use client';

import InterviewPrep from '@/components/interview/InterviewPrep';
import { SideBar } from '@/components/app-sidebar';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

export default function InterviewPrepPage() {
  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto py-6 px-4">
          <InterviewPrep />
        </div>
      </main>
    </SidebarProvider>
  );
}
