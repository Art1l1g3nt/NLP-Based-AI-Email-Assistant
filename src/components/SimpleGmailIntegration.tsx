import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Loader2, Mail, MailOpen, User, CheckCircle, XCircle } from 'lucide-react';

interface Email {
  id: string;
  subject: string;
  sender: string;
  body: string;
  timestamp: Date;
  isRead: boolean;
}

interface SimpleGmailIntegrationProps {
  onEmailsFetched?: (emails: Email[]) => void;
}

export const SimpleGmailIntegration: React.FC<SimpleGmailIntegrationProps> = ({ onEmailsFetched }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [emails, setEmails] = useState<Email[]>([]);
  const [userEmail, setUserEmail] = useState<string>('');
  const [error, setError] = useState<string>('');

  const CLIENT_ID = '763527206296-s9tkvfk30qq3ccp44s43cl3up30ca66k.apps.googleusercontent.com';
  const REDIRECT_URI = window.location.origin;
  const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email';

  // Check if Gmail is already connected on component mount
  useEffect(() => {
    checkConnectionStatus();
  }, []);

  // Check for OAuth result on page load
  useEffect(() => {
    checkForAuthResult();
  }, []);

  const checkConnectionStatus = async () => {
    try {
      const storedToken = localStorage.getItem('gmail_access_token');
      if (storedToken) {
        // Verify token is still valid by making a test API call
        const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
          headers: {
            'Authorization': `Bearer ${storedToken}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const profile = await response.json();
          setUserEmail(profile.emailAddress);
          setIsConnected(true);
          // Fetch emails automatically
          fetchEmails(storedToken);
        } else {
          // Token is invalid, remove it
          localStorage.removeItem('gmail_access_token');
        }
      }
    } catch (error) {
      console.log('No existing Gmail connection');
    }
  };

  const checkForAuthResult = () => {
    const urlParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = urlParams.get('access_token');
    const error = urlParams.get('error');
    const state = urlParams.get('state');

    if (accessToken && state === 'gmail_integration') {
      // Store the access token
      localStorage.setItem('gmail_access_token', accessToken);
      setIsConnected(true);
      setError('');
      
      // Clear URL hash
      window.history.replaceState({}, document.title, window.location.pathname);
      
      // Fetch user info and emails
      fetchUserInfo(accessToken);
      fetchEmails(accessToken);
    } else if (error) {
      setError(`Authentication failed: ${error}`);
    }
  };

  const connectGmail = () => {
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
      `scope=${encodeURIComponent(SCOPE)}&` +
      `response_type=token&` +
      `state=gmail_integration&` +
      `prompt=consent`;

    // Redirect to OAuth flow in the same window
    window.location.href = authUrl;
  };

  const fetchUserInfo = async (accessToken: string) => {
    try {
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const profile = await response.json();
        setUserEmail(profile.emailAddress);
      }
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  const fetchEmails = async (accessToken?: string) => {
    const token = accessToken || localStorage.getItem('gmail_access_token');
    if (!token) return;

    setIsLoading(true);
    setError('');

    try {
      console.log('Starting Gmail fetch...');
      
      // Fetch email list - get 20 emails
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=in:inbox', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Gmail API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const messages = data.messages || [];

      console.log(`Fetched ${messages.length} Gmail messages`);

      // Fetch details for each email
      const emailPromises = messages.map(async (message: any) => {
        try {
          const emailResponse = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });

          if (emailResponse.ok) {
            const emailData = await emailResponse.json();
            return parseEmailData(emailData);
          }
        } catch (error) {
          console.error(`Error fetching email ${message.id}:`, error);
          return null;
        }
        return null;
      });

      const fetchedEmails = (await Promise.all(emailPromises)).filter(Boolean) as Email[];
      console.log(`Successfully parsed ${fetchedEmails.length} emails`);
      
      setEmails(fetchedEmails);
      
      if (onEmailsFetched) {
        console.log('Calling onEmailsFetched with', fetchedEmails.length, 'emails');
        onEmailsFetched(fetchedEmails);
      }

    } catch (error: any) {
      console.error('Gmail fetch error:', error);
      setError(`Failed to fetch emails: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const parseEmailData = (emailData: any): Email => {
    const headers = emailData.payload.headers;
    const getHeader = (name: string) => 
      headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    const subject = getHeader('Subject');
    const sender = getHeader('From');
    const date = getHeader('Date');
    
    // Extract body text
    let body = '';
    if (emailData.payload.body.data) {
      body = atob(emailData.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
    } else if (emailData.payload.parts) {
      for (const part of emailData.payload.parts) {
        if (part.mimeType === 'text/plain' && part.body.data) {
          body = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
          break;
        }
      }
    }

    return {
      id: emailData.id,
      subject: subject || 'No Subject',
      sender: sender || 'Unknown Sender',
      body: body.substring(0, 200) + (body.length > 200 ? '...' : ''),
      timestamp: new Date(date || Date.now()),
      isRead: !emailData.labelIds?.includes('UNREAD')
    };
  };


  return (
    <Card className="w-full border-0 shadow-sm bg-gradient-to-br from-white to-gray-50/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-800">
          <div className="p-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <Mail className="h-4 w-4" />
          </div>
          Gmail Integration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-r from-blue-100 to-blue-200 flex items-center justify-center">
              <Mail className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-800 mb-1">Connect Gmail</h3>
              <p className="text-sm text-gray-500 mb-4">
                Access your emails with AI-powered assistance
              </p>
            </div>
            <Button 
              onClick={connectGmail} 
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <Mail className="h-4 w-4 mr-2" />
              Connect Gmail
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Connection Status */}
            <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                <User className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-gray-800 text-sm">{userEmail}</p>
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-600 font-medium">Connected</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button 
                onClick={() => fetchEmails()} 
                disabled={isLoading}
                className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4 mr-2" />
                )}
                {isLoading ? 'Fetching...' : 'Fetch Emails'}
              </Button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              </div>
            )}

          </div>
        )}
      </CardContent>
    </Card>
  );
};
