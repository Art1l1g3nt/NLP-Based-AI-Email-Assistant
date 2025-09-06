import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceInputProps {
  onVoiceInput?: (text: string) => void;
  isListening?: boolean;
  className?: string;
}

export const VoiceInput = ({ onVoiceInput, isListening = false, className }: VoiceInputProps) => {
  const [isRecording, setIsRecording] = useState(false);

  const handleVoiceToggle = () => {
    setIsRecording(!isRecording);
    // TODO: Integrate with Faster-Whisper STT
    if (onVoiceInput) {
      onVoiceInput("Voice input detected");
    }
  };

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <Button
        onClick={handleVoiceToggle}
        variant={isRecording ? "secondary" : "default"}
        size="lg"
        className={cn(
          "relative h-16 w-16 rounded-full transition-all duration-300 hover:scale-105",
          "bg-gradient-voice shadow-voice border-0",
          isRecording && "animate-pulse bg-voice-active shadow-lg shadow-voice-active/50",
          isListening && "ring-4 ring-primary/30 ring-offset-4 ring-offset-background"
        )}
      >
        {isRecording ? (
          <MicOff className="h-6 w-6 text-white" />
        ) : (
          <Mic className="h-6 w-6 text-white" />
        )}
        
        {/* Pulsing animation when active */}
        {(isRecording || isListening) && (
          <div className="absolute inset-0 rounded-full bg-voice-active/30 animate-ping" />
        )}
      </Button>
      
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          {isRecording ? "Recording..." : isListening ? "Listening..." : "Voice Input"}
        </span>
        <span className="text-xs text-muted-foreground">
          {isRecording ? "Tap to stop" : "Tap to start"}
        </span>
      </div>
      
      <Button
        variant="ghost"
        size="sm"
        className="ml-auto h-10 w-10 rounded-full bg-muted/50 hover:bg-accent/20"
      >
        <Volume2 className="h-4 w-4 text-accent" />
      </Button>
    </div>
  );
};