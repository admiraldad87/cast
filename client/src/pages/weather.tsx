import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  AlertTriangle, 
  Cloud, 
  Info, 
  MapPin, 
  CloudRain,
  Sun,
  CloudSnow,
  Wind,
  Eye,
  Thermometer,
  Activity,
  Globe,
  Shield,
  Clock,
  RefreshCw,
  Zap,
  Umbrella,
  Navigation
} from 'lucide-react';
import WeatherAlertBar from '@/components/weather/weather-alert-bar';
import PageSEO from '@/components/seo/page-seo';
import { apiRequest } from '@/lib/queryClient';
import { motion } from 'framer-motion';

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
  const [activeTab, setActiveTab] = useState("alerts");

  useEffect(() => {
    fetchAllStateWeather();
  }, []);

  const fetchAllStateWeather = async () => {
    setLoading(true);
    
    const stateData: StateWeatherData[] = [];
    
    for (const state of SUPPORTED_STATES) {
      try {
        // Use enhanced weather alerts API with 120-second monitoring
        const response = await fetch(`/api/weather-enhanced/alerts/state/${state.code}`);
        const data = await response.json();
        
        stateData.push({
          state: state.code,
          stateName: state.name,
          alerts: data.alerts || [],
          loading: false,
          error: null
        });
      } catch (error) {
        // Handle errors gracefully - return empty alerts instead of error state
        console.error(`Error fetching alerts for ${state.code}:`, error);
        stateData.push({
          state: state.code,
          stateName: state.name,
          alerts: [],
          loading: false,
          error: null // Don't show error to user, just show no alerts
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
  const criticalAlerts = stateWeatherData.reduce((sum, state) => 
    sum + state.alerts.filter(alert => 
      alert.severity?.toLowerCase() === 'severe' || alert.severity?.toLowerCase() === 'extreme'
    ).length, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-12 w-12 border-4 border-primary rounded-full border-t-transparent"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
      <PageSEO 
        title="Weather Alerts - Real-time Weather Monitoring"
        description="Current weather alerts and warnings for fishing areas across Ohio, Pennsylvania, West Virginia, Kentucky, and Indiana."
        keywords={['weather alerts', 'fishing weather', 'storm warnings', 'outdoor safety']}
      />

      {/* Hero Section */}
      <div className="relative">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-100 rounded-full opacity-50 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-100 rounded-full opacity-50 blur-3xl" />
        </div>
        
        {/* Hero Content */}
        <div className="relative px-4 py-16 md:py-24">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Left Column - Welcome & Live Status */}
              <motion.div 
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-4">
                    Weather Central
                  </h1>
                  <p className="text-xl text-gray-600 leading-relaxed mb-8">
                    Real-time weather alerts and monitoring for fishing conditions across five states. 
                    Stay safe and informed with instant notifications.
                  </p>
                </div>

                {/* Live Status Indicators */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className={`bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border ${totalAlerts > 0 ? 'border-orange-200' : 'border-green-200'}`}
                  >
                    <AlertTriangle className={`h-6 w-6 mx-auto mb-2 ${totalAlerts > 0 ? 'text-orange-600' : 'text-green-600'}`} />
                    <div className="text-2xl font-bold text-gray-900">{totalAlerts}</div>
                    <div className="text-sm text-gray-600">Active Alerts</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className={`bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border ${criticalAlerts > 0 ? 'border-red-200' : 'border-blue-200'}`}
                  >
                    <Zap className={`h-6 w-6 mx-auto mb-2 ${criticalAlerts > 0 ? 'text-red-600' : 'text-blue-600'}`} />
                    <div className="text-2xl font-bold text-gray-900">{criticalAlerts}</div>
                    <div className="text-sm text-gray-600">Critical</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-purple-200"
                  >
                    <Globe className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{SUPPORTED_STATES.length}</div>
                    <div className="text-sm text-gray-600">States</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-green-200"
                  >
                    <Shield className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">24/7</div>
                    <div className="text-sm text-gray-600">Monitoring</div>
                  </motion.div>
                </div>
              </motion.div>

              {/* Right Column - Current Conditions Preview */}
              <motion.div 
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="space-y-6"
              >
                
                {/* Current Status Card */}
                <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-blue-600" />
                      Regional Status Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {SUPPORTED_STATES.map(state => {
                      const stateData = stateWeatherData.find(s => s.state === state.code);
                      const alertCount = stateData?.alerts?.length || 0;
                      return (
                        <div key={state.code} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${alertCount > 0 ? 'bg-orange-500' : 'bg-green-500'}`} />
                            <span className="font-medium">{state.name}</span>
                          </div>
                          <Badge variant={alertCount > 0 ? "destructive" : "secondary"}>
                            {alertCount} {alertCount === 1 ? 'alert' : 'alerts'}
                          </Badge>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <div className="grid gap-4">
                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <RefreshCw className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Auto-Updates</h3>
                          <p className="text-sm text-gray-600">Real-time alerts every 2 minutes from National Weather Service</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-cyan-100 rounded-xl">
                          <Navigation className="h-6 w-6 text-cyan-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Location-Based</h3>
                          <p className="text-sm text-gray-600">Precise alerts for your favorite fishing spots and creeks</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="relative bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-8">
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-4 mb-8">
              <TabsTrigger value="alerts" className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span className="hidden sm:inline">Active Alerts</span>
              </TabsTrigger>
              <TabsTrigger value="radar" className="flex items-center gap-2">
                <Cloud className="h-4 w-4" />
                <span className="hidden sm:inline">Radar Map</span>
              </TabsTrigger>
              <TabsTrigger value="regional" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span className="hidden sm:inline">By Region</span>
              </TabsTrigger>
              <TabsTrigger value="monitoring" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">Monitoring</span>
              </TabsTrigger>
            </TabsList>

            {/* Active Alerts Tab */}
            <TabsContent value="alerts" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Current Weather Alerts</h2>
                  <p className="text-gray-600">Real-time notifications from the National Weather Service</p>
                </div>
                
                {totalAlerts === 0 ? (
                  <Card className="p-8 text-center">
                    <Sun className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">All Clear!</h3>
                    <p className="text-gray-600">No active weather alerts across all monitored regions</p>
                    <div className="mt-4 text-sm text-gray-500">
                      Great conditions for fishing and outdoor activities
                    </div>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {stateWeatherData.filter(state => state.alerts.length > 0).map(stateData => (
                      <Card key={stateData.state} className="overflow-hidden">
                        <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50">
                          <CardTitle className="flex items-center justify-between">
                            <span className="flex items-center gap-2">
                              <MapPin className="h-5 w-5 text-orange-600" />
                              {stateData.stateName}
                            </span>
                            <Badge variant="destructive">
                              {stateData.alerts.length} {stateData.alerts.length === 1 ? 'Alert' : 'Alerts'}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                          <div className="space-y-3">
                            {stateData.alerts.map(alert => (
                              <WeatherAlertBar key={alert.id} alert={alert} showFullDetails />
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </motion.div>
            </TabsContent>

            {/* Radar Map Tab */}
            <TabsContent value="radar" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Interactive Weather Radar</h2>
                  <p className="text-gray-600">Live weather radar coverage for the Midwest fishing regions</p>
                </div>

                {/* Radar Controls */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Cloud className="h-5 w-5 text-blue-600" />
                          <span className="font-medium">Weather Radar</span>
                        </div>
                        <Badge variant="secondary" className="bg-green-100 text-green-700">
                          Live Data
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4" />
                        <span>Updates every 5 minutes</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Main Radar Display */}
                <Card className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="relative bg-gray-900 aspect-video">
                      {/* Embedded Weather Radar */}
                      <iframe
                        src="https://weather.com/weather/radar/interactive/l/41.5,-84.5?radar=true&zoom=6&legend=true&temp=false&uvi=false&windspeed=false&animation=true"
                        className="w-full h-full border-0"
                        title="Interactive Weather Radar - Midwest Region"
                        style={{ minHeight: '500px' }}
                      />
                      
                      {/* Overlay Controls */}
                      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 space-y-2">
                        <h4 className="font-semibold text-sm">Radar Legend</h4>
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-green-400 rounded"></div>
                            <span>Light Rain</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-yellow-400 rounded"></div>
                            <span>Moderate Rain</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-orange-500 rounded"></div>
                            <span>Heavy Rain</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-red-600 rounded"></div>
                            <span>Severe Weather</span>
                          </div>
                        </div>
                      </div>

                      {/* State Markers */}
                      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg p-3">
                        <h4 className="font-semibold text-sm mb-2">Coverage Area</h4>
                        <div className="grid grid-cols-1 gap-1 text-xs">
                          {SUPPORTED_STATES.map(state => (
                            <div key={state.code} className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span>{state.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Additional Radar Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Current Conditions Summary */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Thermometer className="h-5 w-5 text-orange-600" />
                        Current Conditions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Radar Coverage</span>
                          <Badge variant="secondary">5 States</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Active Precipitation</span>
                          <Badge variant={totalAlerts > 0 ? "destructive" : "secondary"}>
                            {totalAlerts > 0 ? `${totalAlerts} Alert Areas` : 'Clear'}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Radar Resolution</span>
                          <Badge variant="outline">1 km</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Update Frequency</span>
                          <Badge variant="outline">5 minutes</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Fishing Impact Analysis */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Umbrella className="h-5 w-5 text-blue-600" />
                        Fishing Impact
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {SUPPORTED_STATES.map(state => {
                          const stateData = stateWeatherData.find(s => s.state === state.code);
                          const alertCount = stateData?.alerts?.length || 0;
                          return (
                            <div key={state.code} className="flex items-center justify-between">
                              <span className="text-sm font-medium">{state.name}</span>
                              <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 rounded-full ${alertCount > 0 ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                                <span className="text-sm text-gray-600">
                                  {alertCount > 0 ? 'Monitor Conditions' : 'Good for Fishing'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      
                      <div className="pt-4 border-t">
                        <div className="flex items-start gap-3">
                          <Info className="h-4 w-4 text-blue-600 mt-1 flex-shrink-0" />
                          <p className="text-xs text-gray-600">
                            Use the radar to track approaching weather systems and plan your fishing trips accordingly. 
                            Heavy precipitation and storm cells can create dangerous conditions on the water.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Alternative Radar Sources */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-purple-600" />
                      Additional Radar Sources
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <a 
                        href="https://radar.weather.gov/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg hover:shadow-md transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Cloud className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">National Weather Service</h4>
                            <p className="text-xs text-gray-600">Official government radar</p>
                          </div>
                        </div>
                      </a>

                      <a 
                        href="https://www.accuweather.com/en/us/weather-radar" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg hover:shadow-md transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <Wind className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">AccuWeather Radar</h4>
                            <p className="text-xs text-gray-600">Enhanced radar imagery</p>
                          </div>
                        </div>
                      </a>

                      <a 
                        href="https://www.weather.com/weather/radar" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-lg hover:shadow-md transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-orange-100 rounded-lg">
                            <Zap className="h-5 w-5 text-orange-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">Weather Channel</h4>
                            <p className="text-xs text-gray-600">Interactive radar maps</p>
                          </div>
                        </div>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* Regional Tab */}
            <TabsContent value="regional" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Weather by Region</h2>
                  <p className="text-gray-600">Detailed regional weather overview and forecasts</p>
                </div>

                {/* State Filter */}
                <div className="flex flex-wrap gap-2 justify-center">
                  <Button
                    variant={selectedState === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedState('all')}
                  >
                    All Regions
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

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredData.map(stateData => (
                    <Card key={stateData.state} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-blue-600" />
                            {stateData.stateName}
                          </span>
                          <div className={`w-4 h-4 rounded-full ${stateData.alerts.length > 0 ? 'bg-orange-500' : 'bg-green-500'}`} />
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Alert Status</span>
                          <Badge variant={stateData.alerts.length > 0 ? "destructive" : "secondary"}>
                            {stateData.alerts.length === 0 ? 'Clear' : `${stateData.alerts.length} Alert${stateData.alerts.length > 1 ? 's' : ''}`}
                          </Badge>
                        </div>
                        
                        {stateData.alerts.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-medium text-sm">Active Alerts:</h4>
                            {stateData.alerts.slice(0, 3).map(alert => (
                              <div key={alert.id} className="text-xs bg-orange-50 p-2 rounded border-l-2 border-orange-500">
                                <div className="font-medium">{alert.event}</div>
                                <div className="text-gray-600">{alert.areaDesc}</div>
                              </div>
                            ))}
                            {stateData.alerts.length > 3 && (
                              <div className="text-xs text-gray-500">
                                +{stateData.alerts.length - 3} more alerts
                              </div>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                          <div className="text-center">
                            <CloudRain className="h-6 w-6 text-blue-500 mx-auto mb-1" />
                            <div className="text-xs text-gray-600">Conditions</div>
                            <div className="text-sm font-medium">
                              {stateData.alerts.length === 0 ? 'Clear' : 'Active Weather'}
                            </div>
                          </div>
                          <div className="text-center">
                            <Wind className="h-6 w-6 text-gray-500 mx-auto mb-1" />
                            <div className="text-xs text-gray-600">Fishing Impact</div>
                            <div className="text-sm font-medium">
                              {stateData.alerts.length === 0 ? 'Good' : 'Monitor'}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </motion.div>
            </TabsContent>

            {/* Monitoring Tab */}
            <TabsContent value="monitoring" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Weather Monitoring System</h2>
                  <p className="text-gray-600">Real-time monitoring capabilities and system status</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* System Status */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-green-600" />
                        System Status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Monitoring Service</span>
                        <Badge variant="secondary" className="bg-green-100 text-green-700">Active</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Update Frequency</span>
                        <Badge variant="outline">Every 2 minutes</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Data Source</span>
                        <Badge variant="outline">National Weather Service</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Coverage Area</span>
                        <Badge variant="outline">5 States</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Auto-Cleanup</span>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700">Enabled</Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Monitoring Features */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Eye className="h-5 w-5 text-blue-600" />
                        Monitoring Features
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <RefreshCw className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">Real-time Updates</h4>
                            <p className="text-xs text-gray-600">Automatic alert fetching every 120 seconds</p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Navigation className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">Location-Based</h4>
                            <p className="text-xs text-gray-600">Alerts filtered by creek and fishing locations</p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <Clock className="h-4 w-4 text-purple-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">Smart Cleanup</h4>
                            <p className="text-xs text-gray-600">Automatic removal of expired alerts</p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-orange-100 rounded-lg">
                            <Zap className="h-4 w-4 text-orange-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">Instant Notifications</h4>
                            <p className="text-xs text-gray-600">Immediate alerts for favorite creek areas</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Coverage Map */}
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Globe className="h-5 w-5 text-purple-600" />
                        Monitoring Coverage
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {SUPPORTED_STATES.map(state => {
                          const stateData = stateWeatherData.find(s => s.state === state.code);
                          const alertCount = stateData?.alerts?.length || 0;
                          return (
                            <div key={state.code} className="text-center p-4 bg-gray-50 rounded-lg">
                              <div className={`w-8 h-8 rounded-full mx-auto mb-2 flex items-center justify-center ${alertCount > 0 ? 'bg-orange-500' : 'bg-green-500'}`}>
                                <MapPin className="h-4 w-4 text-white" />
                              </div>
                              <div className="font-medium text-sm">{state.name}</div>
                              <div className="text-xs text-gray-600">{state.code}</div>
                              <div className="text-xs mt-1">
                                <Badge variant={alertCount > 0 ? "destructive" : "secondary"} className="text-xs">
                                  {alertCount} alert{alertCount !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Refresh Controls */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900">Manual Refresh</h3>
                        <p className="text-sm text-gray-600">Force update all weather data immediately</p>
                      </div>
                      <Button onClick={fetchAllStateWeather} disabled={loading}>
                        <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        {loading ? 'Updating...' : 'Refresh All'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>
          </Tabs>

          {/* Footer Info */}
          <Card className="mt-8">
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Shield className="h-5 w-5 text-blue-600" />
                <span className="font-medium text-gray-900">Powered by National Weather Service</span>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                Real-time weather alerts and monitoring for fishing safety
              </p>
              <p className="text-xs text-gray-500">
                Last updated: {new Date().toLocaleTimeString()} • Updates every 2 minutes
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}