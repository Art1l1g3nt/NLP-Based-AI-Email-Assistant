import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Volume2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { speechService } from "@/services/speechService";
import { useToast } from "@/hooks/use-toast";

interface VoiceInputProps {
  onVoiceInput?: (text: string) => void;
  isListening?: boolean;
  className?: string;
}

export const VoiceInput = ({ onVoiceInput, isListening = false, className }: VoiceInputProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsSupported(speechService.isRecognitionSupported());
  }, []);

  const handleVoiceToggle = () => {
    if (!isSupported) {
      toast({
        title: "Speech Recognition Unavailable",
        description: "Your browser doesn't support speech recognition. Try Chrome or Edge.",
        variant: "destructive"
      });
      return;
    }

    if (isRecording) {
      speechService.stopListening();
      setIsRecording(false);
      setCurrentTranscript("");
    } else {
      setIsRecording(true);
      setCurrentTranscript("");
      
      speechService.startListening(
        (transcript, isFinal) => {
          setCurrentTranscript(transcript);
          if (isFinal && transcript.trim()) {
            onVoiceInput?.(transcript);
            setIsRecording(false);
            setCurrentTranscript("");
          }
        },
        (error) => {
          console.error("Speech recognition error:", error);
          setIsRecording(false);
          setCurrentTranscript("");
          toast({
            title: "Voice Recognition Error",
            description: "Could not process speech. Please try again.",
            variant: "destructive"
          });
        }
      );
    }
  };

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <Button
        onClick={handleVoiceToggle}
        variant={isRecording ? "secondary" : "default"}
        size="lg"
        disabled={!isSupported}
        className={cn(
          "relative h-16 w-16 rounded-full transition-all duration-300 hover:scale-105",
          "bg-gradient-voice shadow-voice border-0",
          isRecording && "animate-pulse bg-voice-active shadow-lg shadow-voice-active/50",
          isListening && "ring-4 ring-primary/30 ring-offset-4 ring-offset-background",
          !isSupported && "opacity-50 cursor-not-allowed"
        )}
      >
        {!isSupported ? (
          <AlertCircle className="h-6 w-6 text-white" />
        ) : isRecording ? (
          <MicOff className="h-6 w-6 text-white" />
        ) : (
          <Mic className="h-6 w-6 text-white" />
        )}
        
        {/* Pulsing animation when active */}
        {(isRecording || isListening) && (
          <div className="absolute inset-0 rounded-full bg-voice-active/30 animate-ping" />
        )}
      </Button>
      
      <div className="flex flex-col flex-1">
        <span className="text-sm font-medium">
          {!isSupported ? "Not Supported" : 
           isRecording ? "Recording..." : 
           isListening ? "Listening..." : "Voice Input"}
        </span>
        <span className="text-xs text-muted-foreground">
          {!isSupported ? "Browser incompatible" :
           currentTranscript ? currentTranscript :
           isRecording ? "Speak now..." : "Tap to start"}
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