import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Volume2, AlertCircle, Pause, Play } from "lucide-react";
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
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsSupported(speechService.isRecognitionSupported());
    
    // Listen for speech events to track speaking state
    const handleSpeechStart = () => setIsSpeaking(true);
    const handleSpeechEnd = () => setIsSpeaking(false);
    
    // Add event listeners for speech synthesis events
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
    <div className={cn("flex items-center gap-6", className)}>
      <div className="relative">
        <div className={cn(
          "absolute -inset-2 bg-gradient-to-r from-slate-400 to-slate-600 rounded-full blur transition-all duration-300",
          isRecording ? "opacity-60 animate-pulse" : "opacity-20"
        )}></div>
        <Button
          onClick={handleVoiceToggle}
          variant={isRecording ? "secondary" : "default"}
          size="lg"
          disabled={!isSupported}
          className={cn(
            "relative h-20 w-20 rounded-full transition-all duration-300 hover:scale-105 shadow-2xl",
            isRecording 
              ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 animate-pulse" 
              : "bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 hover:from-slate-800 hover:via-slate-700 hover:to-slate-800",
            isListening && "ring-4 ring-slate-400/30 ring-offset-4 ring-offset-background scale-110",
            !isSupported && "opacity-50 cursor-not-allowed"
          )}
        >
          {!isSupported ? (
            <AlertCircle className="h-8 w-8 text-white" />
          ) : isRecording ? (
            <MicOff className="h-8 w-8 text-white" />
          ) : (
            <Mic className="h-8 w-8 text-white" />
          )}
          
          {/* Pulsing animation when active */}
          {(isRecording || isListening) && (
            <div className="absolute inset-0 rounded-full bg-white/30 animate-ping" />
          )}
        </Button>
      </div>
      
      <div className="flex flex-col flex-1">
        <span className="text-lg font-semibold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
          {!isSupported ? "Not Supported" : 
           isRecording ? "Recording..." : 
           isListening ? "Listening..." : "Voice Input"}
        </span>
        <span className="text-sm text-slate-600 font-medium">
          {!isSupported ? "Browser incompatible" :
           currentTranscript ? currentTranscript :
           isRecording ? "Speak now..." : "Tap to start"}
        </span>
      </div>
      
      {/* Speech Control Button */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "h-12 w-12 rounded-full transition-all duration-300 shadow-lg",
          isSpeaking 
            ? "bg-red-50/80 hover:bg-red-100/80 text-red-600 border border-red-200/50" 
            : "bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/50"
        )}
        onClick={() => {
          if (isSpeaking) {
            speechService.stopSpeaking();
            setIsSpeaking(false);
          } else {
            if (currentTranscript) {
              speechService.speak(currentTranscript);
            } else {
              speechService.speak("No text to speak");
            }
          }
        }}
        title={isSpeaking ? "Stop speaking" : "Speak current text"}
      >
        {isSpeaking ? (
          <Pause className="h-5 w-5" />
        ) : (
          <Volume2 className="h-5 w-5 text-slate-600" />
        )}
      </Button>
    </div>
  );
};