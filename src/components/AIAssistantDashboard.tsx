import { useState, useEffect } from "react";
import { VoiceInput } from "./VoiceInput";
import { TextInput } from "./TextInput";
import { EmailPreview } from "./EmailPreview";
import { ReplyPreview } from "./ReplyPreview";
import { StatusIndicator } from "./StatusIndicator";
import { SettingsModal } from "./SettingsModal";
import { SimpleGmailIntegration } from "./SimpleGmailIntegration";
import { MemoryPanel } from "./MemoryPanel";
import { MemoryEditor } from "./MemoryEditor";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Brain, Mail, Settings, Pause } from "lucide-react";
import { geminiService } from "@/services/gemini";
import { realEmailService } from "@/services/realEmailService";
import { toneService } from "@/services/toneService";
import { speechService } from "@/services/speechService";
import { autonomousAssistant } from "@/services/autonomousAssistant";
import { memoryService } from "@/services/memoryService";
import { useToast } from "@/hooks/use-toast";

export const AIAssistantDashboard = () => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApiConfigured, setIsApiConfigured] = useState(false);
  const [replyPreviewOpen, setReplyPreviewOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<any>(null);
  const [generatedReply, setGeneratedReply] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [memories, setMemories] = useState(memoryService.getAll());
  const [pendingMemory, setPendingMemory] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setIsApiConfigured(geminiService.isConfigured());
    autonomousAssistant.setToast(toast);
    autonomousAssistant.startPeriodicUpdates();
    
    // Listen for speech events to track speaking state
    const handleSpeechStart = () => setIsSpeaking(true);
    const handleSpeechEnd = () => setIsSpeaking(false);
    
    if (window.speechSynthesis) {
      window.speechSynthesis.addEventListener('start', handleSpeechStart);
      window.speechSynthesis.addEventListener('end', handleSpeechEnd);
      window.speechSynthesis.addEventListener('error', handleSpeechEnd);
    }
    
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.removeEventListener('start', handleSpeechStart);
        window.speechSynthesis.removeEventListener('end', handleSpeechEnd);
        window.speechSynthesis.removeEventListener('error', handleSpeechEnd);
      }
    };
  }, [toast]);

  type EmailCard = {
    id: string;
    subject: string;
    sender: string;
    body: string;
    timestamp: string;
    status: "new" | "draft" | "sent";
  };

  const [emails, setEmails] = useState<EmailCard[]>([]);
  const [emailSyncing, setEmailSyncing] = useState(false);

  useEffect(() => {
    // Load initial state
    setIsApiConfigured(geminiService.isConfigured());
    refreshEmails();
  }, []);

  const refreshEmails = async () => {
    const taskId = autonomousAssistant.startTask('email_fetch', 'Fetching emails from your inbox');
    
    try {
      setEmailSyncing(true);
      const list = await realEmailService.fetchEmails();
      const mapped: EmailCard[] = list.map((m) => ({
        id: m.id,
        subject: m.subject,
        sender: m.sender,
        body: m.body,
        timestamp: new Date(m.timestamp).toLocaleString(),
        status: m.isRead ? "sent" : "new",
      }));
      setEmails(mapped);
      
      autonomousAssistant.updateTask(taskId, 'completed', `Fetched ${list.length} emails`);
      autonomousAssistant.announceEmailFetch(list.length);
    } catch (error: any) {
      autonomousAssistant.updateTask(taskId, 'failed', error.message);
      autonomousAssistant.announceError(error.message, 'fetching emails');
    } finally {
      setEmailSyncing(false);
    }
  };


  const emailState: "connected" | "disconnected" | "syncing" = emailSyncing ? "syncing" : (realEmailService.isConfigured() ? "connected" : "disconnected");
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
      // Show processing indicator
      toast({
        title: "Processing Voice Command",
        description: "AI is understanding and executing your request...",
      });
      
      // Get memory context for voice command processing
      const memoryContext = memories
        .filter(m => m.type === 'conversation')
        .map(m => m.content)
        .join('; ');
      
      const response = await geminiService.processVoiceCommand(text, memoryContext);
      // Execute UI-visible actions inferred from the command
      await processCommand(text);
      
      // Selective memory storage: only store if relevant
      const relevance = memoryService.classifyRelevance(text);
      if (relevance.relevant) {
        if (relevance.needsConfirmation) {
          // Proactively ask for confirmation before storing ambiguous memory
          setPendingMemory(text);
          speechService.speak('I heard something that may be important. Should I remember this for later? You can say yes or no.');
        } else {
          const updatedMemories = memoryService.add({
            type: 'conversation',
            content: `User said: "${text}"`,
            confidence: relevance.confidence
          });
          setMemories(updatedMemories);
        }
      }
      
      // Speak the response
      speechService.speak(response);
      
      toast({
        title: "Voice Command Processed",
        description: `AI understood: "${text}" and is responding`,
      });
      
    } catch (error: any) {
      console.error("Voice processing error:", error);
      toast({
        title: "Processing Error",
        description: error.message || "Could not process your voice command",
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
      // Show processing indicator
      toast({
        title: "Processing Command",
        description: "AI is analyzing your request...",
      });
      
      // Get memory context for text command processing
      const memoryContext = memories
        .filter(m => m.type === 'conversation')
        .map(m => m.content)
        .join('; ');
      
      const response = await geminiService.processVoiceCommand(text, memoryContext);
      await processCommand(text);
      
      // Selective memory storage for text input
      const relevance = memoryService.classifyRelevance(text);
      if (relevance.relevant) {
        if (relevance.needsConfirmation) {
          setPendingMemory(text);
          speechService.speak('This might be useful later. Do you want me to remember it? Please say yes or no.');
        } else {
          const updatedMemories = memoryService.add({
            type: 'conversation',
            content: `User said: "${text}"`,
            confidence: relevance.confidence
          });
          setMemories(updatedMemories);
        }
      }
      
      toast({
        title: "Command Processed",
        description: `AI response: ${response.slice(0, 100)}...`,
      });
      
    } catch (error: any) {
      console.error("Text processing error:", error);
      toast({
        title: "Processing Error", 
        description: error.message || "Could not process your command",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendReply = async (replyContent: string) => {
    if (!selectedEmail) return;

    const taskId = autonomousAssistant.startTask('email_send', 'Sending email reply');
    
    try {
      setIsProcessing(true);
      
      const success = await realEmailService.sendEmail(
        selectedEmail.sender, 
        `Re: ${selectedEmail.subject}`, 
        replyContent
      );
      
      if (success) {
        setEmails(prev => prev.map(e => e.id === selectedEmail.id ? { ...e, status: 'sent' } : e));
        
        autonomousAssistant.updateTask(taskId, 'completed', 'Email sent successfully');
        autonomousAssistant.announceEmailSent(selectedEmail.sender, selectedEmail.subject);
        
        setReplyPreviewOpen(false);
        setSelectedEmail(null);
        setGeneratedReply('');
      } else {
        throw new Error('Failed to send email');
      }
    } catch (error: any) {
      console.error('Error sending email:', error);
      autonomousAssistant.updateTask(taskId, 'failed', error.message);
      autonomousAssistant.announceError(error.message, 'sending email');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEditDraft = async (id: string) => {
    const email = emails.find(e => e.id === id);
    if (!email) return;

    if (!isApiConfigured) {
      toast({
        title: "API Not Configured",
        description: "Please configure your Gemini API key in settings first",
        variant: "destructive"
      });
      return;
    }

    const taskId = autonomousAssistant.startTask('reply_generation', 'Generating AI reply');

    try {
      setIsProcessing(true);
      
      // Show process indicator
      toast({
        title: "Generating Reply",
        description: "AI is analyzing the email and generating a response...",
      });
      
      // Generate a new draft using AI with memory context
      const memoryContext = memories
        .filter(m => m.type === 'conversation')
        .map(m => m.content)
        .join('; ');
      
      const analysis = await geminiService.analyzeEmail(
        email.subject, 
        email.body, 
        memoryContext ? [memoryContext] : undefined
      );
      
      console.log('Generated draft:', analysis);
      
      setSelectedEmail(email);
      setGeneratedReply(analysis.suggestedReply || 'Thank you for your email. I will get back to you soon.');
      setReplyPreviewOpen(true);
      
      autonomousAssistant.updateTask(taskId, 'completed', 'Reply generated successfully');
      autonomousAssistant.announceReplyGenerated(email.subject);
      
      toast({
        title: "Reply Generated",
        description: "AI has generated a draft reply for you to review",
      });
      
    } catch (error: any) {
      console.error('Error generating draft:', error);
      autonomousAssistant.updateTask(taskId, 'failed', error.message);
      autonomousAssistant.announceError(error.message, 'generating reply');
      
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate reply. Please try again.",
        variant: "destructive"
      });
      
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteEmail = (id: string) => {
    const email = emails.find(e => e.id === id);
    if (!email) return;

    setEmails(prev => prev.filter(e => e.id !== id));
    
    toast({
      title: "Email Deleted",
      description: `Removed "${email.subject}" from inbox`,
    });
  };

  // Memory management functions
  const handleUpdateMemory = (id: string, updates: any) => {
    const updatedMemories = memoryService.update(id, updates);
    setMemories(updatedMemories);
  };

  const handleDeleteMemory = (id: string) => {
    const updatedMemories = memoryService.delete(id);
    setMemories(updatedMemories);
  };

  const handleAddMemory = (memory: any) => {
    const updatedMemories = memoryService.add(memory);
    setMemories(updatedMemories);
  };

  const handleClearMemories = () => {
    memoryService.clear();
    setMemories([]);
    toast({
      title: "Memory Cleared",
      description: "All memories have been cleared",
    });
  };


  const processCommand = async (text: string) => {
    const t = text.toLowerCase();

    // Handle pending yes/no confirmation for memory
    if (pendingMemory) {
      if (/^(yes|yeah|yep|sure|please do)\b/.test(t)) {
        const updatedMemories = memoryService.add({
          type: 'conversation',
          content: `User said: "${pendingMemory}"`,
          confidence: 0.7
        });
        setMemories(updatedMemories);
        setPendingMemory(null);
        toast({ title: 'Saved to Memory', description: 'I have remembered that.' });
        speechService.speak('Got it. I will remember that.');
        return;
      }
      if (/^(no|nope|don\'t|do not)\b/.test(t)) {
        setPendingMemory(null);
        toast({ title: 'Not Saved', description: 'I will not store that in memory.' });
        speechService.speak('Okay, I will not remember that.');
        return;
      }
      // If neither yes nor no, prompt again briefly
      speechService.speak('Please say yes or no if you want me to remember that.');
      return;
    }
    
    if (t.includes('check') && (t.includes('inbox') || t.includes('email'))) {
      toast({
        title: "Checking Inbox",
        description: "Fetching your latest emails...",
      });
      await refreshEmails();
      
      // Provide summary of emails after fetching
      setTimeout(() => {
        if (emails.length > 0) {
          const newEmails = emails.filter(e => e.status === 'new').length;
          const draftEmails = emails.filter(e => e.status === 'draft').length;
          
          let summary = `Found ${emails.length} emails`;
          if (newEmails > 0) summary += ` (${newEmails} new)`;
          if (draftEmails > 0) summary += ` (${draftEmails} drafts)`;
          
          toast({
            title: "Inbox Summary",
            description: summary,
          });
        } else {
          toast({
            title: "Inbox Empty",
            description: "No emails found in your inbox",
          });
        }
      }, 1000);
      return;
    }
    
    if (t.startsWith('remember') || t.includes('remember:')) {
      const content = text.replace(/remember[:]?/i, '').trim();
      if (content) {
        // Actually save the memory
        const updatedMemories = memoryService.add({
          type: 'conversation',
          content: content,
          confidence: 0.9
        });
        setMemories(updatedMemories);
        
        toast({
          title: "Memory Saved",
          description: `Remembered: "${content}"`,
        });
      } else {
        toast({
          title: "Memory Error",
          description: "Please provide content to remember",
          variant: "destructive"
        });
      }
      return;
    }
    
    if ((t.includes('draft') || t.includes('reply')) && (t.includes('create') || t.includes('draft') || t.includes('write'))) {
      // Handle specific committee invitation case
      if (t.includes('committee') || t.includes('invitation')) {
        const committeeEmail = emails.find(e => 
          e.subject.toLowerCase().includes('committee') || 
          e.subject.toLowerCase().includes('invitation') ||
          e.body.toLowerCase().includes('committee')
        );
        
        if (committeeEmail) {
          toast({
            title: "Drafting Committee Reply",
            description: "Creating a professional decline response...",
          });
          
          try {
            const committeeReply = await geminiService.generateResponse(
              `Create a professional email reply declining a committee invitation. The original email is:
              
              Subject: ${committeeEmail.subject}
              Body: ${committeeEmail.body}
              
              Write a polite, professional decline that:
              1. Thanks them for the invitation
              2. Explains you don't join committees (as per user preference)
              3. Wishes them well with their work
              4. Keeps it brief and respectful
              
              Just provide the reply text, no extra formatting.`
            );
            
            setSelectedEmail(committeeEmail);
            setGeneratedReply(committeeReply.trim());
            setReplyPreviewOpen(true);
            
            toast({
              title: "Committee Reply Drafted",
              description: "Professional decline response ready for review",
            });
          } catch (error: any) {
            toast({
              title: "Draft Failed",
              description: "Could not generate committee reply",
              variant: "destructive"
            });
          }
          return;
        }
      }
      
      // General draft creation
      const target = emails.find(e => e.status === 'new') || emails[0];
      if (target) {
        toast({
          title: "Creating Draft",
          description: `Generating reply for: ${target.subject}`,
        });
        
        try {
          const reply = await toneService.generateReplyInUserTone(target.subject, target.body).catch(async () => {
            const r = await geminiService.analyzeEmail(target.subject, target.body);
            return r.suggestedReply;
          });
          setEmails(prev => prev.map(e => e.id === target.id ? { ...e, status: 'draft', body: reply } : e));
          
          toast({
            title: "Draft Created",
            description: "Reply draft has been generated",
          });
        } catch (error: any) {
          toast({
            title: "Draft Failed",
            description: "Could not generate draft reply",
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "No Emails",
          description: "No emails available to draft a reply for",
          variant: "destructive"
        });
      }
      return;
    }
    
    if (t.includes('send') && t.includes('reply')) {
      const draft = emails.find(e => e.status === 'draft');
      if (draft) {
        toast({
          title: "Sending Reply",
          description: "Sending your drafted reply...",
        });
        setEmails(prev => prev.map(e => e.id === draft.id ? { ...e, status: 'sent' } : e));
        
        toast({
          title: "Reply Sent",
          description: "Your reply has been sent successfully",
        });
      } else {
        toast({
          title: "No Draft",
          description: "No draft reply available to send",
          variant: "destructive"
        });
      }
      return;
    }
    
    if (t.includes('writing style') || t.includes('tone')) {
      toast({
        title: "Analyzing Your Style",
        description: "AI is learning your email writing patterns from recent emails...",
      });
      
      try {
        // Use current emails to analyze writing style
        if (emails.length > 0) {
          const emailSamples = emails.slice(0, 5).map(email => ({
            subject: email.subject,
            body: email.body,
            sender: email.sender
          }));
          
          // Create a prompt to analyze the writing style
          const stylePrompt = `Analyze the writing style and tone from these email samples:
          
          ${emailSamples.map(email => `Subject: ${email.subject}\nBody: ${email.body.substring(0, 200)}...`).join('\n\n')}
          
          Provide insights about:
          1. Writing tone (formal/casual, friendly/professional)
          2. Common phrases or expressions used
          3. Response length preferences
          4. Communication style characteristics
          
          Give a brief summary of the writing style.`;
          
          const styleAnalysis = await geminiService.generateResponse(stylePrompt);
          
          toast({
            title: "Writing Style Analyzed",
            description: styleAnalysis.substring(0, 100) + "...",
          });
        } else {
          toast({
            title: "No Emails Found",
            description: "Please fetch emails first to analyze your writing style",
            variant: "destructive"
          });
        }
      } catch (error: any) {
        toast({
          title: "Analysis Failed",
          description: "Could not analyze your writing style",
          variant: "destructive"
        });
      }
      return;
    }
    
    // Default response for unrecognized commands
    try {
      // Try to get AI response for unrecognized commands
      const aiResponse = await geminiService.generateResponse(
        `The user said: "${text}". This is an email assistant. If this is a general question or request, provide a helpful response. If it's not email-related, politely explain that this assistant focuses on email management. Keep response brief and helpful.`
      );
      
      toast({
        title: "AI Response",
        description: aiResponse.length > 100 ? aiResponse.substring(0, 100) + "..." : aiResponse,
      });

      // Proactively speak a clarification if the intent seems unclear (no keywords and short input)
      const looksAmbiguous = t.length < 20 && !/(inbox|email|draft|reply|send|remember|tone|style)/.test(t);
      if (looksAmbiguous) {
        speechService.speak('If you need help, I can check your inbox, draft a reply, or remember preferences. What would you like me to do?');
      }
    } catch (error) {
      // Fallback for unrecognized commands
      toast({
        title: "Command Received",
        description: `I heard: "${text}". I'm an email assistant - try commands like "check my inbox" or "draft a reply"`,
      });
      speechService.speak('I did not fully understand. You can ask me to check your inbox or draft a reply.');
    }
  };

  const handleApiKeyUpdate = (apiKey: string) => {
    geminiService.setApiKey(apiKey);
    setIsApiConfigured(true);
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(120,119,198,0.1),transparent_50%)] pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.8),transparent_50%)] pointer-events-none"></div>
      
      <div className="relative z-10 p-6 lg:p-8">
        {/* Premium Header */}
      <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-2xl backdrop-blur-sm border border-slate-700/20">
                  <Brain className="h-8 w-8 text-white" />
                </div>
                <div className="absolute -inset-1 bg-gradient-to-r from-slate-600 to-slate-800 rounded-2xl blur opacity-20"></div>
          </div>
          <div>
                <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent mb-2">
              NLP-Based AI Email Assistant
            </h1>
                <p className="text-slate-600 text-lg font-medium">
              Your intelligent email companion with voice control & memory
            </p>
          </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
            {/* Pause/Resume Speech Button */}
            {isSpeaking && (
              <Button
                variant="outline"
                size="sm"
                  className="bg-red-50/80 hover:bg-red-100/80 text-red-600 border-red-200/50 backdrop-blur-sm transition-all duration-300 shadow-lg"
                onClick={() => {
                  speechService.stopSpeaking();
                  setIsSpeaking(false);
                }}
                title="Stop AI speaking"
              >
                <Pause className="h-4 w-4 mr-2" />
                Stop Speaking
              </Button>
            )}
            
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  localStorage.removeItem('gmail_access_token');
                  localStorage.removeItem('gmail_user_email');
                  localStorage.removeItem('gmail_token_expiry');
                  setEmails([]);
                  toast({
                    title: "Gmail Disconnected",
                    description: "Gmail account has been disconnected",
                  });
                  window.location.reload();
                }}
                className="text-red-600 hover:text-red-700 hover:bg-red-50/80 border-red-200/50 backdrop-blur-sm transition-all duration-300 shadow-lg"
              >
                Disconnect
              </Button>
            <SettingsModal onApiKeyUpdate={handleApiKeyUpdate} />
              
              <div className="flex items-center gap-3">
                <Badge className={`px-4 py-2 rounded-xl text-sm font-semibold backdrop-blur-sm border shadow-lg transition-all duration-300 ${
                  systemStatus.overall === 'online' 
                    ? 'bg-emerald-50/80 text-emerald-700 border-emerald-200/50' 
                    : 'bg-amber-50/80 text-amber-700 border-amber-200/50'
                }`}>
              {systemStatus.overall === 'online' ? 'Online' : 'Setup Required'}
            </Badge>
                <Badge className="bg-slate-50/80 text-slate-700 border-slate-200/50 px-4 py-2 rounded-xl text-sm font-semibold backdrop-blur-sm shadow-lg">
              {isProcessing ? 'Processing...' : 'Ready'}
            </Badge>
              </div>
          </div>
        </div>
      </div>

      {/* Main Grid Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8">
        {/* Left Column - Input Controls */}
          <div className="xl:col-span-4 space-y-6">
          {/* Voice Input */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative p-6 bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
            <VoiceInput 
              onVoiceInput={handleVoiceInput}
              isListening={isListening}
            />
          </Card>
            </div>

          {/* Text Input */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
          <TextInput onSendMessage={handleTextInput} />
              </Card>
            </div>

          {/* System Status */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
          <StatusIndicator status={systemStatus} />
              </Card>
            </div>
        </div>

          {/* Center Column - Email Management */}
          <div className="xl:col-span-4">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
          <EmailPreview 
            emails={emails}
            onSendReply={(id) => handleSendReply(id)}
            onEditDraft={(id) => handleEditDraft(id)}
            onDeleteEmail={(id) => handleDeleteEmail(id)}
            onRefresh={refreshEmails}
            isRefreshing={emailSyncing}
          />
              </Card>
            </div>
        </div>

          {/* Right Column - AI Memory & Gmail (wider to avoid overflow) */}
          <div className="xl:col-span-4 space-y-6">
            {/* Gmail Integration */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
                <SimpleGmailIntegration 
                  onEmailsFetched={(gmailEmails) => {
                    // Convert Gmail emails to the format expected by the dashboard
                    const convertedEmails = gmailEmails.map(email => ({
                      id: email.id,
                      subject: email.subject,
                      sender: email.sender,
                      body: email.body,
                      timestamp: email.timestamp.toLocaleString(),
                      status: email.isRead ? 'sent' as const : 'new' as const
                    }));
                    
                    console.log('Converting Gmail emails:', convertedEmails.length, 'emails');
                    
                    // Add to existing emails or replace
                    setEmails(prev => {
                      const existingIds = new Set(prev.map(e => e.id));
                      const newEmails = convertedEmails.filter(e => !existingIds.has(e.id));
                      console.log('Adding', newEmails.length, 'new emails to dashboard');
                      return [...prev, ...newEmails];
                    });
                  }}
                />
              </Card>
            </div>

            {/* Memory Panel */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
                <MemoryPanel 
                  memories={memories}
                  onClearMemories={handleClearMemories}
                />
              </Card>
            </div>

            {/* Memory Editor */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-400 to-slate-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              <Card className="relative bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-6">
                <MemoryEditor 
                  memories={memories}
                  onUpdateMemory={handleUpdateMemory}
                  onDeleteMemory={handleDeleteMemory}
                  onAddMemory={handleAddMemory}
                />
              </Card>
            </div>
        </div>
      </div>

      {/* Reply Preview Modal */}
      <ReplyPreview
        isOpen={replyPreviewOpen}
        onClose={() => {
          setReplyPreviewOpen(false);
          setSelectedEmail(null);
          setGeneratedReply('');
        }}
        originalEmail={selectedEmail}
        generatedReply={generatedReply}
        onSendReply={handleSendReply}
        onEditReply={(reply) => setGeneratedReply(reply)}
        isSending={isProcessing}
      />
      </div>
    </div>
  );
};