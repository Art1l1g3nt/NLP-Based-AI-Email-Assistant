import { useState, useEffect } from "react";
import { VoiceInput } from "./VoiceInput";
import { TextInput } from "./TextInput";
import { EmailPreview } from "./EmailPreview";
import { MemoryPanel } from "./MemoryPanel";
import { StatusIndicator } from "./StatusIndicator";
import { SettingsModal } from "./SettingsModal";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Mail, Zap, Settings } from "lucide-react";
import { geminiService } from "@/services/gemini";
import { emailService } from "@/services/emailService";
import { toneService } from "@/services/toneService";
import { EmailIntegrationModal } from "./EmailIntegrationModal";
import { speechService } from "@/services/speechService";
import { useToast } from "@/hooks/use-toast";

export const AIAssistantDashboard = () => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApiConfigured, setIsApiConfigured] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsApiConfigured(geminiService.isConfigured());
  }, []);

  // Mock data
  const mockEmails = [
    {
      id: "1",
      subject: "Invitation to Join Music Committee",
      sender: "committees@university.edu",
      body: "We would love to have you join our music committee this semester. We meet weekly on Thursdays...",
      timestamp: "2 hours ago",
      status: "new" as const
    },
    {
      id: "2", 
      subject: "Re: Music Committee Invitation",
      sender: "me@example.com",
      body: "Thanks for your message. I'm not looking to join a committee at this time.",
      timestamp: "Draft saved",
      status: "draft" as const
    },
    {
      id: "3",
      subject: "Project Meeting Tomorrow",
      sender: "team@company.com", 
      body: "Confirming our project meeting for tomorrow at 2 PM in the conference room...",
      timestamp: "Yesterday",
      status: "sent" as const
    }
  ];

  const mockMemories = [
    {
      id: "1",
      type: "preference" as const,
      content: "User does not want to join committees this year",
      timestamp: "Today, 3:24 PM",
      confidence: 0.95
    },
    {
      id: "2", 
      type: "conversation" as const,
      content: "User prefers polite but direct email responses",
      timestamp: "Yesterday, 2:15 PM", 
      confidence: 0.87
    },
    {
      id: "3",
      type: "draft" as const,
      content: "Generated committee decline template",
      timestamp: "Today, 3:25 PM",
      confidence: 0.92
    }
  ];

  const systemStatus = {
    stt: speechService.isRecognitionSupported() ? "connected" as const : "disconnected" as const,
    tts: "connected" as const, 
    llm: isApiConfigured ? "connected" as const : "disconnected" as const,
    email: "syncing" as const,
    memory: "connected" as const,
    overall: (isApiConfigured && speechService.isRecognitionSupported()) ? "online" as const : "offline" as const
  };

  const handleVoiceInput = async (text: string) => {
    if (!isApiConfigured) {
      toast({
        title: "Setup Required",
        description: "Please configure your Gemini API key first",
        variant: "destructive"
      });
      return;
    }

    setIsListening(true);
    setIsProcessing(true);
    
    try {
      const response = await geminiService.processVoiceCommand(text);
      
      // Speak the response
      speechService.speak(response);
      
      toast({
        title: "Voice Command Processed",
        description: `You said: "${text}"`,
      });
      
    } catch (error) {
      console.error("Voice processing error:", error);
      toast({
        title: "Processing Error",
        description: "Could not process your voice command",
        variant: "destructive"
      });
    } finally {
      setIsListening(false);
      setIsProcessing(false);
    }
  };

  const handleTextInput = async (text: string) => {
    if (!isApiConfigured) {
      toast({
        title: "Setup Required",
        description: "Please configure your Gemini API key first",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    
    try {
      const response = await geminiService.processVoiceCommand(text);
      
      toast({
        title: "Command Processed",
        description: `Response: ${response.slice(0, 100)}...`,
      });
      
    } catch (error) {
      console.error("Text processing error:", error);
      toast({
        title: "Processing Error", 
        description: "Could not process your command",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApiKeyUpdate = (apiKey: string) => {
    geminiService.setApiKey(apiKey);
    setIsApiConfigured(true);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-primary shadow-glow">
            <Brain className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              AI Email Assistant
            </h1>
            <p className="text-muted-foreground">
              Your intelligent email companion with voice control & memory
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <EmailIntegrationModal onEmailConnected={() => {}} onToneLearned={() => {}} />
            <SettingsModal onApiKeyUpdate={handleApiKeyUpdate} />
            <Badge className={`${systemStatus.overall === 'online' ? 'bg-status-success/20 text-status-success border-status-success/30' : 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30'}`}>
              {systemStatus.overall === 'online' ? 'Online' : 'Setup Required'}
            </Badge>
            <Badge className="bg-memory-accent/20 text-memory-accent border-memory-accent/30">
              {isProcessing ? 'Processing...' : 'Ready'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Column - Input Controls */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Voice Input */}
          <Card className="p-6 bg-gradient-glow backdrop-blur-sm border-border/50">
            <VoiceInput 
              onVoiceInput={handleVoiceInput}
              isListening={isListening}
            />
          </Card>

          {/* Text Input */}
          <TextInput onSendMessage={handleTextInput} />

          {/* System Status */}
          <StatusIndicator status={systemStatus} />
        </div>

        {/* Center Column - Email Management */}
        <div className="col-span-12 lg:col-span-5 space-y-6">
          <EmailPreview 
            emails={mockEmails}
            onSendReply={(id) => console.log("Send reply:", id)}
            onEditDraft={(id) => console.log("Edit draft:", id)}
          />
        </div>

        {/* Right Column - AI Memory */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          <MemoryPanel memories={mockMemories} />

          {/* Quick Stats */}
          <Card className="p-4 bg-card/50 backdrop-blur-sm border-border/50">
            <div className="space-y-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Zap className="h-4 w-4 text-accent" />
                Quick Stats
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Emails processed</span>
                  <span className="font-medium text-primary">42</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Response accuracy</span>
                  <span className="font-medium text-status-success">94%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Memory items</span>
                  <span className="font-medium text-memory-accent">127</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Active integrations</span>
                  <span className="font-medium text-secondary">3</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};