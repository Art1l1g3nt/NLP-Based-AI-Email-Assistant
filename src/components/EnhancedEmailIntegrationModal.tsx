import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Shield, AlertCircle, CheckCircle, Info, Download, Key, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { realEmailService } from "@/services/realEmailService";
import { simpleGmailService } from "@/services/simpleGmailService";
import { toneService } from "@/services/toneService";

interface EnhancedEmailIntegrationModalProps {
  onEmailConnected?: () => void;
  onToneLearned?: () => void;
}

export const EnhancedEmailIntegrationModal = ({ onEmailConnected, onToneLearned }: EnhancedEmailIntegrationModalProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [provider, setProvider] = useState<'gmail' | 'outlook' | 'yahoo'>('gmail');
  const [gmailClientId, setGmailClientId] = useState('');
  const [gmailClientSecret, setGmailClientSecret] = useState('');
  const [nextAuthSecret, setNextAuthSecret] = useState('');
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLearningTone, setIsLearningTone] = useState(false);
  const [activeTab, setActiveTab] = useState('connect');
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [connectionProgress, setConnectionProgress] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const stored = realEmailService.getStoredCredentials();
    if (stored) {
      setEmail(stored.email || '');
      setProvider(stored.provider || 'gmail');
      setGmailClientId(stored.gmailClientId || '');
      setGmailClientSecret(stored.gmailClientSecret || '');
      
      // Load NextAuth secret from localStorage separately
      const storedNextAuth = localStorage.getItem('nextauth_secret');
      if (storedNextAuth) {
        setNextAuthSecret(storedNextAuth);
      }
      
      if (stored.email && stored.provider) {
        setConnectionStatus('connected');
      }
    }
  }, []);

  const handleConnect = async () => {
    if (!email) {
      toast({
        title: "Missing Information",
        description: "Please enter your email address",
        variant: "destructive"
      });
      return;
    }

    if (provider !== 'gmail' && !password) {
      toast({
        title: "Missing Information",
        description: "Please enter your app password",
        variant: "destructive"
      });
      return;
    }

    setIsConnecting(true);
    setConnectionStatus('connecting');
    setConnectionProgress('Initializing Gmail API...');
    setErrorMessage('');
    
    try {
      const credentials = {
        email,
        password,
        provider,
        gmailClientId: provider === 'gmail' ? (gmailClientId || 'built-in') : gmailClientId,
        gmailClientSecret: provider === 'gmail' ? (gmailClientSecret || 'built-in') : gmailClientSecret
      };

      realEmailService.setCredentials(credentials);
      
      // Store NextAuth secret separately if provided
      if (nextAuthSecret) {
        localStorage.setItem('nextauth_secret', nextAuthSecret);
      }
      
      if (provider === 'gmail') {
        // Simplified Gmail connection using the simple service directly
        try {
          console.log('Testing Gmail connection for:', credentials.email);
          setConnectionProgress('Initializing Gmail service...');
          
          // Test the simple Gmail service directly
          const connected = await simpleGmailService.testConnection();
          
          if (connected) {
            setConnectionStatus('connected');
            toast({
              title: "Connected!",
              description: "Successfully connected to Gmail",
            });
            onEmailConnected?.();
            setActiveTab('tone');
          } else {
            throw new Error('Gmail authentication failed');
          }
        } catch (error: any) {
          console.error('Gmail connection error:', error);
          
          // Provide more specific error messages based on the error type
          if (error.message?.includes('timeout')) {
            throw new Error(`Gmail connection timed out. Please check your internet connection and try again.`);
          } else if (error.message?.includes('network')) {
            throw new Error(`Network error connecting to Gmail. Please check your internet connection.`);
          } else if (error.message?.includes('popup_blocked')) {
            throw new Error(`Authentication popup was blocked. Please allow popups for this site and try again.`);
          } else if (error.message?.includes('idpiframe_initialization_failed')) {
            throw new Error(`Google Sign-In failed to initialize. Please refresh the page and try again.`);
          } else if (error.message?.includes('access_denied')) {
            throw new Error(`Access denied. Please grant the necessary permissions to connect your Gmail account.`);
          } else {
            // Don't nest error messages - just throw the original error
            throw error;
          }
        }
      } else {
        // For non-Gmail providers, use a shorter timeout but with similar retry mechanism
        let connectionTimedOut = false;
        let retryCount = 0;
        const maxRetries = 1; // Allow one retry
        const timeoutDuration = 15000; // 15 seconds timeout for other providers
        
        setConnectionProgress(`Connecting to ${provider}...`);
        
        // Create a timeout promise with retry logic
        const createTimeoutPromise = () => new Promise<never>((_, reject) => {
          const timeoutId = setTimeout(() => {
            connectionTimedOut = true;
            if (retryCount < maxRetries) {
              retryCount++;
              setConnectionProgress(`Connection attempt timed out. Retrying (${retryCount}/${maxRetries})...`);
              clearTimeout(timeoutId);
              // Don't reject, allow retry
            } else {
              reject(new Error(`Connection timeout - ${provider} is taking too long to respond. Please check your credentials and internet connection.`));
            }
          }, timeoutDuration);
          return timeoutId;
        });
        
        // Set up status update interval
        const statusUpdateInterval = setInterval(() => {
          if (!connectionTimedOut) {
            if (connectionProgress === `Connecting to ${provider}...`) {
              setConnectionProgress(`Verifying ${provider} credentials...`);
            } else if (connectionProgress === `Verifying ${provider} credentials...`) {
              setConnectionProgress(`Establishing secure connection...`);
            } else if (connectionProgress.includes('Retrying')) {
              setConnectionProgress(`Reconnecting to ${provider}...`);
            }
            
            // Log detailed status for debugging
            console.log(`${provider} connection status: ${connectionProgress}`);
          }
        }, 3000);
        
        try {
          // Create a function to attempt connection with retry logic
          const attemptConnection = async () => {
            let timeoutId: any = null;
            
            try {
              while (retryCount <= maxRetries) {
                try {
                  // Create a new timeout promise for each attempt
                  const timeoutPromise = createTimeoutPromise();
                  timeoutId = timeoutPromise;
                  
                  // Attempt the connection
                  const result = await Promise.race([realEmailService.testConnection(), timeoutPromise]);
                  return result; // Success, return the result
                } catch (error) {
                  if (retryCount >= maxRetries || !error.message.includes('timeout')) {
                    // If we've used all retries or it's not a timeout error, rethrow
                    throw error;
                  }
                  // Otherwise, the retry logic in createTimeoutPromise will handle it
                  await new Promise(resolve => setTimeout(resolve, 1000)); // Small delay between retries
                }
              }
              throw new Error('Maximum retry attempts reached');
            } finally {
              if (timeoutId) clearTimeout(timeoutId);
            }
          };
          
          const connected = await attemptConnection();
          clearInterval(statusUpdateInterval);
          setConnectionProgress('Connection successful!');
          
          if (connected) {
            setConnectionStatus('connected');
            toast({
              title: "Connected!",
              description: `Successfully connected to ${provider}`,
            });
            onEmailConnected?.();
            setActiveTab('tone');
          } else {
            throw new Error(`Connection to ${provider} failed. Please check your credentials and try again.`);
          }
        } catch (error) {
          clearInterval(statusUpdateInterval);
          console.error(`${provider} connection error:`, error);
          
          // Enhanced error handling with more specific messages
          if (error.message.includes('timeout')) {
            throw new Error(`${provider} connection timed out. Please check your internet connection and credentials.`);
          } else if (error.message.includes('authentication failed')) {
            throw new Error(`${provider} authentication failed. Please verify your email and app password.`);
          } else if (error.message.includes('network')) {
            throw new Error(`Network error connecting to ${provider}. Please check your internet connection.`);
          }
          
          throw new Error(`${provider} connection failed: ${error.message}`);
        }
      }
    } catch (error: any) {
      setConnectionStatus('error');
      setConnectionProgress('');
      setErrorMessage(error.message);
      toast({
        title: "Connection Failed",
        description: error.message || "Please check your credentials and try again",
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleLearnTone = async () => {
    setIsLearningTone(true);
    let fetchTimeoutId: NodeJS.Timeout | null = null;
    let analyzeTimeoutId: NodeJS.Timeout | null = null;
    
    try {
      // Set up progress indicators
      const setFetchProgress = (message: string) => {
        toast({
          title: "Learning Tone",
          description: message,
          duration: 3000,
        });
      };
      
      setFetchProgress("Fetching your past emails...");
      
      // Create a timeout promise for email fetching
      const fetchTimeoutPromise = new Promise<never>((_, reject) => {
        fetchTimeoutId = setTimeout(() => {
          reject(new Error("Fetching emails timed out. Please try again later."));
        }, 45000); // 45 seconds timeout for fetching emails
      });
      
      // Fetch emails with timeout
      const pastEmails = await Promise.race([
        realEmailService.fetchPastEmails(30),
        fetchTimeoutPromise
      ]) as any[];
      
      // Clear the fetch timeout
      if (fetchTimeoutId) clearTimeout(fetchTimeoutId);
      
      if (pastEmails.length === 0) {
        toast({
          title: "No Emails Found",
          description: "No sent emails found to learn from. Please send some emails first.",
          variant: "destructive"
        });
        return;
      }
      
      setFetchProgress(`Found ${pastEmails.length} emails. Analyzing tone patterns...`);

      const emailSamples = pastEmails.map(email => ({
        id: email.id,
        subject: email.subject,
        body: email.body,
        timestamp: email.timestamp
      }));

      // Create a timeout promise for tone analysis
      const analyzeTimeoutPromise = new Promise<never>((_, reject) => {
        analyzeTimeoutId = setTimeout(() => {
          reject(new Error("Tone analysis timed out. Your emails may be too complex or our servers are busy."));
        }, 60000); // 60 seconds timeout for tone analysis
      });
      
      // Analyze tone with timeout
      const toneProfile = await Promise.race([
        toneService.analyzeToneFromEmails(emailSamples),
        analyzeTimeoutPromise
      ]);
      
      // Clear the analyze timeout
      if (analyzeTimeoutId) clearTimeout(analyzeTimeoutId);
      
      toast({
        title: "Tone Learned!",
        description: `Analyzed ${pastEmails.length} emails. Confidence: ${Math.round(toneProfile.confidence * 100)}%`,
      });
      
      onToneLearned?.();
      setIsOpen(false);
      
    } catch (error: any) {
      console.error('Tone learning error:', error);
      
      // Clean up any remaining timeouts
      if (fetchTimeoutId) clearTimeout(fetchTimeoutId);
      if (analyzeTimeoutId) clearTimeout(analyzeTimeoutId);
      
      // Provide more specific error messages based on the error type
      let errorMessage = "Could not analyze your email tone";
      
      if (error.message) {
        if (error.message.includes('timed out')) {
          errorMessage = error.message;
        } else if (error.message.includes('permission') || error.message.includes('access')) {
          errorMessage = "Email access permission denied. Please reconnect your email account with appropriate permissions.";
        } else if (error.message.includes('network') || error.message.includes('connection')) {
          errorMessage = "Network error while analyzing emails. Please check your internet connection and try again.";
        } else if (error.message.includes('authentication') || error.message.includes('auth')) {
          errorMessage = "Authentication error. Your email session may have expired. Please reconnect your account.";
        } else if (error.message.includes('rate limit') || error.message.includes('quota')) {
          errorMessage = "API rate limit exceeded. Please try again in a few minutes.";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Learning Failed",
        description: errorMessage,
        variant: "destructive",
        duration: 5000, // Show error for longer
      });
    } finally {
      setIsLearningTone(false);
    }
  };

  const instructions = realEmailService.getProviderSetupInstructions(provider);
  const storedCredentials = realEmailService.getStoredCredentials();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Mail className="h-4 w-4" />
          {storedCredentials ? 'Manage Email' : 'Connect Email'}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Real Email Integration & Tone Learning
          </DialogTitle>
          <DialogDescription>Connect your real email account and analyze past emails to learn your tone.</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connect">Connect Email</TabsTrigger>
            <TabsTrigger value="tone" disabled={connectionStatus !== 'connected'}>Learn Tone</TabsTrigger>
          </TabsList>

          <TabsContent value="connect" className="space-y-4">
            <Card className="p-4 bg-blue-50 dark:bg-blue-950/20">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-700 dark:text-blue-300">Real Email Integration</h4>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    This will connect to your actual email account to fetch real emails and learn your writing style.
                  </p>
                </div>
              </div>
            </Card>

            <div className="space-y-4">
              <div>
                <Label htmlFor="provider">Email Provider</Label>
                <Select value={provider} onValueChange={(value: 'gmail' | 'outlook' | 'yahoo') => setProvider(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gmail">Gmail (OAuth2)</SelectItem>
                    <SelectItem value="outlook">Outlook (App Password)</SelectItem>
                    <SelectItem value="yahoo">Yahoo (App Password)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              {provider === 'gmail' && (
                <>
                  <div>
                    <Label htmlFor="gmailClientId">Gmail Client ID (Optional)</Label>
                    <Input
                      id="gmailClientId"
                      type="text"
                      placeholder="Leave empty to use built-in credentials"
                      value={gmailClientId}
                      onChange={(e) => setGmailClientId(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Only needed if you want to use your own Google OAuth app
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="gmailClientSecret">Gmail Client Secret (Optional)</Label>
                    <Input
                      id="gmailClientSecret"
                      type="password"
                      placeholder="Leave empty to use built-in credentials"
                      value={gmailClientSecret}
                      onChange={(e) => setGmailClientSecret(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Required only if you provided a custom Client ID
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="nextAuthSecret">NextAuth Secret (Optional)</Label>
                    <Input
                      id="nextAuthSecret"
                      type="password"
                      placeholder="Enter NextAuth secret key"
                      value={nextAuthSecret}
                      onChange={(e) => setNextAuthSecret(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Used for authentication token encryption. Generate one at: openssl rand -base64 32
                    </p>
                  </div>
                </>
              )}

              {provider !== 'gmail' && (
                <div>
                  <Label htmlFor="password">App Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Generated app password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              )}

              <Card className="p-4 bg-muted/30">
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Setup Instructions for {provider}:
                </h4>
                <ol className="text-sm text-muted-foreground space-y-1">
                  {instructions.map((instruction, index) => (
                    <li key={index}>{instruction}</li>
                  ))}
                </ol>
                {provider === 'gmail' && (
                    <div className="mt-3 p-3 bg-green-50 dark:bg-green-950/20 rounded border border-green-200 dark:border-green-800">
                      <div className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                        <div className="text-sm text-green-700 dark:text-green-300">
                          <p className="font-medium">Built-in Gmail Integration</p>
                          <p className="mb-2">Gmail integration comes pre-configured with secure OAuth2 credentials. Just enter your Gmail address and connect!</p>
                          <p className="font-medium text-xs">Optional: Custom OAuth Setup</p>
                          <p className="text-xs">If you want to use your own Google OAuth app:</p>
                          <ol className="text-xs mt-1 pl-3 space-y-0.5">
                            <li>1. Go to Google Cloud Console → APIs & Services → Credentials</li>
                            <li>2. Create OAuth 2.0 Client ID (Web application)</li>
                            <li>3. Add authorized redirect URI: {window.location.origin}/oauth/callback</li>
                            <li>4. Copy Client ID and Client Secret to the fields above</li>
                            <li>5. Generate NextAuth secret: <code className="bg-muted px-1 rounded">openssl rand -base64 32</code></li>
                          </ol>
                        </div>
                      </div>
                    </div>
                )}
              </Card>

              {connectionStatus === 'error' && (
                <Card className="p-4 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-red-700 dark:text-red-300">Connection Error</h4>
                      <p className="text-sm text-red-600 dark:text-red-400 mb-3">{errorMessage}</p>
                      
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setShowDebugInfo(!showDebugInfo)}
                        className="text-red-600 border-red-300 hover:bg-red-50"
                      >
                        {showDebugInfo ? 'Hide' : 'Show'} Debug Info
                      </Button>
                      
                      {showDebugInfo && (
                        <div className="mt-3 p-3 bg-gray-100 dark:bg-gray-800 rounded text-xs font-mono">
                          <pre>{JSON.stringify(simpleGmailService.getDiagnostics(), null, 2)}</pre>
                          <div className="mt-2 pt-2 border-t border-gray-300 dark:border-gray-600">
                            <p className="font-medium mb-1">Troubleshooting Steps:</p>
                            <ol className="list-decimal pl-4 space-y-1">
                              <li>Check if popup blockers are disabled</li>
                              <li>Ensure you're using a supported browser (Chrome, Firefox, Safari)</li>
                              <li>Clear browser cache and cookies</li>
                              <li>Try using incognito/private mode</li>
                              <li>Disable browser extensions temporarily</li>
                              <li>Check internet connection</li>
                            </ol>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="mt-2"
                              onClick={async () => {
                                try {
                                  await simpleGmailService.forceReinitialize();
                                  toast({ title: "Reinitialized", description: "Gmail service reinitialized" });
                                } catch (error: any) {
                                  toast({ title: "Failed", description: error.message, variant: "destructive" });
                                }
                              }}
                            >
                              Force Reinitialize
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              )}

              {connectionStatus === 'connected' && (
                <Card className="p-4 bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-green-700 dark:text-green-300">Connected Successfully</h4>
                      <p className="text-sm text-green-600 dark:text-green-400">
                        Your email account is connected and ready for tone learning.
                      </p>
                    </div>
                  </div>
                </Card>
              )}

              {isConnecting && connectionProgress && (
                <div className="mb-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    <span className="text-sm text-blue-700 dark:text-blue-300">{connectionProgress}</span>
                  </div>
                </div>
              )}
              
              <Button 
                onClick={handleConnect}
                disabled={!email || isConnecting || (provider !== 'gmail' && !password)}
                className="w-full"
              >
                {isConnecting ? "Connecting..." : connectionStatus === 'connected' ? "Reconnect" : "Connect Email Account"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="tone" className="space-y-4">
            <Card className="p-4 bg-green-50 dark:bg-green-950/20">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-700 dark:text-green-300">Real Tone Learning</h4>
                  <p className="text-sm text-green-600 dark:text-green-400">
                    I'll analyze your actual sent emails to learn your writing style and tone for better replies.
                  </p>
                </div>
              </div>
            </Card>

            <div className="space-y-4">
              <div className="text-center">
                <Download className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold">Analyze Your Real Email Style</h3>
                <p className="text-muted-foreground mb-4">
                  I'll look at your actual sent emails to understand:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1 max-w-md mx-auto">
                  <li>• Your typical formality level</li>
                  <li>• Common phrases you use</li>
                  <li>• Response length preferences</li>
                  <li>• Your communication personality</li>
                </ul>
              </div>

              <Button 
                onClick={handleLearnTone}
                disabled={isLearningTone || connectionStatus !== 'connected'}
                className="w-full"
              >
                {isLearningTone ? "Analyzing Your Real Emails..." : "Learn My Real Email Tone"}
              </Button>

              {connectionStatus !== 'connected' && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-yellow-50 dark:bg-yellow-950/20 p-3 rounded">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  Connect your email account first to enable tone learning
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};