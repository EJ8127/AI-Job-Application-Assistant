"use client";

import UpcomingDeadlines from "./jobs/UpComingDeadlines";
import Act3AnalyticsDashboard from "./jobs/Act3AnalyticsDashboard";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <UpcomingDeadlines />
      <Act3AnalyticsDashboard />
    </div>
  );
}
