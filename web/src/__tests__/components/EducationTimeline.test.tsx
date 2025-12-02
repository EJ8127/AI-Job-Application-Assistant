import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import EducationTimeline from '../../components/EducationTimeline';
import { getEducationsByUserId } from '../../lib/educationHistory.api';
import { useAuth } from '../../contexts/AuthContext';

jest.mock('../../lib/educationHistory.api');
jest.mock('../../contexts/AuthContext');

describe('EducationTimeline Component', () => {
  const mockUser = { uid: 'user123', email: 'test@example.com' };

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
  });

  it('should render education timeline title', () => {
    (getEducationsByUserId as jest.Mock).mockResolvedValue([]);

    render(<EducationTimeline />);

    expect(screen.getByText('Education Timeline')).toBeInTheDocument();
  });

  it('should display message when no education history', async () => {
    (getEducationsByUserId as jest.Mock).mockResolvedValue([]);

    render(<EducationTimeline />);

    await waitFor(() => {
      expect(screen.getByText('No education history found.')).toBeInTheDocument();
    });
  });

  it('should fetch and display education history', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'University of Example',
        degreeType: 'Bachelor of Science',
        fieldOfStudy: 'Computer Science',
        graduationDate: '2020-05-15',
        educationLevel: 'undergraduate',
        gpa: 3.8,
        showGpa: true,
      },
      {
        id: '2',
        institutionName: 'Tech College',
        degreeType: 'Associate Degree',
        fieldOfStudy: 'Software Engineering',
        graduationDate: '2018-06-01',
        educationLevel: 'associate',
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    render(<EducationTimeline />);

    await waitFor(() => {
      expect(screen.getByText('Bachelor of Science — University of Example')).toBeInTheDocument();
      expect(screen.getByText('Computer Science')).toBeInTheDocument();
      expect(screen.getByText(/Graduated.*5\/15\/2020/)).toBeInTheDocument();
      expect(screen.getByText('GPA: 3.8')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Associate Degree — Tech College')).toBeInTheDocument();
      expect(screen.getByText('Software Engineering')).toBeInTheDocument();
    });
  });

  it('should display "Currently Enrolled" for current education', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'Graduate University',
        degreeType: 'Master of Science',
        fieldOfStudy: 'Data Science',
        isCurrent: true,
        educationLevel: 'graduate',
        startDate: '2023-09-01',
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    render(<EducationTimeline />);

    await waitFor(() => {
      expect(screen.getByText('Currently Enrolled')).toBeInTheDocument();
    });
  });

  it('should display honors when available', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'Elite University',
        degreeType: 'Bachelor of Arts',
        fieldOfStudy: 'Economics',
        graduationDate: '2021-05-20',
        educationLevel: 'undergraduate',
        honors: 'Summa Cum Laude',
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    render(<EducationTimeline />);

    await waitFor(() => {
      expect(screen.getByText(/Honors:.*Summa Cum Laude/)).toBeInTheDocument();
    });
  });

  it('should not display GPA when showGpa is false', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'University',
        degreeType: 'Bachelor',
        fieldOfStudy: 'Math',
        graduationDate: '2020-05-15',
        educationLevel: 'undergraduate',
        gpa: 3.5,
        showGpa: false,
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    render(<EducationTimeline />);

    await waitFor(() => {
      expect(screen.queryByText('GPA: 3.5')).not.toBeInTheDocument();
    });
  });

  it('should sort educations by graduation date (most recent first)', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'Old University',
        degreeType: 'Bachelor',
        fieldOfStudy: 'History',
        graduationDate: '2015-05-15',
        educationLevel: 'undergraduate',
      },
      {
        id: '2',
        institutionName: 'New University',
        degreeType: 'Master',
        fieldOfStudy: 'Business',
        graduationDate: '2022-12-20',
        educationLevel: 'graduate',
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    render(<EducationTimeline />);

    await waitFor(() => {
      const degreeHeaders = screen.getAllByRole('heading', { level: 3 });
      expect(degreeHeaders[0]).toHaveTextContent('Master — New University');
      expect(degreeHeaders[1]).toHaveTextContent('Bachelor — Old University');
    });
  });

  it('should use startDate for sorting when graduationDate is not available', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'University A',
        degreeType: 'Bachelor',
        fieldOfStudy: 'Math',
        startDate: '2020-09-01',
        educationLevel: 'undergraduate',
      },
      {
        id: '2',
        institutionName: 'University B',
        degreeType: 'Master',
        fieldOfStudy: 'Physics',
        startDate: '2023-09-01',
        isCurrent: true,
        educationLevel: 'graduate',
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    render(<EducationTimeline />);

    await waitFor(() => {
      const degreeHeaders = screen.getAllByRole('heading', { level: 3 });
      expect(degreeHeaders[0]).toHaveTextContent('Master — University B');
    });
  });

  it('should apply green styling for current education', async () => {
    const mockEducations = [
      {
        id: '1',
        institutionName: 'Current Uni',
        degreeType: 'PhD',
        fieldOfStudy: 'Physics',
        isCurrent: true,
        educationLevel: 'doctorate',
      },
    ];

    (getEducationsByUserId as jest.Mock).mockResolvedValue(mockEducations);

    const { container } = render(<EducationTimeline />);

    await waitFor(() => {
      const greenCard = container.querySelector('.bg-green-50');
      expect(greenCard).toBeInTheDocument();
    });
  });

  it('should not fetch educations when user is not logged in', () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null });

    render(<EducationTimeline />);

    expect(getEducationsByUserId).not.toHaveBeenCalled();
  });

  it('should handle API errors gracefully', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    (getEducationsByUserId as jest.Mock).mockRejectedValue(new Error('API Error'));

    render(<EducationTimeline />);

    await waitFor(() => {
      expect(screen.getByText('No education history found.')).toBeInTheDocument();
    });

    consoleErrorSpy.mockRestore();
  });
});
