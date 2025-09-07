import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Settings, Key, Eye, EyeOff, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SettingsModalProps {
  onApiKeyUpdate?: (apiKey: string) => void;
}

export const SettingsModal = ({ onApiKeyUpdate }: SettingsModalProps) => {
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [showKey, setShowKey] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const { toast } = useToast();

  const handleSaveApiKey = async () => {
    if (!geminiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid Gemini API key",
        variant: "destructive"
      });
      return;
    }

    if (geminiKey.length < 10) {
      toast({
        title: "Invalid API Key",
        description: "Gemini API key appears to be too short",
        variant: "destructive"
      });
      return;
    }

    setIsTestingConnection(true);
    
    try {
      // Test the API key with a simple request
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: 'Say "API key test successful"' }]
          }]
        })
      });

      if (response.ok) {
        localStorage.setItem('gemini_api_key', geminiKey);
        onApiKeyUpdate?.(geminiKey);
        toast({
          title: "Success!",
          description: "Gemini API key saved and tested successfully",
        });
        setIsOpen(false);
      } else {
        throw new Error('Invalid API key or connection failed');
      }
    } catch (error) {
      toast({
        title: "Connection Failed", 
        description: "Could not verify API key. Please check your key and try again.",
        variant: "destructive"
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const isApiKeyConfigured = geminiKey && geminiKey.length > 10;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm"
          className={`gap-2 ${!isApiKeyConfigured ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-600' : 'border-green-500/50 bg-green-500/10 text-green-600'}`}
        >
          {isApiKeyConfigured ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <Settings className="h-4 w-4" />
          {isApiKeyConfigured ? 'Settings' : 'Setup Required'}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            AI Assistant Configuration
          </DialogTitle>
          <DialogDescription>Configure your Gemini API to enable the assistant.</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 pt-4">
          <Card className="p-4 bg-muted/30">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <Key className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Gemini API Configuration</h3>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="gemini-key">API Key</Label>
                <div className="relative">
                  <Input
                    id="gemini-key"
                    type={showKey ? "text" : "password"}
                    placeholder="AIza..."
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Get your API key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google AI Studio</a>
                </p>
              </div>

              <Button 
                onClick={handleSaveApiKey}
                disabled={!geminiKey.trim() || isTestingConnection}
                className="w-full"
              >
                {isTestingConnection ? "Testing Connection..." : "Save & Test Connection"}
              </Button>
              
              {isApiKeyConfigured && (
                <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 dark:bg-green-900/20 p-2 rounded">
                  <CheckCircle className="h-4 w-4" />
                  API key configured and ready
                </div>
              )}
            </div>
          </Card>
          
          <Card className="p-4 bg-muted/30">
            <h4 className="font-semibold mb-2">What This Enables:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Voice-to-text transcription</li>
              <li>• Intelligent email analysis</li>
              <li>• Automated reply generation</li>
              <li>• Memory-based learning</li>
              <li>• Natural language processing</li>
            </ul>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};