import { AlertTriangle, AlertCircle, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface WeatherAlert {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: 'minor' | 'moderate' | 'severe' | 'extreme';
  urgency: 'immediate' | 'expected' | 'future' | 'past';
  certainty: 'observed' | 'likely' | 'possible' | 'unlikely';
  event: string;
  effective: string;
  expires: string;
  senderName: string;
  headline: string;
  instruction?: string;
  areaDesc: string;
}

interface WeatherAlertBarProps {
  alerts?: WeatherAlert[];
  alert?: any; // For single alert usage
  showFullDetails?: boolean;
}

export default function WeatherAlertBar({ alerts, alert, showFullDetails = false }: WeatherAlertBarProps) {
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  // Handle both single alert and array of alerts
  const alertsArray = alerts || (alert ? [alert] : []);
  
  if (!alertsArray || alertsArray.length === 0) {
    return null;
  }

  const activeAlerts = alertsArray.filter(a => !dismissedAlerts.has(a.id));

  if (activeAlerts.length === 0) {
    return null;
  }

  const dismissAlert = (alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]));
  };

  const getAlertColor = (severity: string, urgency: string) => {
    // Red for active/severe alerts
    if (severity === 'extreme' || severity === 'severe') {
      return 'bg-red-600 border-red-700 text-white';
    }
    // Yellow for warnings and moderate alerts
    if (severity === 'moderate' || urgency === 'expected') {
      return 'bg-yellow-500 border-yellow-600 text-black';
    }
    // Orange for minor but immediate alerts
    return 'bg-orange-500 border-orange-600 text-white';
  };

  const getAlertIcon = (severity: string) => {
    if (severity === 'extreme' || severity === 'severe') {
      return <AlertTriangle className="h-5 w-5 flex-shrink-0" />;
    }
    return <AlertCircle className="h-5 w-5 flex-shrink-0" />;
  };

  const formatTime = (timeString: string) => {
    try {
      const date = new Date(timeString);
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className="w-full space-y-2">
      {activeAlerts.map((alert) => (
        <div
          key={alert.id}
          className={`
            w-full border-2 rounded-lg p-4 shadow-lg
            ${getAlertColor(alert.severity, alert.urgency)}
            transition-all duration-300 ease-in-out
          `}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              {getAlertIcon(alert.severity)}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h3 className="font-bold text-lg leading-tight">
                    {alert.event}
                  </h3>
                  <span className="text-xs px-2 py-1 rounded-full bg-black/20 font-medium">
                    {alert.severity.toUpperCase()}
                  </span>
                  {alert.urgency === 'immediate' && (
                    <span className="text-xs px-2 py-1 rounded-full bg-red-800 text-white font-bold animate-pulse">
                      IMMEDIATE
                    </span>
                  )}
                </div>
                <p className="text-sm mb-2 leading-relaxed">
                  {alert.headline}
                </p>
                <div className="text-xs opacity-90 space-y-1">
                  <div>
                    <strong>Area:</strong> {alert.areaDesc}
                  </div>
                  <div>
                    <strong>Valid:</strong> {formatTime(alert.effective)} - {formatTime(alert.expires)}
                  </div>
                  {alert.instruction && (
                    <div className="mt-2 p-2 bg-black/20 rounded">
                      <strong>Action:</strong> {alert.instruction}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dismissAlert(alert.id)}
              className="text-current hover:bg-black/20 h-8 w-8 p-0 flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}