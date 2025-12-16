'use client';

import TermsOfService from '@/components/legal/TermsOfService';
import { SideBar } from '@/components/app-sidebar';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

export default function TermsOfServicePage() {
  return (
    <SidebarProvider>
      <SideBar />
      <main className="w-full">
        <SidebarTrigger />
        <div className="container mx-auto py-6 px-4">
          <TermsOfService />
        </div>
      </main>
    </SidebarProvider>
  );
}
