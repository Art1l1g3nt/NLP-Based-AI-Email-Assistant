import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Brain, Edit3, Trash2, Plus, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface MemoryItem {
  id: string;
  type: "preference" | "conversation" | "draft";
  content: string;
  timestamp: string;
  confidence: number;
}

interface MemoryEditorProps {
  memories: MemoryItem[];
  onUpdateMemory: (id: string, updates: Partial<MemoryItem>) => void;
  onDeleteMemory: (id: string) => void;
  onAddMemory: (memory: Omit<MemoryItem, "id" | "timestamp">) => void;
  className?: string;
}

export const MemoryEditor = ({ 
  memories, 
  onUpdateMemory, 
  onDeleteMemory, 
  onAddMemory, 
  className 
}: MemoryEditorProps) => {
  const [editingMemory, setEditingMemory] = useState<MemoryItem | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editForm, setEditForm] = useState({
    type: "preference" as const,
    content: "",
    confidence: 0.9
  });
  const { toast } = useToast();

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "preference": return "⚙️";
      case "conversation": return "💬";
      case "draft": return "✍️";
      default: return "🧠";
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

  const handleEdit = (memory: MemoryItem) => {
    setEditingMemory(memory);
    setEditForm({
      type: memory.type,
      content: memory.content,
      confidence: memory.confidence
    });
  };

  const handleSave = () => {
    if (!editForm.content.trim()) {
      toast({
        title: "Error",
        description: "Memory content cannot be empty",
        variant: "destructive"
      });
      return;
    }

    if (editingMemory) {
      onUpdateMemory(editingMemory.id, editForm);
      toast({
        title: "Memory Updated",
        description: "Memory has been successfully updated",
      });
    } else {
      onAddMemory(editForm);
      toast({
        title: "Memory Added",
        description: "New memory has been added",
      });
    }

    setEditingMemory(null);
    setIsAdding(false);
    setEditForm({ type: "preference", content: "", confidence: 0.9 });
  };

  const handleCancel = () => {
    setEditingMemory(null);
    setIsAdding(false);
    setEditForm({ type: "preference", content: "", confidence: 0.9 });
  };

  const handleDelete = (id: string) => {
    onDeleteMemory(id);
    toast({
      title: "Memory Deleted",
      description: "Memory has been removed",
    });
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-memory-accent" />
          <h3 className="text-lg font-semibold">Memory Management</h3>
          <Badge variant="outline" className="bg-memory-accent/10 text-memory-accent border-memory-accent/30">
            {memories.length} items
          </Badge>
        </div>
        <Button
          onClick={() => setIsAdding(true)}
          size="sm"
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Memory
        </Button>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {memories.map((memory) => (
          <Card key={memory.id} className="p-4 bg-card/50 backdrop-blur-sm border-border/50">
            <div className="flex items-start gap-3">
              <div className="text-2xl">{getTypeIcon(memory.type)}</div>
              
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
                  <span className="text-xs text-muted-foreground ml-auto">
                    {memory.timestamp}
                  </span>
                </div>
                
                <p className="text-sm text-foreground/80">
                  {memory.content}
                </p>
              </div>

              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(memory)}
                  className="h-8 w-8 p-0"
                  title="Edit memory"
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(memory.id)}
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  title="Delete memory"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {memories.length === 0 && (
          <Card className="p-8 text-center bg-card/50 backdrop-blur-sm border-border/50">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h4 className="text-lg font-semibold mb-2">No Memories Yet</h4>
            <p className="text-muted-foreground mb-4">
              Start interacting with the assistant to build up your memory bank
            </p>
            <Button onClick={() => setIsAdding(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Add First Memory
            </Button>
          </Card>
        )}
      </div>

      {/* Edit/Add Dialog */}
      <Dialog open={!!editingMemory || isAdding} onOpenChange={handleCancel}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              {editingMemory ? 'Edit Memory' : 'Add New Memory'}
            </DialogTitle>
            <DialogDescription>
              {editingMemory ? 'Update the memory details below' : 'Create a new memory for the AI assistant'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Memory Type</label>
              <Select 
                value={editForm.type} 
                onValueChange={(value: "preference" | "conversation" | "draft") => 
                  setEditForm(prev => ({ ...prev, type: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preference">⚙️ Preference</SelectItem>
                  <SelectItem value="conversation">💬 Conversation</SelectItem>
                  <SelectItem value="draft">✍️ Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Content</label>
              <Textarea
                value={editForm.content}
                onChange={(e) => setEditForm(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Enter memory content..."
                className="min-h-[100px]"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Confidence Level: {Math.round(editForm.confidence * 100)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={editForm.confidence}
                onChange={(e) => setEditForm(prev => ({ ...prev, confidence: parseFloat(e.target.value) }))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Low</span>
                <span>High</span>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button onClick={handleSave} className="flex-1 gap-2">
                <Save className="h-4 w-4" />
                {editingMemory ? 'Update Memory' : 'Add Memory'}
              </Button>
              <Button onClick={handleCancel} variant="outline" className="gap-2">
                <X className="h-4 w-4" />
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};