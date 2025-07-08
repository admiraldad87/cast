import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Cloud, Info, MapPin } from 'lucide-react';
import WeatherAlertBar from '@/components/weather/weather-alert-bar';
import PageSEO from '@/components/seo/page-seo';

interface WeatherAlert {
  id: string;
  areaDesc: string;
  severity: string;
  urgency: string;
  event: string;
  headline: string;
  description: string;
  instruction: string;
  effective: string;
  expires: string;
  status: string;
  messageType: string;
  category: string;
}

interface StateWeatherData {
  state: string;
  stateName: string;
  alerts: WeatherAlert[];
  loading: boolean;
  error: string | null;
}

// States we support with creek data
const SUPPORTED_STATES = [
  { code: 'OH', name: 'Ohio', coords: { lat: 40.4173, lon: -82.9071 } },
  { code: 'PA', name: 'Pennsylvania', coords: { lat: 41.2033, lon: -77.1945 } },
  { code: 'WV', name: 'West Virginia', coords: { lat: 38.4912, lon: -80.9540 } },
  { code: 'KY', name: 'Kentucky', coords: { lat: 37.8393, lon: -84.2700 } },
  { code: 'IN', name: 'Indiana', coords: { lat: 40.2732, lon: -86.1349 } }
];

export default function WeatherPage() {
  const [stateWeatherData, setStateWeatherData] = useState<StateWeatherData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string>('all');

  useEffect(() => {
    fetchAllStateWeather();
  }, []);

  const fetchAllStateWeather = async () => {
    setLoading(true);
    
    const stateData: StateWeatherData[] = [];
    
    for (const state of SUPPORTED_STATES) {
      try {
        // Use state-wide alerts for the weather page
        const response = await fetch(`/api/weather/alerts?state=${state.code}`);
        
        if (response.ok) {
          const data = await response.json();
          stateData.push({
            state: state.code,
            stateName: state.name,
            alerts: data.alerts || [],
            loading: false,
            error: null
          });
        } else {
          // Only show error for actual server errors, not when there are no alerts
          const errorText = response.status >= 500 ? 'Failed to load alerts' : null;
          stateData.push({
            state: state.code,
            stateName: state.name,
            alerts: [],
            loading: false,
            error: errorText
          });
        }
      } catch (error) {
        stateData.push({
          state: state.code,
          stateName: state.name,
          alerts: [],
          loading: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    
    setStateWeatherData(stateData);
    setLoading(false);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'extreme':
        return 'bg-red-600 text-white';
      case 'severe':
        return 'bg-red-500 text-white';
      case 'moderate':
        return 'bg-yellow-500 text-white';
      case 'minor':
        return 'bg-blue-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency?.toLowerCase()) {
      case 'immediate':
        return <AlertTriangle className="h-4 w-4" />;
      case 'expected':
        return <Cloud className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  const filteredData = selectedState === 'all' 
    ? stateWeatherData 
    : stateWeatherData.filter(state => state.state === selectedState);

  const totalAlerts = stateWeatherData.reduce((sum, state) => sum + state.alerts.length, 0);

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      <PageSEO 
        title="Weather Alerts - Real-time Weather Monitoring"
        description="Current weather alerts and warnings for fishing areas across Ohio, Pennsylvania, West Virginia, Kentucky, and Indiana."
        keywords={['weather alerts', 'fishing weather', 'storm warnings', 'outdoor safety']}
      />

      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Regional Weather Alerts</h1>
        <p className="text-lg text-muted-foreground">
          Current weather alerts and warnings for our fishing regions
        </p>
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" />
          <span>Covering OH, PA, WV, KY, IN</span>
        </div>
      </div>

      {/* Summary Stats */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">{SUPPORTED_STATES.length}</div>
              <div className="text-sm text-muted-foreground">States Monitored</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-600">{totalAlerts}</div>
              <div className="text-sm text-muted-foreground">Active Alerts</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {stateWeatherData.filter(s => s.alerts.length === 0).length}
              </div>
              <div className="text-sm text-muted-foreground">States Clear</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* State Filter */}
      <div className="flex flex-wrap gap-2 justify-center">
        <Button
          variant={selectedState === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedState('all')}
        >
          All States
        </Button>
        {SUPPORTED_STATES.map(state => (
          <Button
            key={state.code}
            variant={selectedState === state.code ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedState(state.code)}
          >
            {state.name}
          </Button>
        ))}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading weather alerts...</p>
        </div>
      )}

      {/* Weather Alerts by State */}
      {!loading && (
        <div className="space-y-6">
          {filteredData.map(stateData => (
            <Card key={stateData.state}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    {stateData.stateName}
                  </span>
                  <Badge variant="outline">
                    {stateData.alerts.length} {stateData.alerts.length === 1 ? 'Alert' : 'Alerts'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stateData.error ? (
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Error loading alerts for {stateData.stateName}: {stateData.error}
                    </AlertDescription>
                  </Alert>
                ) : stateData.alerts.length === 0 ? (
                  <div className="text-center py-6">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                      <Cloud className="h-6 w-6 text-green-600" />
                    </div>
                    <p className="text-green-800 font-medium">No active weather alerts</p>
                    <p className="text-sm text-muted-foreground">Clear conditions in {stateData.stateName}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stateData.alerts.map(alert => (
                      <WeatherAlertBar key={alert.id} alert={alert} showFullDetails />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Footer Info */}
      <Card>
        <CardContent className="p-4 text-center text-sm text-muted-foreground">
          <p>Weather data provided by the National Weather Service</p>
          <p>Alerts are updated automatically and cover areas relevant to fishing locations</p>
        </CardContent>
      </Card>
    </div>
  );
}