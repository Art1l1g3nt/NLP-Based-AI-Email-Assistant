// Simple, reliable Gmail API integration
declare global {
  interface Window {
    gapi: any;
  }
}

interface SimpleEmail {
  id: string;
  subject: string;
  sender: string;
  body: string;
  timestamp: Date;
  isRead: boolean;
}

interface SimpleSentEmail {
  id: string;
  subject: string;
  recipient: string;
  body: string;
  timestamp: Date;
}

class SimpleGmailService {
  private isInitialized = false;
  private isAuthenticated = false;
  private CLIENT_ID = '1086789201816-079m8geevb5d8qvoc17n0honfgic0vfk.apps.googleusercontent.com';
  // private CLIENT_ID = '763527206296-s9tkvfk30qq3ccp44s43cl3up30ca66k.apps.googleusercontent.com';
  private CLIENT_SECRET = ''; // Not needed for frontend OAuth
  private nextAuthSecret = ''; // Not needed for frontend OAuth

  // Set custom credentials
  setCredentials(clientId?: string, clientSecret?: string, nextAuthSecret?: string): void {
    if (clientId) this.CLIENT_ID = clientId;
    if (clientSecret) this.CLIENT_SECRET = clientSecret;
    if (nextAuthSecret) this.nextAuthSecret = nextAuthSecret;
    
    // Store in localStorage for persistence
    localStorage.setItem('gmail_config', JSON.stringify({
      clientId: this.CLIENT_ID,
      clientSecret: this.CLIENT_SECRET,
      nextAuthSecret: this.nextAuthSecret
    }));
  }

  // Load stored credentials
  private loadStoredCredentials(): void {
    try {
      const stored = localStorage.getItem('gmail_config');
      if (stored) {
        const config = JSON.parse(stored);
        this.CLIENT_ID = config.clientId || this.CLIENT_ID;
        this.CLIENT_SECRET = config.clientSecret || this.CLIENT_SECRET;
        this.nextAuthSecret = config.nextAuthSecret || this.nextAuthSecret;
      }
    } catch (error) {
      console.warn('Failed to load stored Gmail credentials:', error);
    }
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    console.log('Starting simple Gmail initialization...');
    
    // Load any stored credentials
    this.loadStoredCredentials();

    try {
      // Wait for gapi to be available
      console.log('Waiting for Google API to load...');
      await this.waitForGapi();
      console.log('Google API loaded successfully');

      // Load the Gmail API
      console.log('Loading Gmail API...');
      await this.loadGmailApi();
      console.log('Gmail API loaded successfully');
      
      // Initialize the client
      console.log('Initializing Gmail client...');
      await this.initializeClient();
      console.log('Gmail client initialized successfully');
      
      this.isInitialized = true;
      console.log('Simple Gmail service initialized successfully');
    } catch (error: any) {
      console.error('Simple Gmail initialization failed:', error);
      // Don't nest the error message - just throw the original error
      throw error;
    }
  }

  private async waitForGapi(): Promise<void> {
    return new Promise((resolve, reject) => {
      const maxWait = 30000; // 30 seconds
      const startTime = Date.now();

      const checkGapi = () => {
        console.log('Checking for GAPI availability...');
        
        if (window.gapi && window.gapi.load && window.gapi.client) {
          console.log('GAPI is available and ready');
          resolve();
        } else if (Date.now() - startTime > maxWait) {
          console.error('Google API failed to load within 30 seconds');
          console.error('Available window properties:', Object.keys(window).filter(key => key.includes('gapi') || key.includes('google')));
          reject(new Error('Google API failed to load. Please refresh the page and try again.'));
        } else {
          // Check more frequently in the first 5 seconds, then less frequently
          const elapsed = Date.now() - startTime;
          const delay = elapsed < 5000 ? 200 : 1000;
          setTimeout(checkGapi, delay);
        }
      };

      checkGapi();
    });
  }

  private async loadGmailApi(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        if (!window.gapi || !window.gapi.load) {
          console.error('GAPI object or load method not available');
          reject(new Error('GAPI object or load method not available'));
          return;
        }

        console.log('Loading Gmail API with client:auth2...');
        
        // Add timeout to prevent hanging if callback never fires
        const timeoutId = setTimeout(() => {
          console.error('Gmail API load timeout after 15 seconds');
          reject(new Error('Gmail API load timeout after 15 seconds'));
        }, 15000);

        window.gapi.load('client:auth2', {
          callback: () => {
            clearTimeout(timeoutId);
            console.log('Gmail API loaded successfully');
            resolve();
          },
          onerror: (error: any) => {
            clearTimeout(timeoutId);
            console.error('Error loading Gmail API:', error);
            reject(new Error(`Failed to load Gmail API: ${error?.message || 'Unknown error'}`));
          },
          timeout: 15000, // 15 seconds
          ontimeout: () => {
            clearTimeout(timeoutId);
            console.error('Gmail API load timed out');
            reject(new Error('Gmail API load timed out'));
          }
        });
      } catch (error: any) {
        console.error('Exception during Gmail API loading:', error);
        reject(new Error(`Failed to load Gmail API: ${error.message || 'Unknown error'}`));
      }
    });
  }

  private async initializeClient(): Promise<void> {
    try {
      if (!window.gapi || !window.gapi.client) {
        throw new Error('GAPI client not available');
      }

      console.log('GAPI client is available');

      // Wait for gapi.client to be fully ready
      let attempts = 0;
      while (!window.gapi.client.init && attempts < 20) {
        console.log(`Waiting for client.init method... attempt ${attempts + 1}`);
        await new Promise(resolve => setTimeout(resolve, 500));
        attempts++;
      }

      if (!window.gapi.client.init) {
        throw new Error('GAPI client.init method not available after waiting');
      }

      console.log('GAPI client.init method is available');
      console.log('Initializing Gmail client with ClientID:', this.CLIENT_ID ? `${this.CLIENT_ID.substring(0, 10)}...` : 'undefined');

      // Initialize the client with proper error handling and timeout
      const initPromise = window.gapi.client.init({
        clientId: this.CLIENT_ID,
        discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest'],
        scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email',
        redirect_uri: window.location.origin
      });

      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Client initialization timeout')), 15000);
      });

      console.log('Starting client initialization...');
      
      try {
        await Promise.race([initPromise, timeoutPromise]);
        console.log('Client initialization completed');
      } catch (initError: any) {
        console.error('Client initialization error details:', initError);
        console.error('Error type:', typeof initError);
        console.error('Error properties:', Object.keys(initError || {}));
        console.error('Error message:', initError?.message);
        console.error('Error code:', initError?.code);
        console.error('Error details:', initError?.details);
        
        // Provide more specific error information
        if (initError?.code === 400) {
          throw new Error('Invalid OAuth client configuration. Please check your Google Cloud Console settings.');
        } else if (initError?.code === 403) {
          throw new Error('OAuth client access denied. Please check your Google Cloud Console permissions.');
        } else if (initError?.message?.includes('redirect_uri_mismatch')) {
          throw new Error('Redirect URI mismatch. Please add this URL to your OAuth client: ' + window.location.origin);
        } else if (initError?.message?.includes('invalid_client')) {
          throw new Error('Invalid OAuth client. Please check your Client ID configuration.');
        } else {
          throw new Error(`Client initialization failed: ${initError?.message || initError?.toString() || 'Unknown error'}`);
        }
      }

      // Verify auth2 is available
      if (!window.gapi.auth2) {
        throw new Error('Google Auth2 not available after client initialization');
      }

      console.log('Google Auth2 is available');
      console.log('Gmail client initialized successfully');
    } catch (error: any) {
      console.error('Error initializing Gmail client:', error);
      console.error('Error type:', typeof error);
      console.error('Error details:', JSON.stringify(error));
      
      const errorMessage = error?.message || error?.toString() || 'Unknown error';
      
      // Simple error message for common cases
      if (errorMessage.includes('idpiframe_initialization_failed')) {
        throw new Error('Google Sign-In failed to initialize. Please refresh the page and try again.');
      } else if (errorMessage.includes('popup_blocked')) {
        throw new Error('Popup blocked. Please allow popups and try again.');
      } else if (errorMessage.includes('timeout')) {
        throw new Error('Gmail client initialization timed out. Please check your internet connection and try again.');
      } else if (errorMessage.includes('network')) {
        throw new Error('Network error during Gmail client initialization. Please check your internet connection.');
      }
      
      throw new Error(`Gmail client initialization failed: ${errorMessage}`);
    }
  }

  async authenticate(): Promise<boolean> {
    if (!this.isInitialized) {
      throw new Error('Gmail service not initialized');
    }

    try {
      const authInstance = window.gapi.auth2.getAuthInstance();
      
      if (!authInstance) {
        throw new Error('Google Auth instance not available. Make sure Google API is properly loaded.');
      }
      
      if (authInstance.isSignedIn.get()) {
        this.isAuthenticated = true;
        console.log('Already authenticated');
        return true;
      }

      console.log('Starting authentication...');
      
      // Set up authentication options
      const authOptions = {
        prompt: 'consent',
        scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email'
      };
      
      const user = await authInstance.signIn(authOptions);
      
      if (authInstance.isSignedIn.get()) {
        this.isAuthenticated = true;
        console.log('Authentication successful');
        
        // Verify the user has granted necessary permissions
        const scopes = user.getGrantedScopes();
        console.log('Granted scopes:', scopes);
        
        if (!scopes.includes('https://www.googleapis.com/auth/gmail.readonly')) {
          throw new Error('Gmail read permission not granted. Please allow access to your Gmail account.');
        }
        
        return true;
      } else {
        throw new Error('Authentication was cancelled');
      }
    } catch (error: any) {
      console.error('Authentication failed:', error);
      
      // Provide more specific error messages
      if (error.error === 'popup_closed_by_user') {
        throw new Error('Authentication cancelled by user. Please try again and complete the sign-in process.');
      } else if (error.error === 'access_denied') {
        throw new Error('Access denied. Please grant the necessary permissions to connect your Gmail account.');
      } else if (error.error === 'popup_blocked') {
        throw new Error('Authentication popup was blocked. Please allow popups for this site and try again.');
      } else if (error.message && error.message.includes('Network')) {
        throw new Error('Network error during authentication. Please check your internet connection and try again.');
      }
      
      throw new Error(`Authentication failed: ${error.message || 'Unknown error'}`);
    }
  }

  async fetchLatestEmails(limit: number = 10): Promise<SimpleEmail[]> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      console.log(`Fetching latest ${limit} emails...`);
      
      const response = await window.gapi.client.gmail.users.messages.list({
        userId: 'me',
        maxResults: limit,
        q: 'in:inbox',
        orderBy: 'date'
      });

      const messages = response.result.messages || [];
      const emails: SimpleEmail[] = [];

      // Process emails one by one to avoid overwhelming the API
      for (const message of messages.slice(0, limit)) {
        try {
          const email = await this.getEmailDetails(message.id);
          if (email) {
            emails.push(email);
          }
        } catch (error) {
          console.warn(`Failed to get details for email ${message.id}:`, error);
        }
      }

      // Sort by date (most recent first) as a fallback
      emails.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      
      console.log(`Successfully fetched ${emails.length} emails`);
      return emails;
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw new Error(`Failed to fetch emails: ${error.message}`);
    }
  }

  private async getEmailDetails(messageId: string): Promise<SimpleEmail | null> {
    try {
      const response = await window.gapi.client.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });

      const message = response.result;
      const headers = message.payload.headers;
      
      const getHeader = (name: string) => 
        headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      const subject = getHeader('Subject');
      const sender = getHeader('From');
      const date = getHeader('Date');
      
      // Extract body text
      let body = '';
      if (message.payload.body.data) {
        body = atob(message.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
      } else if (message.payload.parts) {
        for (const part of message.payload.parts) {
          if (part.mimeType === 'text/plain' && part.body.data) {
            body = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
            break;
          }
        }
      }

      return {
        id: messageId,
        subject: subject || 'No Subject',
        sender: sender || 'Unknown Sender',
        body: body.substring(0, 500), // Limit body length
        timestamp: new Date(date || Date.now()),
        isRead: !message.labelIds?.includes('UNREAD')
      };
    } catch (error) {
      console.error('Error getting email details:', error);
      return null;
    }
  }

  async sendEmail(to: string, subject: string, body: string): Promise<boolean> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      console.log('Sending email:', { to, subject });
      
      const message = [
        `To: ${to}`,
        `Subject: ${subject}`,
        '',
        body
      ].join('\n');

      const encodedMessage = btoa(message)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const response = await window.gapi.client.gmail.users.messages.send({
        userId: 'me',
        resource: {
          raw: encodedMessage
        }
      });

      console.log('Email sent successfully:', response.result);
      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  async fetchLatestSentEmails(limit: number = 10): Promise<SimpleSentEmail[]> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      console.log(`Fetching latest ${limit} sent emails...`);
      
      const response = await window.gapi.client.gmail.users.messages.list({
        userId: 'me',
        maxResults: limit,
        q: 'in:sent'
      });

      const messages = response.result.messages || [];
      const sentEmails: SimpleSentEmail[] = [];

      // Process sent emails one by one
      for (const message of messages.slice(0, limit)) {
        try {
          const email = await this.getSentEmailDetails(message.id);
          if (email) {
            sentEmails.push(email);
          }
        } catch (error) {
          console.warn(`Failed to get details for sent email ${message.id}:`, error);
        }
      }

      console.log(`Successfully fetched ${sentEmails.length} sent emails`);
      return sentEmails;
    } catch (error) {
      console.error('Error fetching sent emails:', error);
      throw new Error(`Failed to fetch sent emails: ${error.message}`);
    }
  }

  private async getSentEmailDetails(messageId: string): Promise<SimpleSentEmail | null> {
    try {
      const response = await window.gapi.client.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });

      const message = response.result;
      const headers = message.payload.headers;
      
      const getHeader = (name: string) => 
        headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      const subject = getHeader('Subject');
      const recipient = getHeader('To');
      const date = getHeader('Date');
      
      // Extract body text
      let body = '';
      if (message.payload.body.data) {
        body = atob(message.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
      } else if (message.payload.parts) {
        for (const part of message.payload.parts) {
          if (part.mimeType === 'text/plain' && part.body.data) {
            body = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
            break;
          }
        }
      }

      return {
        id: messageId,
        subject: subject || 'No Subject',
        recipient: recipient || 'Unknown Recipient',
        body: body.substring(0, 500),
        timestamp: new Date(date || Date.now())
      };
    } catch (error) {
      console.error('Error getting sent email details:', error);
      return null;
    }
  }

  async getCurrentUserEmail(): Promise<string> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      const authInstance = window.gapi.auth2.getAuthInstance();
      const user = authInstance.currentUser.get();
      const profile = user.getBasicProfile();
      return profile.getEmail();
    } catch (error) {
      console.error('Error getting user email:', error);
      throw new Error('Failed to get user email');
    }
  }

  isSignedIn(): boolean {
    if (!this.isInitialized) return false;
    
    try {
      const authInstance = window.gapi.auth2.getAuthInstance();
      return authInstance.isSignedIn.get();
    } catch (error) {
      console.error('Error checking sign-in status:', error);
      return this.isAuthenticated;
    }
  }

  async signOut(): Promise<void> {
    if (this.isInitialized && this.isAuthenticated) {
      const authInstance = window.gapi.auth2.getAuthInstance();
      await authInstance.signOut();
      this.isAuthenticated = false;
      console.log('Signed out successfully');
    }
  }

  // Diagnostic method to help troubleshoot issues
  getDiagnostics(): object {
    return {
      windowGapi: !!window.gapi,
      isInitialized: this.isInitialized,
      isAuthenticated: this.isAuthenticated,
      clientId: this.CLIENT_ID ? `${this.CLIENT_ID.substring(0, 10)}...` : 'not set',
      hasAuthInstance: this.isInitialized ? !!window.gapi?.auth2?.getAuthInstance() : false,
      authInstanceSignedIn: this.isInitialized ? window.gapi?.auth2?.getAuthInstance()?.isSignedIn?.get() : false,
      timestamp: new Date().toISOString()
    };
  }

  // Method to force re-initialization
  async forceReinitialize(): Promise<void> {
    console.log('Forcing Gmail service re-initialization...');
    this.isInitialized = false;
    this.isAuthenticated = false;
    
    // Wait a bit for cleanup
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await this.initialize();
  }

  // Simple test method
  async testConnection(): Promise<boolean> {
    try {
      console.log('Starting Gmail test connection...');
      await this.initialize();
      console.log('Gmail service initialized, attempting authentication...');
      const result = await this.authenticate();
      console.log('Gmail authentication result:', result);
      return result;
    } catch (error: any) {
      console.error('Gmail test connection failed:', error);
      // Don't nest error messages - just throw the original error
      throw error;
    }
  }
}

export const simpleGmailService = new SimpleGmailService();
