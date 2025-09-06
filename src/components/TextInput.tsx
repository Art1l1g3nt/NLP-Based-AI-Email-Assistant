import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Send, Command, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface TextInputProps {
  onSendMessage?: (message: string) => void;
  placeholder?: string;
  className?: string;
}

export const TextInput = ({ 
  onSendMessage, 
  placeholder = "Type your command or question...", 
  className 
}: TextInputProps) => {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (message.trim() && onSendMessage) {
      onSendMessage(message.trim());
      setMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    "Check my email inbox",
    "Draft a reply to the committee invitation",
    "Remember: I don't join committees",
    "What's my email writing style?"
  ];

  return (
    <Card className={cn("p-4 bg-card/50 backdrop-blur-sm border-border/50", className)}>
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-3">
          <Command className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Command Input</h3>
          <Sparkles className="h-4 w-4 text-accent ml-auto" />
        </div>

        <div className="relative">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="min-h-[100px] resize-none bg-input/50 border-border/50 focus:border-primary/50 focus:ring-primary/20"
          />
          
          <Button
            onClick={handleSend}
            disabled={!message.trim()}
            className="absolute bottom-3 right-3 h-8 w-8 p-0 bg-gradient-primary hover:opacity-80 border-0 disabled:opacity-30"
          >
            <Send className="h-4 w-4 text-white" />
          </Button>
        </div>

        <div className="space-y-2">
          <span className="text-xs text-muted-foreground">Quick suggestions:</span>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion, index) => (
              <Button
                key={index}
                onClick={() => setMessage(suggestion)}
                variant="outline"
                size="sm"
                className="text-xs bg-muted/30 border-border/50 hover:border-primary/30 hover:bg-primary/10 text-muted-foreground hover:text-primary"
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};