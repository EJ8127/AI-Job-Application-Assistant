"use client";

import UpcomingDeadlines from "./jobs/UpComingDeadlines";
import ScheduledSubmissionReminders from "./jobs/ScheduledSubmissionReminders";
import Act3AnalyticsDashboard from "./jobs/Act3AnalyticsDashboard";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <ScheduledSubmissionReminders />
      <UpcomingDeadlines />
      <Act3AnalyticsDashboard />
    </div>
  );
}
