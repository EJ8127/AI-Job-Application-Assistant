import React from 'react';
import { render, screen } from '@testing-library/react';
import Dashboard from '../../components/Dashboard';

jest.mock('../../components/jobs/UpComingDeadlines', () => {
  return function MockUpcomingDeadlines() {
    return <div data-testid="upcoming-deadlines">Upcoming Deadlines Component</div>;
  };
});

jest.mock('../../components/jobs/Act3AnalyticsDashboard', () => {
  return function MockAct3AnalyticsDashboard() {
    return <div data-testid="analytics-dashboard">Analytics Dashboard Component</div>;
  };
});

describe('Dashboard Component', () => {
  it('should render both UpcomingDeadlines and Act3AnalyticsDashboard components', () => {
    render(<Dashboard />);

    expect(screen.getByTestId('upcoming-deadlines')).toBeInTheDocument();
    expect(screen.getByTestId('analytics-dashboard')).toBeInTheDocument();
  });

  it('should render components in correct order', () => {
    const { container } = render(<Dashboard />);

    const components = container.querySelectorAll('[data-testid]');
    expect(components[0]).toHaveAttribute('data-testid', 'upcoming-deadlines');
    expect(components[1]).toHaveAttribute('data-testid', 'analytics-dashboard');
  });

  it('should apply space-y-6 className for spacing', () => {
    const { container } = render(<Dashboard />);

    const mainDiv = container.querySelector('.space-y-6');
    expect(mainDiv).toBeInTheDocument();
  });
});
