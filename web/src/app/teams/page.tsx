
import { redirect } from 'next/navigation';

export default async function TeamsMainPage() {
  // Check if user has a team (you'll need to implement this)
  // For now, always redirect to dashboard
  // The dashboard will handle redirecting to create if no team exists
  
  redirect('/teams/dashboard');
}