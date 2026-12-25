import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mail, Send, Edit3, Trash2, Clock, RefreshCw } from "lucide-react";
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
  onDeleteEmail?: (emailId: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  className?: string;
}

export const EmailPreview = ({ emails, onSendReply, onEditDraft, onDeleteEmail, onRefresh, isRefreshing, className }: EmailPreviewProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "new": return "bg-email-highlight/20 text-email-highlight border-email-highlight/30";
      case "draft": return "bg-accent/20 text-accent border-accent/30";
      case "sent": return "bg-status-success/20 text-status-success border-status-success/30";
      default: return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  return (
    <div className={cn("p-8 space-y-8", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-lg">
            <Mail className="h-7 w-7 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent mb-2">Email Management</h3>
            <p className="text-slate-600 font-medium">Manage your inbox with AI assistance</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Badge className="bg-slate-50/80 text-slate-700 border-slate-200/50 px-4 py-2 rounded-xl text-sm font-semibold backdrop-blur-sm shadow-lg">
            {emails.length} emails
          </Badge>
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="h-10 w-10 p-0 bg-slate-100/80 hover:bg-slate-200/80 border-slate-200/50 rounded-xl transition-all duration-300 shadow-lg"
            >
              <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
            </Button>
          )}
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 space-y-6 pr-4">
        {emails.map((email, index) => (
          <Card 
            key={email.id} 
            className="group p-6 bg-white/80 backdrop-blur-sm border border-white/20 rounded-2xl hover:border-slate-300/50 hover:shadow-xl transition-all duration-300 cursor-pointer shadow-lg"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1 space-y-4 min-w-0">
                <div className="flex items-center gap-4">
                  <Badge className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    email.status === 'new' 
                      ? 'bg-emerald-50/80 text-emerald-700 border-emerald-200/50' 
                      : email.status === 'draft'
                      ? 'bg-amber-50/80 text-amber-700 border-amber-200/50'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200/50'
                  }`}>
                    {email.status}
                  </Badge>
                  <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                    <Clock className="h-3 w-3" />
                    {email.timestamp}
                  </span>
                </div>
                
                <h4 className="font-bold text-slate-800 line-clamp-2 group-hover:text-slate-600 transition-colors text-lg leading-tight">
                  {email.subject}
                </h4>
                
                <p className="text-sm text-slate-600 font-medium">
                  From: {email.sender}
                </p>
                
                <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                  {email.body}
                </p>
              </div>

              <div className="flex flex-col gap-3 flex-shrink-0">
                {email.status === "draft" ? (
                  <>
                    <Button
                      onClick={() => onSendReply?.(email.id)}
                      size="sm"
                      className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white border-0 px-4 py-2 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send
                    </Button>
                    <Button
                      onClick={() => onEditDraft?.(email.id)}
                      variant="outline"
                      size="sm"
                      className="bg-slate-100/80 hover:bg-slate-200/80 border-slate-200/50 text-slate-700 px-4 py-2 rounded-xl transition-all duration-300"
                    >
                      <Edit3 className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </>
                ) : email.status === "new" ? (
                  <Button
                    onClick={() => onEditDraft?.(email.id)}
                    className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 hover:from-slate-800 hover:via-slate-700 hover:to-slate-800 text-white border-0 px-4 py-2 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
                    size="sm"
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    Draft Reply
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-slate-400 hover:text-red-500 hover:bg-red-50/80 px-3 py-2 rounded-xl transition-all duration-300"
                    onClick={() => onDeleteEmail?.(email.id)}
                    title="Delete email"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};