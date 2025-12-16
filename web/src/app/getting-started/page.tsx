'use client';

import GettingStartedGuide from '@/components/onboarding/GettingStartedGuide';
import { SideBar } from '@/components/app-sidebar';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

export default function GettingStartedPage() {
  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto py-6 px-4">
          <GettingStartedGuide />
        </div>
      </main>
    </SidebarProvider>
  );
}
