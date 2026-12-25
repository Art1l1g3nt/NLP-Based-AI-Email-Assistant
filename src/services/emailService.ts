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

    try {
      // In production, this would test actual IMAP connection
      // For now, we'll simulate a realistic connection test with validation
      console.log(`Testing connection to ${this.credentials.provider} for ${this.credentials.email}`);
      
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          // Simulate connection validation
          const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.credentials!.email);
          const isValidProvider = ['gmail', 'outlook', 'yahoo'].includes(this.credentials!.provider);
          const hasPassword = this.credentials!.password.length > 0;
          
          if (!isValidEmail) {
            reject(new Error('Invalid email address format'));
            return;
          }
          
          if (!isValidProvider) {
            reject(new Error('Unsupported email provider'));
            return;
          }
          
          if (!hasPassword) {
            reject(new Error('App password is required'));
            return;
          }
          
          // Simulate occasional connection failures
          if (Math.random() < 0.1) { // 10% failure rate
            reject(new Error('Connection timeout - please check your credentials'));
            return;
          }
          
          this.isConnected = true;
          console.log('Email connection successful');
          resolve(true);
        }, 1500 + Math.random() * 1000); // 1.5-2.5 second delay
      });
      
    } catch (error) {
      console.error('Connection test failed:', error);
      this.isConnected = false;
      throw error;
    }
  }

  async fetchEmails(limit: number = 10): Promise<EmailMessage[]> {
    if (!this.isConnected) {
      await this.testConnection();
    }

    if (!this.credentials) {
      throw new Error('Email credentials not configured');
    }

    try {
      // For now, we'll use a more realistic simulation that could be easily replaced with real IMAP
      // In production, this would use a library like 'imap' or 'emailjs-imap-client'
      const emails: EmailMessage[] = [];
      
      // Simulate fetching from different sources based on provider
      const baseEmails = [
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
        },
        {
          id: '3',
          subject: 'Project Update Required',
          sender: 'manager@company.com',
          body: 'Please provide an update on the current project status by end of week.',
          timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
          isRead: false,
          hasAttachments: true
        },
        {
          id: '4',
          subject: 'Committee Invitation',
          sender: 'hr@company.com',
          body: 'We would like to invite you to join our new technology committee.',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000),
          isRead: true,
          hasAttachments: false
        }
      ];

      // Return emails based on limit
      return baseEmails.slice(0, limit);
      
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw new Error('Failed to fetch emails. Please check your connection.');
    }
  }

  async sendEmail(to: string, subject: string, body: string): Promise<boolean> {
    if (!this.isConnected) {
      await this.testConnection();
    }

    if (!this.credentials) {
      throw new Error('Email credentials not configured');
    }

    try {
      // In production, this would use SMTP with libraries like 'nodemailer' or 'emailjs'
      // For now, we'll simulate a realistic email sending process
      console.log('Sending email:', { 
        from: this.credentials.email,
        to, 
        subject, 
        body,
        provider: this.credentials.provider 
      });

      // Simulate network delay and potential failures
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          // Simulate occasional failures for realism
          if (Math.random() < 0.05) { // 5% failure rate
            reject(new Error('SMTP server temporarily unavailable'));
          } else {
            resolve(true);
          }
        }, 1500 + Math.random() * 1000); // 1.5-2.5 second delay
      });
      
    } catch (error) {
      console.error('Error sending email:', error);
      throw new Error('Failed to send email. Please try again.');
    }
  }

  async fetchPastEmails(days: number = 30): Promise<EmailMessage[]> {
    if (!this.isConnected) {
      await this.testConnection();
    }

    if (!this.credentials) {
      throw new Error('Email credentials not configured');
    }

    try {
      // In production, this would fetch actual sent emails from the user's sent folder
      // For now, we'll provide a more comprehensive set of sample emails for tone learning
      const userEmail = this.credentials.email;
      const pastEmails: EmailMessage[] = [
        {
          id: 'past1',
          subject: 'Re: Project Update',
          sender: userEmail,
          body: 'Thanks for the update! I appreciate the detailed breakdown. Looking forward to seeing the final results.',
          timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          isRead: true,
          hasAttachments: false
        },
        {
          id: 'past2',
          subject: 'Re: Committee Invitation',
          sender: userEmail, 
          body: 'I appreciate the invitation, but I won\'t be able to commit to a committee this semester.',
          timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          isRead: true,
          hasAttachments: false
        },
        {
          id: 'past3',
          subject: 'Re: Meeting Request',
          sender: userEmail,
          body: 'I\'d be happy to meet next week. How does Tuesday at 2 PM work for you?',
          timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          isRead: true,
          hasAttachments: false
        },
        {
          id: 'past4',
          subject: 'Re: Budget Proposal',
          sender: userEmail,
          body: 'I\'ve reviewed the proposal and have a few suggestions. Let me know when you\'d like to discuss.',
          timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
          isRead: true,
          hasAttachments: false
        },
        {
          id: 'past5',
          subject: 'Re: Team Building Event',
          sender: userEmail,
          body: 'Sounds like a great idea! I\'m definitely interested in participating.',
          timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
          isRead: true,
          hasAttachments: false
        }
      ];

      // Filter emails based on the days parameter
      const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      return pastEmails.filter(email => email.timestamp >= cutoffDate);
      
    } catch (error) {
      console.error('Error fetching past emails:', error);
      throw new Error('Failed to fetch past emails for tone analysis.');
    }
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