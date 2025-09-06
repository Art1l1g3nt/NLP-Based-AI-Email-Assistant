import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { 
  Wifi, 
  WifiOff, 
  Brain, 
  Mail, 
  Mic, 
  Volume2, 
  Database,
  Zap,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SystemStatus {
  stt: "connected" | "disconnected" | "processing";
  tts: "connected" | "disconnected" | "speaking";
  llm: "connected" | "disconnected" | "thinking";
  email: "connected" | "disconnected" | "syncing";
  memory: "connected" | "disconnected" | "updating";
  overall: "online" | "offline" | "warning";
}

interface StatusIndicatorProps {
  status: SystemStatus;
  className?: string;
}

export const StatusIndicator = ({ status, className }: StatusIndicatorProps) => {
  const getStatusColor = (state: string) => {
    switch (state) {
      case "connected":
      case "online": 
        return "bg-status-success/20 text-status-success border-status-success/30";
      case "processing":
      case "speaking":
      case "thinking":
      case "syncing":
      case "updating":
      case "warning":
        return "bg-status-warning/20 text-status-warning border-status-warning/30";
      case "disconnected":
      case "offline":
        return "bg-destructive/20 text-destructive border-destructive/30";
      default:
        return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  const getStatusIcon = (service: string, state: string) => {
    const iconProps = { className: "h-3 w-3" };
    
    switch (service) {
      case "stt":
        return state === "processing" ? <Mic {...iconProps} className="h-3 w-3 animate-pulse" /> : <Mic {...iconProps} />;
      case "tts":
        return state === "speaking" ? <Volume2 {...iconProps} className="h-3 w-3 animate-pulse" /> : <Volume2 {...iconProps} />;
      case "llm":
        return state === "thinking" ? <Brain {...iconProps} className="h-3 w-3 animate-pulse" /> : <Brain {...iconProps} />;
      case "email":
        return state === "syncing" ? <Mail {...iconProps} className="h-3 w-3 animate-spin" /> : <Mail {...iconProps} />;
      case "memory":
        return state === "updating" ? <Database {...iconProps} className="h-3 w-3 animate-pulse" /> : <Database {...iconProps} />;
      default:
        return <Zap {...iconProps} />;
    }
  };

  const getOverallIcon = () => {
    switch (status.overall) {
      case "online":
        return <CheckCircle2 className="h-4 w-4 text-status-success" />;
      case "warning":
        return <AlertCircle className="h-4 w-4 text-status-warning" />;
      case "offline":
        return <WifiOff className="h-4 w-4 text-destructive" />;
      default:
        return <Wifi className="h-4 w-4" />;
    }
  };

  return (
    <Card className={cn("p-4 bg-card/50 backdrop-blur-sm border-border/50", className)}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          {getOverallIcon()}
          <h3 className="text-sm font-semibold">System Status</h3>
          <Badge 
            className={cn("ml-auto", getStatusColor(status.overall))}
            variant="outline"
          >
            {status.overall}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {Object.entries(status).filter(([key]) => key !== "overall").map(([service, state]) => (
            <div key={service} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
              {getStatusIcon(service, state)}
              <div className="flex-1">
                <span className="text-xs font-medium capitalize">{service}</span>
                <div className="flex items-center gap-1 mt-1">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    state === "connected" || state === "online" ? "bg-status-success animate-pulse" :
                    state === "disconnected" || state === "offline" ? "bg-destructive" :
                    "bg-status-warning animate-pulse"
                  )} />
                  <span className="text-xs text-muted-foreground capitalize">
                    {state}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};