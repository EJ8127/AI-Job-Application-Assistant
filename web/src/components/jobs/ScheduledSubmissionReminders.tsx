"use client";

import { useAuth } from "@/lib/firebase/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { ScheduledApplication } from '@/types/scheduling.types';
import { useEffect, useMemo, useState } from "react";
import { getScheduledApplications } from "@/lib/scheduling.api";
import { Calendar, Clock, AlertCircle } from "lucide-react";

export default function ScheduledSubmissionReminders() {
  const { user } = useAuth();
  const [scheduledApps, setScheduledApps] = useState<ScheduledApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadScheduledApps = async () => {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await getScheduledApplications({ status: 'pending' });
        setScheduledApps(data);
      } catch (error) {
        console.error('Failed to load scheduled applications:', error);
      } finally {
        setLoading(false);
      }
    };

    loadScheduledApps();
  }, [user]);

  const scheduledAppsByDate = useMemo(() => {
    const map = new Map<string, ScheduledApplication[]>();
    scheduledApps.forEach(app => {
      if (app.scheduledTime) {
        const dateKey = new Date(app.scheduledTime).toISOString().split('T')[0];
        if (!map.has(dateKey)) {
          map.set(dateKey, []);
        }
        map.get(dateKey)!.push(app);
      }
    });
    return map;
  }, [scheduledApps]);

  const getScheduleUrgency = (dateStr: string) => {
    const scheduledDate = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysUntil = Math.ceil((scheduledDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntil <= 0) return 'today'; // Today or overdue
    if (daysUntil <= 3) return 'soon';
    return 'normal';
  };

  const urgencyStyles = {
    today: 'p-4 border-2 border-red-200 bg-red-50 rounded-lg',
    soon: 'p-4 border-2 border-yellow-200 bg-yellow-50 rounded-lg',
    normal: 'p-4 border border-blue-200 rounded-lg'
  };

  const headerStyles = {
    today: 'font-semibold text-red-700 mb-2 flex items-center gap-2',
    soon: 'font-semibold text-yellow-700 mb-2 flex items-center gap-2',
    normal: 'font-semibold text-blue-700 mb-2 flex items-center gap-2'
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (scheduledApps.length === 0) {
    return null; // Don't show the card if there are no scheduled applications
  }

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Scheduled Application Submissions (Next 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Array.from(scheduledAppsByDate.entries())
              .filter(([date]) => {
                const scheduledDate = new Date(date);
                const today = new Date();
                const thirtyDaysFromNow = new Date();
                thirtyDaysFromNow.setDate(today.getDate() + 30);
                return scheduledDate >= today && scheduledDate <= thirtyDaysFromNow;
              })
              .sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime())
              .map(([date, apps]) => {
                const urgency = getScheduleUrgency(date);
                return (
                  <div key={date} className={urgencyStyles[urgency]}>
                    <div className={headerStyles[urgency]}>
                      <Calendar size={16} />
                      {new Date(date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                      <span className="text-sm font-normal text-gray-500">
                        ({Math.ceil((new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days)
                      </span>
                      {urgency === 'today' && (
                        <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full flex items-center gap-1">
                          <AlertCircle size={12} />
                          Submit Today
                        </span>
                      )}
                      {urgency === 'soon' && (
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full flex items-center gap-1">
                          <Clock size={12} />
                          Scheduled Soon
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 ml-6">
                      {apps.map(app => (
                        <div key={app.id} className="text-sm">
                          <span className="font-medium">{app.job?.title}</span>
                          <span className="text-gray-500"> at {app.job?.company}</span>
                          {app.lastQualityScore && (
                            <span className={`ml-2 text-xs ${app.lastQualityScore >= 70 ? 'text-green-600' : 'text-red-600'}`}>
                              (Score: {app.lastQualityScore}/100)
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
