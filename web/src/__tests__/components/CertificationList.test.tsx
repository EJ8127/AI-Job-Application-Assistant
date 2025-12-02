import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CertificationList from '../../components/CertificationList';
import {
  getCertificationsByUserId,
  deleteCertification,
} from '../../lib/certification.api';
import { useAuth } from '../../contexts/AuthContext';

jest.mock('../../lib/certification.api');
jest.mock('../../contexts/AuthContext');
jest.mock('../../components/addCertificationForm', () => {
  return function MockAddCertificationForm({ onSuccess, onCancel }: any) {
    return (
      <div data-testid="add-certification-form">
        <button onClick={onSuccess}>Submit</button>
        {onCancel && <button onClick={onCancel}>Cancel</button>}
      </div>
    );
  };
});

describe('CertificationList Component', () => {
  const mockUser = { uid: 'user123', email: 'test@example.com' };

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    global.confirm = jest.fn(() => true);
  });

  it('should render certifications title', () => {
    (getCertificationsByUserId as jest.Mock).mockResolvedValue([]);

    render(<CertificationList />);

    expect(screen.getByText('Certifications')).toBeInTheDocument();
  });

  it('should display add certification form', () => {
    (getCertificationsByUserId as jest.Mock).mockResolvedValue([]);

    render(<CertificationList />);

    expect(screen.getByTestId('add-certification-form')).toBeInTheDocument();
  });

  it('should fetch and display certifications', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'AWS Certified Developer',
        issuingOrganization: 'Amazon Web Services',
        issueDate: '2023-01-15',
        doesNotExpire: false,
        expirationDate: '2026-01-15',
      },
      {
        id: '2',
        name: 'PMP',
        issuingOrganization: 'PMI',
        issueDate: '2022-06-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText(/AWS Certified Developer/)).toBeInTheDocument();
      expect(screen.getByText(/Amazon Web Services/)).toBeInTheDocument();
      expect(screen.getByText(/Issued.*1\/15\/2023/)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText(/PMP/)).toBeInTheDocument();
      expect(screen.getByText(/PMI/)).toBeInTheDocument();
      expect(screen.getByText('(Does not expire)')).toBeInTheDocument();
    });
  });

  it('should display "Active" status for valid certifications', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Valid Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: false,
        expirationDate: '2030-01-01',
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Active')).toBeInTheDocument();
    });
  });

  it('should display "Expired" status for expired certifications', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Expired Cert',
        issuingOrganization: 'Org',
        issueDate: '2020-01-01',
        doesNotExpire: false,
        expirationDate: '2021-01-01',
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Expired')).toBeInTheDocument();
    });
  });

  it('should display "Expiring soon" for certifications expiring within 30 days', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 15); // 15 days from now

    const mockCertifications = [
      {
        id: '1',
        name: 'Expiring Soon Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: false,
        expirationDate: futureDate.toISOString(),
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Expiring soon')).toBeInTheDocument();
    });
  });

  it('should handle delete certification', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Test Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);
    (deleteCertification as jest.Mock).mockResolvedValue({});

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Test Cert')).toBeInTheDocument();
    });

    const deleteButton = screen.getByText('Delete');
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(deleteCertification).toHaveBeenCalledWith('1');
    });
  });

  it('should not delete when user cancels confirmation', async () => {
    global.confirm = jest.fn(() => false);

    const mockCertifications = [
      {
        id: '1',
        name: 'Test Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Test Cert')).toBeInTheDocument();
    });

    const deleteButton = screen.getByText('Delete');
    fireEvent.click(deleteButton);

    expect(deleteCertification).not.toHaveBeenCalled();
  });

  it('should show edit form when Edit button is clicked', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Test Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Test Cert')).toBeInTheDocument();
    });

    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    await waitFor(() => {
      expect(screen.getByText('Edit Certification')).toBeInTheDocument();
    });
  });

  it('should hide edit form when cancel is clicked', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Test Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(screen.getByText('Test Cert')).toBeInTheDocument();
    });

    // Click Edit to show form
    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    await waitFor(() => {
      expect(screen.getByText('Edit Certification')).toBeInTheDocument();
    });

    // Click Cancel in edit form
    const cancelButtons = screen.getAllByText('Cancel');
    fireEvent.click(cancelButtons[0]);

    await waitFor(() => {
      expect(screen.queryByText('Edit Certification')).not.toBeInTheDocument();
    });
  });

  it('should sort certifications by issue date (most recent first)', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Old Cert',
        issuingOrganization: 'Org',
        issueDate: '2020-01-01',
        doesNotExpire: true,
      },
      {
        id: '2',
        name: 'New Cert',
        issuingOrganization: 'Org',
        issueDate: '2024-01-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      const certNames = screen.getAllByRole('heading', { level: 3 });
      expect(certNames[0]).toHaveTextContent('New Cert');
      expect(certNames[1]).toHaveTextContent('Old Cert');
    });
  });

  it('should apply red styling for expired certifications', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Expired Cert',
        issuingOrganization: 'Org',
        issueDate: '2020-01-01',
        doesNotExpire: false,
        expirationDate: '2021-01-01',
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    const { container } = render(<CertificationList />);

    await waitFor(() => {
      const redCard = container.querySelector('.border-red-500');
      expect(redCard).toBeInTheDocument();
    });
  });

  it('should apply yellow styling for certifications expiring soon', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 15);

    const mockCertifications = [
      {
        id: '1',
        name: 'Expiring Soon',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: false,
        expirationDate: futureDate.toISOString(),
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    const { container } = render(<CertificationList />);

    await waitFor(() => {
      const yellowCard = container.querySelector('.border-yellow-400');
      expect(yellowCard).toBeInTheDocument();
    });
  });

  it('should not fetch certifications when user is not logged in', () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null });

    render(<CertificationList />);

    expect(getCertificationsByUserId).not.toHaveBeenCalled();
  });

  it('should reload certifications after successful form submission', async () => {
    const mockCertifications = [
      {
        id: '1',
        name: 'Test Cert',
        issuingOrganization: 'Org',
        issueDate: '2023-01-01',
        doesNotExpire: true,
      },
    ];

    (getCertificationsByUserId as jest.Mock).mockResolvedValue(mockCertifications);

    render(<CertificationList />);

    await waitFor(() => {
      expect(getCertificationsByUserId).toHaveBeenCalledTimes(1);
    });

    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(getCertificationsByUserId).toHaveBeenCalledTimes(2);
    });
  });
});
