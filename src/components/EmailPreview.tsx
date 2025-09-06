import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mail, Send, Edit3, Trash2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmailData {
  id: string;
  subject: string;
  sender: string;
  body: string;
  timestamp: string;
  status: "new" | "draft" | "sent";
}

interface EmailPreviewProps {
  emails: EmailData[];
  onSendReply?: (emailId: string) => void;
  onEditDraft?: (emailId: string) => void;
  className?: string;
}

export const EmailPreview = ({ emails, onSendReply, onEditDraft, className }: EmailPreviewProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "new": return "bg-email-highlight/20 text-email-highlight border-email-highlight/30";
      case "draft": return "bg-accent/20 text-accent border-accent/30";
      case "sent": return "bg-status-success/20 text-status-success border-status-success/30";
      default: return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center gap-2 mb-4">
        <Mail className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Email Management</h3>
        <Badge variant="outline" className="ml-auto bg-primary/10 text-primary border-primary/30">
          {emails.length} emails
        </Badge>
      </div>

      {emails.map((email) => (
        <Card key={email.id} className="p-4 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/30 transition-all duration-300">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Badge className={getStatusColor(email.status)}>
                  {email.status}
                </Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {email.timestamp}
                </span>
              </div>
              
              <h4 className="font-medium text-foreground line-clamp-1">
                {email.subject}
              </h4>
              
              <p className="text-sm text-muted-foreground">
                From: {email.sender}
              </p>
              
              <p className="text-sm text-foreground/80 line-clamp-2">
                {email.body}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              {email.status === "draft" ? (
                <>
                  <Button
                    onClick={() => onSendReply?.(email.id)}
                    size="sm"
                    className="bg-status-success hover:bg-status-success/80 text-white border-0"
                  >
                    <Send className="h-3 w-3 mr-1" />
                    Send
                  </Button>
                  <Button
                    onClick={() => onEditDraft?.(email.id)}
                    variant="outline"
                    size="sm"
                    className="border-accent/30 text-accent hover:bg-accent/10"
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                </>
              ) : email.status === "new" ? (
                <Button
                  onClick={() => onSendReply?.(email.id)}
                  className="bg-gradient-primary hover:opacity-80 text-white border-0"
                  size="sm"
                >
                  <Edit3 className="h-3 w-3 mr-1" />
                  Draft Reply
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};