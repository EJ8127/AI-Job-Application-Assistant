import nodemailer from 'nodemailer';
import {
  sendAccountDeletionEmail,
  sendReferenceRequestEmail,
  verifyEmailConfig,
} from '../../services/email';

jest.mock('nodemailer');

describe('Email Service', () => {
  let mockTransporter: any;
  let mockSendMail: jest.Mock;
  let mockVerify: jest.Mock;
  let consoleLogSpy: jest.SpyInstance;
  let consoleWarnSpy: jest.SpyInstance;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockSendMail = jest.fn().mockResolvedValue({ messageId: '123' });
    mockVerify = jest.fn().mockResolvedValue(true);
    mockTransporter = {
      sendMail: mockSendMail,
      verify: mockVerify,
    };

    (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);

    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    // Set up environment variables
    process.env.EMAIL_HOST = 'smtp.example.com';
    process.env.EMAIL_PORT = '587';
    process.env.EMAIL_USER = 'test@example.com';
    process.env.EMAIL_PASSWORD = 'password';
    process.env.EMAIL_FROM = 'noreply@example.com';
  });

  afterEach(() => {
    jest.clearAllMocks();
    consoleLogSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  describe('sendAccountDeletionEmail', () => {
    it('should send account deletion email with default user name', async () => {
      await sendAccountDeletionEmail('user@example.com');

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'noreply@example.com',
          to: 'user@example.com',
          subject: 'Account Deletion Confirmation',
          html: expect.stringContaining('Hi User,'),
        })
      );

      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Account deletion email sent to user@example.com'
      );
    });

    it('should send account deletion email with custom user name', async () => {
      await sendAccountDeletionEmail('john@example.com', 'John Doe');

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'john@example.com',
          html: expect.stringContaining('Hi John Doe,'),
        })
      );
    });

    it('should include deletion details in email body', async () => {
      await sendAccountDeletionEmail('user@example.com', 'Test User');

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('permanently deleted');
      expect(callArgs.html).toContain('Your account and all personal data have been removed');
      expect(callArgs.html).toContain('All application history has been deleted');
      expect(callArgs.html).toContain('This action cannot be undone');
    });

    it('should handle email sending errors', async () => {
      const error = new Error('SMTP error');
      mockSendMail.mockRejectedValue(error);

      await expect(
        sendAccountDeletionEmail('user@example.com')
      ).rejects.toThrow('SMTP error');
    });
  });

  describe('sendReferenceRequestEmail', () => {
    it('should send reference request email with all details', async () => {
      const dueDate = new Date('2024-12-31');

      await sendReferenceRequestEmail(
        'reference@example.com',
        'Jane Doe',
        'John Smith',
        'john@example.com',
        'Software Engineer',
        'TechCorp',
        'Please provide a reference',
        'Resume and job description attached',
        ['Technical skills', 'Team collaboration', 'Leadership'],
        dueDate
      );

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'noreply@example.com',
          to: 'reference@example.com',
          replyTo: 'john@example.com',
          subject: 'Professional Reference Request from John Smith',
          html: expect.stringContaining('Hi Jane Doe,'),
        })
      );

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('Software Engineer');
      expect(callArgs.html).toContain('TechCorp');
      expect(callArgs.html).toContain('Please provide a reference');
      expect(callArgs.html).toContain('Resume and job description attached');
      expect(callArgs.html).toContain('Technical skills');
      expect(callArgs.html).toContain('Team collaboration');
      expect(callArgs.html).toContain('Leadership');
    });

    it('should send reference request without optional fields', async () => {
      await sendReferenceRequestEmail(
        'reference@example.com',
        'Jane Doe',
        'John Smith',
        'john@example.com'
      );

      expect(mockSendMail).toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Reference request email sent to reference@example.com'
      );
    });

    it('should skip sending when email is not configured', async () => {
      delete process.env.EMAIL_HOST;
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASSWORD;

      await sendReferenceRequestEmail(
        'reference@example.com',
        'Jane Doe',
        'John Smith',
        'john@example.com'
      );

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Email service not configured. Skipping email notification.'
      );
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('should format due date correctly', async () => {
      const dueDate = new Date('2024-12-25');

      await sendReferenceRequestEmail(
        'reference@example.com',
        'Jane Doe',
        'John Smith',
        'john@example.com',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        dueDate
      );

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('Due Date:');
      expect(callArgs.html).toContain('2024');
    });

    it('should include talking points as a list', async () => {
      await sendReferenceRequestEmail(
        'reference@example.com',
        'Jane Doe',
        'John Smith',
        'john@example.com',
        undefined,
        undefined,
        undefined,
        undefined,
        ['Point 1', 'Point 2', 'Point 3']
      );

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('Suggested Talking Points:');
      expect(callArgs.html).toContain('<li>Point 1</li>');
      expect(callArgs.html).toContain('<li>Point 2</li>');
      expect(callArgs.html).toContain('<li>Point 3</li>');
    });

    it('should handle email sending errors', async () => {
      const error = new Error('SMTP connection failed');
      mockSendMail.mockRejectedValue(error);

      await expect(
        sendReferenceRequestEmail(
          'reference@example.com',
          'Jane Doe',
          'John Smith',
          'john@example.com'
        )
      ).rejects.toThrow('SMTP connection failed');
    });
  });

  describe('verifyEmailConfig', () => {
    it('should return true when email configuration is valid', async () => {
      mockVerify.mockResolvedValue(true);

      const result = await verifyEmailConfig();

      expect(result).toBe(true);
      expect(mockVerify).toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Email server is ready');
    });

    it('should return false when email configuration is invalid', async () => {
      const error = new Error('Invalid credentials');
      mockVerify.mockRejectedValue(error);

      const result = await verifyEmailConfig();

      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ Email server error:',
        error
      );
    });

    it('should handle connection timeout errors', async () => {
      const timeoutError = new Error('Connection timeout');
      mockVerify.mockRejectedValue(timeoutError);

      const result = await verifyEmailConfig();

      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ Email server error:',
        timeoutError
      );
    });
  });
});
