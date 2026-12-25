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
  const [isListingModels, setIsListingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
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

    if (geminiKey.length < 20) {
      toast({
        title: "Invalid API Key",
        description: "Gemini API key appears to be too short. Please check your key.",
        variant: "destructive"
      });
      return;
    }

    if (!geminiKey.startsWith('AIza')) {
      toast({
        title: "Invalid API Key Format",
        description: "Gemini API keys should start with 'AIza'. Please check your key.",
        variant: "destructive"
      });
      return;
    }

    setIsTestingConnection(true);
    
    try {
      // Try several models in order until one works; store the working model
      const candidateModels = ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite', 'gemini-1.5-flash-8b', 'gemini-1.5-flash', 'gemini-1.5-pro'];
      let lastError: any = null;
      for (const model of candidateModels) {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${geminiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: 'Hello, please respond with "API test successful"' }]
            }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 50,
            }
          })
        });

        if (response.ok) {
          const data = await response.json();
          const ok = !!(data.candidates && data.candidates.length > 0);
          if (ok) {
            localStorage.setItem('gemini_api_key', geminiKey);
            localStorage.setItem('gemini_model', model);
            onApiKeyUpdate?.(geminiKey);
            toast({
              title: 'Success!',
              description: `Gemini API key saved. Using model: ${model}`,
            });
            setIsOpen(false);
            return;
          }
          lastError = new Error('Invalid response from API');
          continue;
        }

        const errorData = await response.json().catch(() => ({}));
        const message = errorData?.error?.message || 'Invalid API key or connection failed';
        lastError = new Error(message);

        if (!(response.status === 404 || response.status === 400)) {
          // For permission/ratelimit errors, fail immediately
          if (response.status === 403) throw new Error('API key access forbidden. Please check permissions.');
          if (response.status === 429) throw new Error('API rate limit exceeded. Please try again later.');
          throw lastError;
        }
        // else try next model
      }

      throw lastError || new Error('No available Gemini models responded successfully.');
    } catch (error: any) {
      console.error('API Key Test Error:', error);
      toast({
        title: "Connection Failed", 
        description: error.message || "Could not verify API key. Please check your key and try again.",
        variant: "destructive"
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const isApiKeyConfigured = geminiKey && geminiKey.length > 20 && geminiKey.startsWith('AIza');

  const handleListModels = async () => {
    if (!geminiKey || geminiKey.length < 20) {
      toast({ title: 'API key required', description: 'Enter your Gemini API key first.', variant: 'destructive' });
      return;
    }
    setIsListingModels(true);
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${geminiKey}`);
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Failed to list models (${response.status})`);
      }
      const data = await response.json();
      console.log('ListModels response:', data);
      const models: string[] = (data.models || [])
        .filter((m: any) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m: any) => m.name?.replace(/^models\//, ''));
      setAvailableModels(models);
      toast({ title: 'Models fetched', description: models.length ? `${models.length} models support generateContent` : 'No models found for generateContent' });
    } catch (e: any) {
      console.error('ListModels error:', e);
      toast({ title: 'Failed to fetch models', description: e.message || 'Unknown error', variant: 'destructive' });
    } finally {
      setIsListingModels(false);
    }
  };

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
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>
                    Get your API key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80">Google AI Studio</a>
                  </p>
                  <p className="text-yellow-600 bg-yellow-50 p-2 rounded border border-yellow-200">
                    <strong>Note:</strong> Make sure to enable the Gemini API in your Google Cloud Console and that your API key has the necessary permissions.
                  </p>
                </div>
              </div>

              <Button 
                onClick={handleSaveApiKey}
                disabled={!geminiKey.trim() || isTestingConnection}
                className="w-full"
              >
                {isTestingConnection ? "Testing Connection..." : "Save & Test Connection"}
              </Button>

              <Button
                onClick={handleListModels}
                disabled={!geminiKey.trim() || isListingModels}
                variant="secondary"
                className="w-full"
              >
                {isListingModels ? 'Fetching models...' : 'List Available Models'}
              </Button>

              {availableModels.length > 0 && (
                <div className="text-xs text-muted-foreground space-y-1 border rounded p-2 bg-background">
                  <div className="font-medium">Models supporting generateContent (v1):</div>
                  <ul className="list-disc pl-5">
                    {availableModels.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {isApiKeyConfigured && (
                <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 dark:bg-green-900/20 p-2 rounded">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    API key configured and ready
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      localStorage.removeItem('gemini_api_key');
                      setGeminiKey('');
                      onApiKeyUpdate?.('');
                      toast({
                        title: "API Key Cleared",
                        description: "Gemini API key has been removed",
                      });
                    }}
                    className="text-red-500 hover:text-red-600 hover:bg-red-50 h-6 px-2 text-xs"
                  >
                    Clear
                  </Button>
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