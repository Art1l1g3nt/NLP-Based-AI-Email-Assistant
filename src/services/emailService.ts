interface EmailCredentials {
  email: string;
  password: string;
  provider: 'gmail' | 'outlook' | 'yahoo';
}

interface EmailMessage {
  id: string;
  subject: string;
  sender: string;
  body: string;
  timestamp: Date;
  isRead: boolean;
  hasAttachments: boolean;
}

interface EmailProvider {
  imap: {
    host: string;
    port: number;
    secure: boolean;
  };
  smtp: {
    host: string;
    port: number;
    secure: boolean;
  };
}

const EMAIL_PROVIDERS: Record<string, EmailProvider> = {
  gmail: {
    imap: { host: 'imap.gmail.com', port: 993, secure: true },
    smtp: { host: 'smtp.gmail.com', port: 587, secure: false }
  },
  outlook: {
    imap: { host: 'outlook.office365.com', port: 993, secure: true },
    smtp: { host: 'smtp-mail.outlook.com', port: 587, secure: false }
  },
  yahoo: {
    imap: { host: 'imap.mail.yahoo.com', port: 993, secure: true },
    smtp: { host: 'smtp.mail.yahoo.com', port: 587, secure: false }
  }
};

class EmailService {
  private credentials: EmailCredentials | null = null;
  private isConnected = false;

  constructor() {
    try {
      const stored = localStorage.getItem('email_credentials');
      if (stored) {
        const parsed = JSON.parse(stored) as { email: string; provider: 'gmail' | 'outlook' | 'yahoo' };
        this.credentials = { email: parsed.email, provider: parsed.provider, password: '' };
      }
    } catch {}
  }

  setCredentials(credentials: EmailCredentials) {
    this.credentials = credentials;
    localStorage.setItem('email_credentials', JSON.stringify({
      email: credentials.email,
      provider: credentials.provider
      // Note: In production, never store passwords in localStorage
      // This should use secure backend storage
    }));
  }

  getStoredCredentials(): Partial<EmailCredentials> | null {
    const stored = localStorage.getItem('email_credentials');
    return stored ? JSON.parse(stored) : null;
  }

  isConfigured(): boolean {
    return !!this.credentials?.email && !!this.credentials?.provider;
  }

  async testConnection(): Promise<boolean> {
    if (!this.credentials) {
      throw new Error('Email credentials not set');
    }

    // For now, simulate connection test
    // In production, this would use actual IMAP connection
    return new Promise((resolve) => {
      setTimeout(() => {
        this.isConnected = true;
        resolve(true);
      }, 1000);
    });
  }

  async fetchEmails(limit: number = 10): Promise<EmailMessage[]> {
    if (!this.isConnected) {
      await this.testConnection();
    }

    // Mock implementation - in production would use IMAP
    return [
      {
        id: '1',
        subject: 'Welcome to our service',
        sender: 'no-reply@service.com',
        body: 'Thank you for signing up for our service. We are excited to have you on board!',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
        isRead: false,
        hasAttachments: false
      },
      {
        id: '2', 
        subject: 'Meeting reminder',
        sender: 'team@company.com',
        body: 'This is a reminder about our team meeting tomorrow at 10 AM.',
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
        isRead: true,
        hasAttachments: false
      }
    ];
  }

  async sendEmail(to: string, subject: string, body: string): Promise<boolean> {
    if (!this.isConnected) {
      throw new Error('Email service not connected');
    }

    // Mock implementation - in production would use SMTP
    console.log('Sending email:', { to, subject, body });
    return new Promise((resolve) => {
      setTimeout(() => resolve(true), 1000);
    });
  }

  async fetchPastEmails(days: number = 30): Promise<EmailMessage[]> {
    if (!this.isConnected) {
      await this.testConnection();
    }

    // Mock past emails for tone learning
    return [
      {
        id: 'past1',
        subject: 'Re: Project Update',
        sender: this.credentials?.email || 'me@example.com',
        body: 'Thanks for the update! I appreciate the detailed breakdown. Looking forward to seeing the final results.',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        isRead: true,
        hasAttachments: false
      },
      {
        id: 'past2',
        subject: 'Re: Committee Invitation',
        sender: this.credentials?.email || 'me@example.com', 
        body: 'I appreciate the invitation, but I won\'t be able to commit to a committee this semester.',
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        isRead: true,
        hasAttachments: false
      }
    ];
  }

  getProviderSetupInstructions(provider: 'gmail' | 'outlook' | 'yahoo'): string[] {
    const instructions = {
      gmail: [
        '1. Go to Google Account settings',
        '2. Enable 2-Factor Authentication',
        '3. Generate an App Password for "Mail"',
        '4. Use your email and the App Password here',
        '5. Make sure IMAP is enabled in Gmail settings'
      ],
      outlook: [
        '1. Go to Outlook.com account settings',
        '2. Enable 2-Factor Authentication',
        '3. Generate an App Password',
        '4. Use your email and App Password',
        '5. Ensure IMAP/POP is enabled'
      ],
      yahoo: [
        '1. Go to Yahoo Account Security',
        '2. Enable 2-Factor Authentication', 
        '3. Generate an App Password for Mail',
        '4. Use your email and App Password',
        '5. Enable IMAP in Yahoo Mail settings'
      ]
    };

    return instructions[provider];
  }
}

export const emailService = new EmailService();