import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  X, 
  MapPin, 
  AlertTriangle, 
  Eye, 
  EyeOff,
  Thermometer,
  Droplets,
  Wind,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import WeatherAlertBar from './weather-alert-bar';

interface LocationWeatherModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: {
    lat: number;
    lon: number;
    name?: string;
  } | null;
  alerts: Array<{
    id: string;
    event: string;
    severity: string;
    urgency: string;
    headline: string;
    areaDesc: string;
    effective: string;
    expires: string;
    instruction?: string;
  }>;
  weatherData?: {
    temperature: number;
    condition: string;
    humidity: number;
    windSpeed: string;
    windDirection: string;
  };
}

export default function LocationWeatherModal({ 
  isOpen, 
  onClose, 
  location, 
  alerts,
  weatherData 
}: LocationWeatherModalProps) {
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());
  const [showDetails, setShowDetails] = useState(false);

  // Load dismissed alerts from localStorage on component mount
  useEffect(() => {
    const dismissed = localStorage.getItem('dismissed-weather-alerts');
    if (dismissed) {
      try {
        const dismissedSet = new Set(JSON.parse(dismissed));
        setDismissedAlerts(dismissedSet);
      } catch (error) {
        console.error('Error loading dismissed alerts:', error);
      }
    }
  }, []);

  // Save dismissed alerts to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('dismissed-weather-alerts', JSON.stringify([...dismissedAlerts]));
  }, [dismissedAlerts]);

  const dismissAlert = (alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]));
  };

  const dismissAllAlerts = () => {
    const allAlertIds = alerts.map(alert => alert.id);
    setDismissedAlerts(prev => new Set([...prev, ...allAlertIds]));
  };

  // Filter out dismissed alerts
  const activeAlerts = alerts.filter(alert => !dismissedAlerts.has(alert.id));

  // Don't show modal if no active alerts
  if (activeAlerts.length === 0) {
    return null;
  }

  const criticalAlerts = activeAlerts.filter(alert => 
    alert.severity === 'severe' || alert.severity === 'extreme'
  );

  const formatTime = (timeString: string) => {
    try {
      const date = new Date(timeString);
      return date.toLocaleString('en-US', { 
        month: 'short',
        day: 'numeric',
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } catch {
      return 'N/A';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <AlertTriangle className="h-6 w-6 text-red-500" />
                  Weather Alerts for Your Area
                  {criticalAlerts.length > 0 && (
                    <Badge variant="destructive" className="ml-2">
                      {criticalAlerts.length} Critical
                    </Badge>
                  )}
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDetails(!showDetails)}
                    className="flex items-center gap-2"
                  >
                    {showDetails ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {showDetails ? 'Hide' : 'Show'} Details
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={dismissAllAlerts}
                    className="flex items-center gap-2"
                  >
                    <X className="h-4 w-4" />
                    Dismiss All
                  </Button>
                </div>
              </div>
              
              {location && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin className="h-4 w-4" />
                  {location.name || `${location.lat.toFixed(4)}, ${location.lon.toFixed(4)}`}
                </div>
              )}
            </DialogHeader>

            <div className="space-y-4">
              {/* Current Weather Summary */}
              {weatherData && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4"
                >
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Thermometer className="h-5 w-5" />
                    Current Conditions
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {weatherData.temperature}°F
                      </div>
                      <div className="text-sm text-gray-600">Temperature</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">
                        {weatherData.condition}
                      </div>
                      <div className="text-sm text-gray-600">Condition</div>
                    </div>
                    <div className="text-center flex flex-col items-center">
                      <div className="flex items-center gap-1">
                        <Droplets className="h-4 w-4 text-blue-500" />
                        <span className="text-lg font-semibold">{weatherData.humidity}%</span>
                      </div>
                      <div className="text-sm text-gray-600">Humidity</div>
                    </div>
                    <div className="text-center flex flex-col items-center">
                      <div className="flex items-center gap-1">
                        <Wind className="h-4 w-4 text-gray-500" />
                        <span className="text-lg font-semibold">{weatherData.windSpeed}</span>
                      </div>
                      <div className="text-sm text-gray-600">{weatherData.windDirection}</div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Alert Summary */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
              >
                <h3 className="font-semibold text-gray-900 mb-2">Alert Summary</h3>
                <div className="text-sm text-gray-700">
                  {activeAlerts.length} active alert{activeAlerts.length !== 1 ? 's' : ''} in your area.
                  {criticalAlerts.length > 0 && (
                    <span className="text-red-600 font-medium">
                      {' '}{criticalAlerts.length} require immediate attention.
                    </span>
                  )}
                </div>
              </motion.div>

              {/* Individual Alerts */}
              <div className="space-y-3">
                {activeAlerts.map((alert, index) => (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + (index * 0.1) }}
                  >
                    <Card className="relative">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <AlertTriangle className="h-5 w-5 text-red-500" />
                              {alert.event}
                              <Badge 
                                variant={alert.severity === 'severe' || alert.severity === 'extreme' ? 'destructive' : 'secondary'}
                                className="ml-2"
                              >
                                {alert.severity.toUpperCase()}
                              </Badge>
                            </CardTitle>
                            <p className="text-sm text-gray-600 mt-1">
                              {alert.headline}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => dismissAlert(alert.id)}
                            className="ml-2 text-gray-400 hover:text-gray-600"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      
                      {showDetails && (
                        <CardContent className="pt-0">
                          <div className="space-y-3 text-sm">
                            <div>
                              <strong className="text-gray-700">Area:</strong>{' '}
                              <span className="text-gray-600">{alert.areaDesc}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4 text-gray-500" />
                                <span className="text-gray-600">
                                  {formatTime(alert.effective)} - {formatTime(alert.expires)}
                                </span>
                              </div>
                            </div>
                            {alert.instruction && (
                              <div className="bg-gray-50 p-3 rounded-md">
                                <strong className="text-gray-700">Instructions:</strong>
                                <p className="text-gray-600 mt-1">{alert.instruction}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      )}
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex justify-between items-center pt-4 border-t"
              >
                <Button
                  variant="outline"
                  onClick={dismissAllAlerts}
                  className="flex items-center gap-2"
                >
                  <EyeOff className="h-4 w-4" />
                  Don't Show These Again
                </Button>
                <Button onClick={onClose}>
                  Close
                </Button>
              </motion.div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}