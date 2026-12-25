import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, XCircle, Clock, Brain, Mail, Zap } from "lucide-react";

interface ProcessStep {
  id: string;
  title: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  description?: string;
  icon?: React.ReactNode;
}

interface ProcessIndicatorProps {
  isVisible: boolean;
  title: string;
  steps: ProcessStep[];
  currentStep?: string;
  onClose?: () => void;
}

export const ProcessIndicator = ({ 
  isVisible, 
  title, 
  steps, 
  currentStep,
  onClose 
}: ProcessIndicatorProps) => {
  if (!isVisible) return null;

  const getStepIcon = (step: ProcessStep) => {
    if (step.icon) return step.icon;
    
    switch (step.status) {
      case 'running':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStepColor = (step: ProcessStep) => {
    switch (step.status) {
      case 'running':
        return 'border-blue-200 bg-blue-50';
      case 'completed':
        return 'border-green-200 bg-green-50';
      case 'failed':
        return 'border-red-200 bg-red-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  return (
    <Card className="fixed top-4 right-4 w-80 z-50 shadow-lg border border-gray-200 bg-white">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-500" />
            <h3 className="font-semibold text-gray-800">{title}</h3>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
        </div>
        
        <div className="space-y-2">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`flex items-center gap-3 p-3 rounded-lg border transition-all duration-200 ${getStepColor(step)}`}
            >
              {getStepIcon(step)}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-800">
                    {step.title}
                  </span>
                  {step.status === 'running' && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                      Running
                    </Badge>
                  )}
                  {step.status === 'completed' && (
                    <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                      Done
                    </Badge>
                  )}
                  {step.status === 'failed' && (
                    <Badge variant="secondary" className="bg-red-100 text-red-700 text-xs">
                      Failed
                    </Badge>
                  )}
                </div>
                {step.description && (
                  <p className="text-xs text-gray-600 mt-1">{step.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
