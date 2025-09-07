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
import { memoryService, MemoryItem as AIMemoryItem } from "@/services/memoryService";

export const AIAssistantDashboard = () => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApiConfigured, setIsApiConfigured] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsApiConfigured(geminiService.isConfigured());
  }, []);

  type EmailCard = {
    id: string;
    subject: string;
    sender: string;
    body: string;
    timestamp: string;
    status: "new" | "draft" | "sent";
  };

  const [emails, setEmails] = useState<EmailCard[]>([]);
  const [memories, setMemories] = useState<AIMemoryItem[]>([]);
  const [emailSyncing, setEmailSyncing] = useState(false);

  useEffect(() => {
    // Load initial state
    setIsApiConfigured(geminiService.isConfigured());
    setMemories(memoryService.getAll());
    refreshEmails();
  }, []);

  const refreshEmails = async () => {
    try {
      setEmailSyncing(true);
      const list = await emailService.fetchEmails();
      const mapped: EmailCard[] = list.map((m) => ({
        id: m.id,
        subject: m.subject,
        sender: m.sender,
        body: m.body,
        timestamp: new Date(m.timestamp).toLocaleString(),
        status: m.isRead ? "sent" : "new",
      }));
      setEmails(mapped);
    } finally {
      setEmailSyncing(false);
    }
  };

  const addMemory = (type: AIMemoryItem["type"], content: string, confidence = 0.9) => {
    const next = memoryService.add({ type, content, confidence });
    setMemories(next);
  };

  const emailState: "connected" | "disconnected" | "syncing" = emailSyncing ? "syncing" : (emailService.isConfigured() ? "connected" : "disconnected");
  const systemStatus = {
    stt: speechService.isRecognitionSupported() ? "connected" as const : "disconnected" as const,
    tts: "connected" as const,
    llm: isApiConfigured ? "connected" as const : "disconnected" as const,
    email: emailState,
    memory: isProcessing ? "updating" as const : "connected" as const,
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
      // Execute UI-visible actions inferred from the command
      await processCommand(text);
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
      await processCommand(text);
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

  const handleSendReply = async (id: string) => {
    setEmails(prev => prev.map(e => e.id === id ? { ...e, status: 'sent' } : e));
    addMemory('conversation', `Sent reply for email #${id}`);
  };

  const handleEditDraft = (id: string) => {
    addMemory('draft', `Editing draft for email #${id}`, 0.8);
  };

  const processCommand = async (text: string) => {
    const t = text.toLowerCase();
    if (t.includes('check') && (t.includes('inbox') || t.includes('email'))) {
      await refreshEmails();
      addMemory('conversation', 'Checked inbox');
      return;
    }
    if (t.startsWith('remember') || t.includes('remember:')) {
      const content = text.replace(/remember[:]?/i, '').trim() || text.trim();
      addMemory('preference', content, 0.95);
      return;
    }
    if ((t.includes('draft') || t.includes('reply')) && (t.includes('create') || t.includes('draft') || t.includes('write'))) {
      const target = emails.find(e => e.status === 'new') || emails[0];
      if (target) {
        try {
          const reply = await toneService.generateReplyInUserTone(target.subject, target.body).catch(async () => {
            const r = await geminiService.analyzeEmail(target.subject, target.body);
            return r.suggestedReply;
          });
          setEmails(prev => prev.map(e => e.id === target.id ? { ...e, status: 'draft', body: reply } : e));
          addMemory('draft', `Drafted reply for: ${target.subject}`);
        } catch {
          addMemory('draft', `Drafted reply for: ${target.subject}`, 0.6);
        }
      }
      return;
    }
    if (t.includes('send') && t.includes('reply')) {
      const draft = emails.find(e => e.status === 'draft');
      if (draft) {
        setEmails(prev => prev.map(e => e.id === draft.id ? { ...e, status: 'sent' } : e));
        addMemory('conversation', `Sent reply for: ${draft.subject}`);
      }
      return;
    }
    if (t.includes('writing style') || t.includes('tone')) {
      const past = await emailService.fetchPastEmails(30);
      const samples = past.map(p => ({ id: p.id, subject: p.subject, body: p.body, timestamp: p.timestamp }));
      const profile = await toneService.analyzeToneFromEmails(samples as any);
      addMemory('preference', `Tone learned: ${profile.formality}, ${profile.responseLength}. Confidence ${Math.round(profile.confidence*100)}%`);
      return;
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
            <EmailIntegrationModal 
              onEmailConnected={() => { addMemory('conversation', 'Email account connected'); refreshEmails(); }} 
              onToneLearned={() => { addMemory('preference', 'Email tone learned'); }} 
            />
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
            emails={emails}
            onSendReply={(id) => handleSendReply(id)}
            onEditDraft={(id) => handleEditDraft(id)}
          />
        </div>

        {/* Right Column - AI Memory */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          <MemoryPanel memories={memories} />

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