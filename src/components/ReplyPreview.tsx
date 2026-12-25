import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Mail, Send, Edit, X, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface EmailData {
  id: string;
  subject: string;
  sender: string;
  body: string;
  timestamp: string;
  status: "new" | "draft" | "sent";
}

interface ReplyPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  originalEmail: EmailData | null;
  generatedReply: string;
  onSendReply: (reply: string) => void;
  onEditReply: (reply: string) => void;
  isSending?: boolean;
  className?: string;
}

export const ReplyPreview = ({
  isOpen,
  onClose,
  originalEmail,
  generatedReply,
  onSendReply,
  onEditReply,
  isSending = false,
  className
}: ReplyPreviewProps) => {
  const [editedReply, setEditedReply] = useState(generatedReply);
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();

  // Update editedReply when generatedReply changes
  React.useEffect(() => {
    setEditedReply(generatedReply);
  }, [generatedReply]);

  const handleSend = () => {
    if (!editedReply.trim()) {
      toast({
        title: "Error",
        description: "Reply content cannot be empty",
        variant: "destructive"
      });
      return;
    }

    onSendReply(editedReply);
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    onEditReply(editedReply);
    setIsEditing(false);
    toast({
      title: "Reply Updated",
      description: "Reply has been modified",
    });
  };

  const handleCancelEdit = () => {
    setEditedReply(generatedReply);
    setIsEditing(false);
  };

  if (!originalEmail) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto bg-white/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
        <DialogHeader className="pb-6">
          <DialogTitle className="flex items-center gap-3 text-2xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-lg">
              <Mail className="h-5 w-5 text-white" />
            </div>
            Reply Preview
          </DialogTitle>
          <DialogDescription className="text-slate-600 text-lg">
            Review and edit the generated reply before sending
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Original Email */}
          <Card className="p-6 bg-slate-50/80 backdrop-blur-sm border border-slate-200/50 rounded-2xl shadow-lg">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                  Original Email
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {originalEmail.timestamp}
                </span>
              </div>
              
              <div>
                <h4 className="font-medium text-foreground">
                  Subject: {originalEmail.subject}
                </h4>
                <p className="text-sm text-muted-foreground">
                  From: {originalEmail.sender}
                </p>
              </div>
              
              <div className="text-sm text-foreground/80 bg-background/50 p-3 rounded border">
                {originalEmail.body}
              </div>
            </div>
          </Card>

            {/* Generated Reply */}
            <Card className="p-6 bg-white/80 backdrop-blur-sm border border-white/20 rounded-2xl shadow-lg">
              <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-accent/10 text-accent border-accent/30">
                    Generated Reply
                  </Badge>
                  <Badge variant="outline" className="bg-status-success/10 text-status-success border-status-success/30">
                    AI Generated
                  </Badge>
                </div>
                
                {!isEditing && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEdit}
                    className="gap-2 bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/50 rounded-xl transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </Button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-3">
                  <Textarea
                    value={editedReply}
                    onChange={(e) => setEditedReply(e.target.value)}
                    className="min-h-[200px] resize-none"
                    placeholder="Edit your reply..."
                  />
                  <div className="flex gap-2">
                    <Button onClick={handleSaveEdit} size="sm" className="gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Save Changes
                    </Button>
                    <Button onClick={handleCancelEdit} variant="outline" size="sm" className="gap-2">
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-foreground/80 bg-background/50 p-3 rounded border min-h-[200px] whitespace-pre-wrap">
                  {editedReply}
                </div>
              )}
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t border-slate-200/50">
            <Button
              onClick={handleSend}
              disabled={isSending || !editedReply.trim()}
              className="flex-1 gap-2 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 hover:from-slate-800 hover:via-slate-700 hover:to-slate-800 rounded-xl transition-all duration-300 shadow-lg"
            >
              <Send className="h-4 w-4" />
              {isSending ? "Sending..." : "Send Reply"}
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              disabled={isSending}
              className="gap-2 bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/50 rounded-xl transition-all duration-300"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 p-4 bg-amber-50/80 backdrop-blur-sm rounded-2xl border border-amber-200/50 shadow-lg">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
            <div className="text-sm text-amber-700">
              <p className="font-semibold mb-1">Review Before Sending</p>
              <p>Please review the generated reply carefully. The AI assistant has created this response based on your writing style and preferences, but you should verify it matches your intent before sending.</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};