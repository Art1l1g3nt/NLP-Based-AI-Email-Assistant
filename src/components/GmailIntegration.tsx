import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Loader2, Mail, MailOpen, Send, User, Calendar } from 'lucide-react';

interface Email {
  id: string;
  subject: string;
  sender: string;
  body: string;
  timestamp: Date;
  isRead: boolean;
}

interface GmailIntegrationProps {
  onEmailsFetched?: (emails: Email[]) => void;
}

export const GmailIntegration: React.FC<GmailIntegrationProps> = ({ onEmailsFetched }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [emails, setEmails] = useState<Email[]>([]);
  const [userEmail, setUserEmail] = useState<string>('');
  const [error, setError] = useState<string>('');

  // Check if Gmail is already connected on component mount
  useEffect(() => {
    checkConnectionStatus();
  }, []);

  const checkConnectionStatus = async () => {
    try {
      // Check if we have a stored access token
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

  const connectGmail = () => {
    const CLIENT_ID = '763527206296-s9tkvfk30qq3ccp44s43cl3up30ca66k.apps.googleusercontent.com';
    const REDIRECT_URI = window.location.origin;
    const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email';
    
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
      // Fetch email list - get 20 emails
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=in:inbox', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Gmail API error: ${response.status}`);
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

  const disconnectGmail = () => {
    localStorage.removeItem('gmail_access_token');
    setIsConnected(false);
    setUserEmail('');
    setEmails([]);
    setError('');
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Gmail Integration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              Connect your Gmail account to fetch and manage emails
            </p>
            <Button onClick={connectGmail} className="w-full">
              <Mail className="h-4 w-4 mr-2" />
              Connect Gmail
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="font-medium">{userEmail}</span>
                <Badge variant="secondary">Connected</Badge>
              </div>
              <Button variant="outline" size="sm" onClick={disconnectGmail}>
                Disconnect
              </Button>
            </div>

            <div className="flex gap-2">
              <Button 
                onClick={() => fetchEmails()} 
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4 mr-2" />
                )}
                {isLoading ? 'Fetching...' : 'Fetch Emails'}
              </Button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {emails.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-medium">Recent Emails ({emails.length})</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {emails.map((email) => (
                    <div key={email.id} className="p-3 border rounded-lg hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-sm truncate">
                              {email.subject}
                            </h4>
                            {!email.isRead && (
                              <Badge variant="default" className="text-xs">
                                New
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mb-1">
                            From: {email.sender}
                          </p>
                          <p className="text-xs text-muted-foreground mb-2">
                            {email.timestamp.toLocaleString()}
                          </p>
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {email.body}
                          </p>
                        </div>
                        <div className="ml-2">
                          {email.isRead ? (
                            <MailOpen className="h-4 w-4 text-gray-400" />
                          ) : (
                            <Mail className="h-4 w-4 text-blue-500" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
