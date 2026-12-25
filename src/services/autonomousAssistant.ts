import { speechService } from './speechService';
import { useToast } from '@/hooks/use-toast';

interface TaskStatus {
  id: string;
  type: 'email_fetch' | 'email_send' | 'tone_learning' | 'reply_generation' | 'memory_update';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  message: string;
  startTime: Date;
  endTime?: Date;
}

class AutonomousAssistant {
  private activeTasks: Map<string, TaskStatus> = new Map();
  private isSpeaking = false;
  private toast: any = null;

  constructor() {
    // Initialize toast hook (this would need to be passed from component)
  }

  setToast(toastFunction: any) {
    this.toast = toastFunction;
  }

  startTask(type: TaskStatus['type'], message: string): string {
    const taskId = `${type}_${Date.now()}`;
    const task: TaskStatus = {
      id: taskId,
      type,
      status: 'in_progress',
      message,
      startTime: new Date()
    };

    this.activeTasks.set(taskId, task);
    this.speakStatus(`Starting ${this.getTaskDescription(type)}. ${message}`);
    
    if (this.toast) {
      this.toast({
        title: "Task Started",
        description: message,
      });
    }

    return taskId;
  }

  updateTask(taskId: string, status: 'completed' | 'failed', message: string) {
    const task = this.activeTasks.get(taskId);
    if (!task) return;

    task.status = status;
    task.message = message;
    task.endTime = new Date();

    const duration = task.endTime.getTime() - task.startTime.getTime();
    const durationText = duration > 1000 ? `${Math.round(duration / 1000)} seconds` : `${duration} milliseconds`;

    if (status === 'completed') {
      this.speakStatus(`Task completed successfully. ${message}. It took ${durationText}.`);
      
      if (this.toast) {
        this.toast({
          title: "Task Completed",
          description: `${message} (${durationText})`,
        });
      }
    } else {
      this.speakStatus(`Task failed. ${message}. Please try again.`);
      
      if (this.toast) {
        this.toast({
          title: "Task Failed",
          description: message,
          variant: "destructive"
        });
      }
    }

    // Remove completed/failed tasks after a delay
    setTimeout(() => {
      this.activeTasks.delete(taskId);
    }, 5000);
  }

  private getTaskDescription(type: TaskStatus['type']): string {
    const descriptions = {
      email_fetch: 'email fetching',
      email_send: 'email sending',
      tone_learning: 'tone analysis',
      reply_generation: 'reply generation',
      memory_update: 'memory update'
    };
    return descriptions[type] || 'task';
  }

  private async speakStatus(message: string) {
    if (this.isSpeaking) {
      // Queue the message if already speaking
      setTimeout(() => this.speakStatus(message), 2000);
      return;
    }

    this.isSpeaking = true;
    try {
      await speechService.speak(message, {
        rate: 0.9,
        pitch: 1.0,
        volume: 0.8
      });
    } catch (error) {
      console.error('Error speaking status:', error);
    } finally {
      this.isSpeaking = false;
    }
  }

  async announceEmailFetch(count: number) {
    const message = count > 0 
      ? `I've fetched ${count} new emails from your inbox. ${count === 1 ? 'There is' : 'There are'} ${count} ${count === 1 ? 'email' : 'emails'} waiting for your attention.`
      : "I've checked your inbox. No new emails found.";
    
    this.speakStatus(message);
  }

  async announceReplyGenerated(subject: string) {
    const message = `I've generated a reply for "${subject}". Please review it before sending.`;
    this.speakStatus(message);
  }

  async announceEmailSent(recipient: string, subject: string) {
    const message = `Email sent successfully to ${recipient} regarding "${subject}".`;
    this.speakStatus(message);
  }

  async announceToneLearned(confidence: number, emailCount: number) {
    const message = `I've analyzed ${emailCount} of your sent emails and learned your writing style with ${Math.round(confidence * 100)}% confidence. I'll now generate replies that match your tone.`;
    this.speakStatus(message);
  }

  async announceMemoryUpdate(type: 'added' | 'updated' | 'deleted', content: string) {
    const action = type === 'added' ? 'added to' : type === 'updated' ? 'updated in' : 'removed from';
    const message = `Memory ${action} your knowledge base: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}".`;
    this.speakStatus(message);
  }

  async announceError(error: string, context?: string) {
    const message = context 
      ? `I encountered an error while ${context}: ${error}. Please try again.`
      : `I encountered an error: ${error}. Please try again.`;
    
    this.speakStatus(message);
  }

  async announceSystemStatus(status: 'online' | 'offline' | 'warning') {
    const messages = {
      online: "All systems are online and ready. I'm ready to help you manage your emails.",
      offline: "Some systems are offline. Please check your connections and try again.",
      warning: "Some systems have warnings. Please review the status indicators."
    };
    
    this.speakStatus(messages[status]);
  }

  getActiveTasks(): TaskStatus[] {
    return Array.from(this.activeTasks.values());
  }

  isTaskActive(type: TaskStatus['type']): boolean {
    return Array.from(this.activeTasks.values()).some(task => 
      task.type === type && task.status === 'in_progress'
    );
  }

  async providePeriodicUpdates() {
    const activeTasks = this.getActiveTasks();
    
    if (activeTasks.length === 0) {
      // Provide general status updates
      const hour = new Date().getHours();
      if (hour >= 9 && hour <= 17) {
        this.speakStatus("I'm here and ready to help you manage your emails. Just let me know what you need.");
      }
    } else {
      // Update on active tasks
      const inProgressTasks = activeTasks.filter(task => task.status === 'in_progress');
      if (inProgressTasks.length > 0) {
        const task = inProgressTasks[0];
        const duration = Date.now() - task.startTime.getTime();
        if (duration > 10000) { // 10 seconds
          this.speakStatus(`Still working on ${this.getTaskDescription(task.type)}. Please wait a moment.`);
        }
      }
    }
  }

  // Start periodic updates
  startPeriodicUpdates() {
    setInterval(() => {
      this.providePeriodicUpdates();
    }, 90000); // Every 90 seconds
  }
}

export const autonomousAssistant = new AutonomousAssistant();