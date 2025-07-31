import { AlertTriangle, TrendingUp, CloudRain, Info, Clock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFloodPrediction } from '@/hooks/use-flood-prediction';

interface FloodPredictorProps {
  creekData: any;
  weatherAlerts: any[];
  weatherForecast: any;
  className?: string;
}

export default function FloodPredictor({ 
  creekData, 
  weatherAlerts, 
  weatherForecast, 
  className = '' 
}: FloodPredictorProps) {
  console.log('🌊 FloodPredictor component rendering with:', {
    hasCreekData: !!creekData,
    weatherAlertsCount: weatherAlerts?.length || 0,
    hasWeatherForecast: !!weatherForecast
  });

  const { prediction, alerts } = useFloodPrediction(creekData, weatherAlerts, weatherForecast);
  
  console.log('🌊 FloodPredictor result:', {
    hasPrediction: !!prediction,
    alertsCount: alerts?.length || 0,
    predictionData: prediction
  });

  if (!prediction && alerts.length === 0) {
    return null;
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'warning':
      case 'major':
        return 'border-red-500 bg-red-50 text-red-900';
      case 'watch':
      case 'moderate':
        return 'border-orange-500 bg-orange-50 text-orange-900';
      case 'advisory':
      case 'minor':
        return 'border-yellow-500 bg-yellow-50 text-yellow-900';
      default:
        return 'border-blue-500 bg-blue-50 text-blue-900';
    }
  };

  const getIcon = (type: string, severity: string) => {
    if (type === 'rising') {
      return <TrendingUp className="h-5 w-5" />;
    }
    if (type === 'weather_risk' || type === 'prediction') {
      return <CloudRain className="h-5 w-5" />;
    }
    if (severity === 'warning' || severity === 'major') {
      return <AlertTriangle className="h-5 w-5" />;
    }
    return <Info className="h-5 w-5" />;
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Main flood alerts */}
      {alerts.map((alert, index) => (
        <Alert key={index} className={getSeverityColor(alert.severity)}>
          <div className="flex items-start gap-3">
            {getIcon(alert.type, alert.severity)}
            <div className="flex-1">
              <AlertDescription className="font-medium">
                {alert.message}
              </AlertDescription>
              {alert.timeframe && (
                <div className="flex items-center gap-1 mt-1 text-sm opacity-75">
                  <Clock className="h-3 w-3" />
                  <span>{alert.timeframe}</span>
                </div>
              )}
            </div>
            <Badge variant="outline" className="text-xs">
              {alert.severity.toUpperCase()}
            </Badge>
          </div>
        </Alert>
      ))}

      {/* Detailed prediction card */}
      {prediction && (prediction.isRising || prediction.weatherFactors.length > 0) && (
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Flood Risk Assessment
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {prediction.prediction && (
                <p className="text-sm text-gray-700">
                  {prediction.prediction}
                </p>
              )}

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="font-medium text-gray-600">Status:</span>
                  <div className="flex items-center gap-1 mt-1">
                    {prediction.isRising ? (
                      <Badge variant="destructive" className="text-xs">
                        Rising
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        Stable
                      </Badge>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-medium text-gray-600">Confidence:</span>
                  <div className="flex items-center gap-1 mt-1">
                    <Badge 
                      variant={prediction.confidence === 'high' ? 'default' : 'outline'} 
                      className="text-xs"
                    >
                      {prediction.confidence}
                    </Badge>
                  </div>
                </div>

                {prediction.isRising && (
                  <div className="col-span-2">
                    <span className="font-medium text-gray-600">Rise Rate:</span>
                    <p className="text-sm mt-1">
                      {prediction.riseRate.toFixed(2)} units/hour
                    </p>
                  </div>
                )}
              </div>

              {prediction.weatherFactors.length > 0 && (
                <div>
                  <span className="font-medium text-gray-600 text-xs">Weather Factors:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {prediction.weatherFactors.map((factor, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        <CloudRain className="h-3 w-3 mr-1" />
                        {factor}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}