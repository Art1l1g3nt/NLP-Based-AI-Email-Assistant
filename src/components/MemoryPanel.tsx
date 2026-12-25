import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Brain, MessageSquare, Settings, Zap, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface MemoryItem {
  id: string;
  type: "preference" | "conversation" | "draft";
  content: string;
  timestamp: string;
  confidence: number;
}

interface MemoryPanelProps {
  memories: MemoryItem[];
  onClearMemories?: () => void;
  className?: string;
}

export const MemoryPanel = ({ memories, onClearMemories, className }: MemoryPanelProps) => {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "preference": return Settings;
      case "conversation": return MessageSquare;
      case "draft": return Zap;
      default: return Brain;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "preference": return "bg-memory-accent/20 text-memory-accent border-memory-accent/30";
      case "conversation": return "bg-primary/20 text-primary border-primary/30";
      case "draft": return "bg-secondary/20 text-secondary border-secondary/30";
      default: return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "bg-status-success/20 text-status-success";
    if (confidence >= 0.6) return "bg-status-warning/20 text-status-warning";
    return "bg-destructive/20 text-destructive";
  };

  return (
    <Card className={cn("p-4 bg-card/50 backdrop-blur-sm border-border/50", className)}>
      <div className="flex items-center gap-2 mb-4">
        <Brain className="h-5 w-5 text-memory-accent" />
        <h3 className="text-lg font-semibold">AI Memory</h3>
        <Badge variant="outline" className="ml-auto bg-memory-accent/10 text-memory-accent border-memory-accent/30">
          {memories.length} items
        </Badge>
        {memories.length > 0 && onClearMemories && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearMemories}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
            title="Clear all memories"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <ScrollArea className="h-[300px]">
        <div className="space-y-3">
          {memories.map((memory) => {
            const Icon = getTypeIcon(memory.type);
            return (
              <div
                key={memory.id}
                className="p-3 rounded-lg bg-muted/30 border border-border/50 hover:border-primary/30 transition-all duration-200"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    <Icon className="h-4 w-4 text-memory-accent" />
                  </div>
                  
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className={getTypeColor(memory.type)} variant="outline">
                        {memory.type}
                      </Badge>
                      <Badge 
                        className={getConfidenceColor(memory.confidence)}
                        variant="outline"
                      >
                        {Math.round(memory.confidence * 100)}%
                      </Badge>
                    </div>
                    
                    <p className="text-sm text-foreground/80 line-clamp-2">
                      {memory.content}
                    </p>
                    
                    <span className="text-xs text-muted-foreground">
                      {memory.timestamp}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </Card>
  );
};