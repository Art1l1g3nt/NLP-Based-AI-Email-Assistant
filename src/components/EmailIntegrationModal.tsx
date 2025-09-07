import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Shield, AlertCircle, CheckCircle, Info, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { emailService } from "@/services/emailService";
import { toneService } from "@/services/toneService";

interface EmailIntegrationModalProps {
  onEmailConnected?: () => void;
  onToneLearned?: () => void;
}

export const EmailIntegrationModal = ({ onEmailConnected, onToneLearned }: EmailIntegrationModalProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [provider, setProvider] = useState<'gmail' | 'outlook' | 'yahoo'>('gmail');
  const [isOpen, setIsOpen] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLearningTone, setIsLearningTone] = useState(false);
  const [activeTab, setActiveTab] = useState('connect');
  const { toast } = useToast();

  const handleConnect = async () => {
    if (!email || !password) {
      toast({
        title: "Missing Information",
        description: "Please enter both email and app password",
        variant: "destructive"
      });
      return;
    }

    setIsConnecting(true);
    
    try {
      emailService.setCredentials({ email, password, provider });
      const connected = await emailService.testConnection();
      
      if (connected) {
        toast({
          title: "Connected!",
          description: `Successfully connected to ${provider}`,
        });
        onEmailConnected?.();
        setActiveTab('tone');
      } else {
        throw new Error('Connection failed');
      }
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: "Please check your credentials and try again",
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleLearnTone = async () => {
    setIsLearningTone(true);
    
    try {
      const pastEmails = await emailService.fetchPastEmails(30);
      
      if (pastEmails.length === 0) {
        toast({
          title: "No Emails Found",
          description: "No sent emails found to learn from",
          variant: "destructive"
        });
        return;
      }

      const emailSamples = pastEmails.map(email => ({
        id: email.id,
        subject: email.subject,
        body: email.body,
        timestamp: email.timestamp
      }));

      const toneProfile = await toneService.analyzeToneFromEmails(emailSamples);
      
      toast({
        title: "Tone Learned!",
        description: `Analyzed ${pastEmails.length} emails. Confidence: ${Math.round(toneProfile.confidence * 100)}%`,
      });
      
      onToneLearned?.();
      setIsOpen(false);
      
    } catch (error) {
      toast({
        title: "Learning Failed",
        description: "Could not analyze your email tone",
        variant: "destructive"
      });
    } finally {
      setIsLearningTone(false);
    }
  };

  const instructions = emailService.getProviderSetupInstructions(provider);
  const storedCredentials = emailService.getStoredCredentials();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Mail className="h-4 w-4" />
          {storedCredentials ? 'Manage Email' : 'Connect Email'}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Integration & Tone Learning
          </DialogTitle>
          <DialogDescription>Connect your email and analyze past emails to learn your tone.</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connect">Connect Email</TabsTrigger>
            <TabsTrigger value="tone">Learn Tone</TabsTrigger>
          </TabsList>

          <TabsContent value="connect" className="space-y-4">
            <Card className="p-4 bg-blue-50 dark:bg-blue-950/20">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-700 dark:text-blue-300">Security Notice</h4>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    Use App Passwords, not your main account password. This is more secure and required by most providers.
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
                    <SelectItem value="gmail">Gmail</SelectItem>
                    <SelectItem value="outlook">Outlook</SelectItem>
                    <SelectItem value="yahoo">Yahoo</SelectItem>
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
              </Card>

              <Button 
                onClick={handleConnect}
                disabled={!email || !password || isConnecting}
                className="w-full"
              >
                {isConnecting ? "Connecting..." : "Connect Email Account"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="tone" className="space-y-4">
            <Card className="p-4 bg-green-50 dark:bg-green-950/20">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-700 dark:text-green-300">Tone Learning</h4>
                  <p className="text-sm text-green-600 dark:text-green-400">
                    I'll analyze your past emails to learn your writing style and tone for better replies.
                  </p>
                </div>
              </div>
            </Card>

            <div className="space-y-4">
              <div className="text-center">
                <Download className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold">Analyze Your Email Style</h3>
                <p className="text-muted-foreground mb-4">
                  I'll look at your recent sent emails to understand:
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
                disabled={isLearningTone || !emailService.isConfigured()}
                className="w-full"
              >
                {isLearningTone ? "Analyzing Emails..." : "Learn My Email Tone"}
              </Button>

              {!emailService.isConfigured() && (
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