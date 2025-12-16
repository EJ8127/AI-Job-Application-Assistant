'use client';
import { Home, FileText, Briefcase, Calendar, Bookmark, Mail, Users, Network, Linkedin, MessageSquare, ChartArea, DollarSign, UsersRound, Settings, ListChecks, Share2, GraduationCap, UserCheck, Inbox, FolderOpen, Library, TrendingUp, ChevronRight, BookOpen, HelpCircle, BarChart3 } from "lucide-react"
import { useAuth } from '@/contexts/AuthContext';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import UserFooter from './sidebar-footer';
import Link from 'next/link';
import { useState } from 'react';

export function SideBar() {
  const { user } = useAuth();
  const [documentsOpen, setDocumentsOpen] = useState(true);

  // Personal workspace items (excluding Documents which is now a submenu)
  const personalItems = [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: Home,
    },
    {
      title: 'Getting Started',
      url: '/getting-started',
      icon: BookOpen,
    },
    {
      title: 'Interview Prep',
      url: '/interview-prep',
      icon: HelpCircle,
    },
    {
      title: 'Salary Negotiation',
      url: `/salary-negotiation`,
      icon: DollarSign,
    },
    {
      title: "Jobs",
      url: `/jobs/${user?.uid}`,
      icon: Briefcase,
    },
    {
      title: "Calendar",
      url: `/calender/${user?.uid}`,
      icon: Calendar,
    },
    {
      title: 'Job Status Tracker',
      url: `/job-status-tracker/${user?.uid}`,
      icon: Bookmark,
    },
    {
      title: 'Contacts',
      url: '/dashboard/contacts',
      icon: Users,
    },
    {
      title: 'References',
      url: '/dashboard/references',
      icon: UserCheck,
    },
    {
      title: 'Networking Events',
      url: '/dashboard/networking',
      icon: Network,
    },
    {
      title: 'Informational Interviews',
      url: '/dashboard/informational-interviews',
      icon: MessageSquare,
    },
    {
      title: 'LinkedIn Tools',
      url: '/dashboard/linkedin',
      icon: Linkedin,
    },
    {
      title: 'Email Tracking',
      url: '/dashboard/emails',
      icon: Inbox,
    }
  ];

  // Documents submenu items
  const documentItems = [
    {
      title: 'Resumes',
      url: '/dashboard/resumes',
      icon: FileText,
    },
    {
      title: 'Cover Letters',
      url: '/cover-letters',
      icon: Mail,
    },
    {
      title: 'Library',
      url: '/dashboard/documents/library',
      icon: Library,
    },
    {
      title: 'Performance',
      url: '/dashboard/documents/performance',
      icon: TrendingUp,
    },
  ];

  // Team collaboration items
  const teamItems = [
    {
      title: 'Team Dashboard',
      url: '/teams/dashboard',
      icon: Home,
      description: 'Team overview & metrics'
    },
    {
      title: 'Team Members',
      url: '/teams/members',
      icon: Users,
      description: 'Manage team members'
    },
    {
      title: 'Shared Jobs',
      url: '/teams/shared-jobs',
      icon: Share2,
      description: 'Collaborate on opportunities'
    },
    {
      title: 'Team Tasks',
      url: '/teams/tasks',
      icon: ListChecks,
      description: 'Task management'
    },
    {
      title: 'Mentor Dashboard',
      url: '/teams/mentor',
      icon: GraduationCap,
      description: 'Guide & support mentees'
    },
    {
      title: 'Team Analytics',
      url: '/teams/analytics',
      icon: ChartArea,
      description: 'Performance & insights'
    },
    {
      title: 'Team Settings',
      url: '/teams/settings',
      icon: Settings,
      description: 'Settings & billing'
    },
  ];

  return (
    <Sidebar>
      <SidebarHeader>
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-slate-800 hover:opacity-80 transition-opacity"
        >
          <img
            src="/Logo/favicon-32x32.png"
            alt="JobBuddy"
            className="h-7 w-auto"
          />
          JobBuddy
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {/* Personal Workspace */}
        <SidebarGroup>
          <SidebarGroupLabel>Personal Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Regular items before Documents */}
              {personalItems.slice(0, 6).map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              {/* Documents Submenu */}
              <Collapsible open={documentsOpen} onOpenChange={setDocumentsOpen} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton>
                      <FolderOpen />
                      <span>Documents</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {documentItems.map((item) => (
                        <SidebarMenuSubItem key={item.title}>
                          <SidebarMenuSubButton asChild>
                            <Link href={item.url}>
                              <item.icon className="h-4 w-4" />
                              <span>{item.title}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

              {/* Remaining items after Documents */}
              {personalItems.slice(6).map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Team Collaboration */}
        <SidebarGroup>
          <SidebarGroupLabel>Team Collaboration</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {teamItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarSeparator />

        {/* Help & Legal */}
        <SidebarGroup>
          <SidebarGroupLabel>Help & Legal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link href="/analytics" className="text-xs">
                    <BarChart3 className="h-3 w-3" />
                    <span>Analytics & Privacy</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link href="/terms-of-service" className="text-xs">
                    <FileText className="h-3 w-3" />
                    <span>Terms of Service</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link href="/privacy-policy" className="text-xs">
                    <FileText className="h-3 w-3" />
                    <span>Privacy Policy</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="bg-gradient-to-t from-[#3BAFBA] to-[#E0F7F7] p-3">
        <UserFooter />
      </SidebarFooter>
    </Sidebar>
  );
}