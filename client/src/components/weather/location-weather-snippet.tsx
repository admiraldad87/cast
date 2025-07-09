import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Thermometer, 
  Droplets, 
  Wind, 
  AlertTriangle,
  RefreshCw,
  Eye,
  Navigation
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNWSWeather } from '@/hooks/use-nws-weather';

interface LocationWeatherSnippetProps {
  location: {
    lat: number;
    lon: number;
    name?: string;
  } | null;
  onShowAlerts?: () => void;
  alerts?: Array<{
    id: string;
    event: string;
    severity: string;
  }>;
}

export default function LocationWeatherSnippet({ 
  location, 
  onShowAlerts, 
  alerts = [] 
}: LocationWeatherSnippetProps) {
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lon: number, name?: string} | null>(location);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  // Use the weather hook for the current location
  const { data: weatherData, isLoading: weatherLoading, error: weatherError } = useNWSWeather(
    currentLocation?.lat || 0,
    currentLocation?.lon || 0,
    24 // Get 24 hours of data
  );

  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser');
      setIsGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          name: 'Your Location'
        });
        setIsGettingLocation(false);
      },
      (error) => {
        let errorMessage = 'Unable to get location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
        }
        setLocationError(errorMessage);
        setIsGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  };

  // Auto-get location on mount if not provided
  useEffect(() => {
    if (!location && !currentLocation) {
      getCurrentLocation();
    }
  }, [location]);

  // Get current weather from hourly data
  const currentWeather = weatherData?.forecast?.[0];
  const criticalAlerts = alerts.filter(alert => 
    alert.severity === 'severe' || alert.severity === 'extreme'
  );

  if (!currentLocation) {
    return (
      <Card className="bg-gradient-to-r from-blue-50 to-blue-100">
        <CardContent className="p-6">
          <div className="text-center">
            <Navigation className="h-8 w-8 mx-auto mb-4 text-blue-600" />
            <h3 className="font-semibold text-gray-900 mb-2">Get Local Weather</h3>
            <p className="text-sm text-gray-600 mb-4">
              Allow location access to see weather conditions for your area
            </p>
            <Button 
              onClick={getCurrentLocation}
              disabled={isGettingLocation}
              className="flex items-center gap-2"
            >
              {isGettingLocation ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4" />
              )}
              {isGettingLocation ? 'Getting Location...' : 'Get My Location'}
            </Button>
            {locationError && (
              <p className="text-sm text-red-600 mt-2">{locationError}</p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-600" />
              Local Weather
              {criticalAlerts.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {criticalAlerts.length} Alert{criticalAlerts.length !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={getCurrentLocation}
              disabled={isGettingLocation}
              className="text-blue-600 hover:text-blue-700"
            >
              {isGettingLocation ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </CardTitle>
          <p className="text-sm text-gray-600">
            {currentLocation.name || `${currentLocation.lat.toFixed(4)}, ${currentLocation.lon.toFixed(4)}`}
          </p>
        </CardHeader>
        
        <CardContent>
          {weatherLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Loading weather data...</span>
            </div>
          ) : weatherError ? (
            <div className="text-center py-4">
              <p className="text-sm text-red-600">Unable to load weather data</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => window.location.reload()}
                className="mt-2"
              >
                Retry
              </Button>
            </div>
          ) : currentWeather ? (
            <div className="space-y-4">
              {/* Current Conditions */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <Thermometer className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {currentWeather.temperature}°{currentWeather.temperatureUnit}
                  </div>
                  <div className="text-xs text-gray-600">Temperature</div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <Droplets className="h-5 w-5 text-blue-500" />
                  </div>
                  <div className="text-lg font-semibold">
                    {currentWeather.probabilityOfPrecipitation?.value || 0}%
                  </div>
                  <div className="text-xs text-gray-600">Rain Chance</div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <Droplets className="h-5 w-5 text-cyan-500" />
                  </div>
                  <div className="text-lg font-semibold">
                    {currentWeather.relativeHumidity?.value || 0}%
                  </div>
                  <div className="text-xs text-gray-600">Humidity</div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <Wind className="h-5 w-5 text-gray-600" />
                  </div>
                  <div className="text-lg font-semibold">
                    {currentWeather.windSpeed}
                  </div>
                  <div className="text-xs text-gray-600">{currentWeather.windDirection}</div>
                </div>
              </div>

              {/* Current Condition */}
              <div className="bg-white/60 rounded-lg p-3">
                <p className="text-center text-sm font-medium text-gray-900">
                  {currentWeather.shortForecast}
                </p>
              </div>

              {/* Alerts Section */}
              {alerts.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-600" />
                      <span className="text-sm font-medium text-yellow-800">
                        {alerts.length} Weather Alert{alerts.length !== 1 ? 's' : ''}
                      </span>
                      {criticalAlerts.length > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {criticalAlerts.length} Critical
                        </Badge>
                      )}
                    </div>
                    {onShowAlerts && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={onShowAlerts}
                        className="text-yellow-700 border-yellow-300 hover:bg-yellow-100"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    )}
                  </div>
                  <div className="mt-2 text-xs text-yellow-700">
                    {alerts.slice(0, 2).map(alert => alert.event).join(', ')}
                    {alerts.length > 2 && ` and ${alerts.length - 2} more`}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-gray-600">No weather data available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}