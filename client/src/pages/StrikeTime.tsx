import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Star, MapPin, Clock, Target, Fish, Moon, Sun, CloudRain } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface SolunarTime {
  start: string;
  end: string;
  type: 'major' | 'minor';
}

interface SolunarData {
  major: SolunarTime[];
  minor: SolunarTime[];
  moonPhase: 'new' | 'waxing' | 'full' | 'waning';
  quality: 'excellent' | 'good' | 'fair';
}

interface LureRecommendation {
  id: number;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  description: string;
  imageUrl?: string;
  reason: string;
}

interface StrikeTimeForecast {
  id: number;
  creekId: number;
  date: string;
  horoscopeText: string; // API returns horoscopeText, not forecastText
  fishingScore: number;
  weatherConditions: string;
  solunarTimes: SolunarData;
  lureRecommendations: LureRecommendation[];
  alertsIncluded: any[];
  createdAt: string;
}

interface UserLocation {
  id: number;
  name: string;
  latitude: string;
  longitude: string;
  isDefault: boolean;
  creek?: any;
}

export default function StrikeTime() {
  const [selectedCreekId, setSelectedCreekId] = useState<number | null>(null);
  const [searchLocation, setSearchLocation] = useState('');
  const [newLocation, setNewLocation] = useState({
    name: '',
    latitude: '',
    longitude: ''
  });
  const queryClient = useQueryClient();

  // Get user's saved locations
  const { data: userLocations, isLoading: locationsLoading } = useQuery({
    queryKey: ['/api/striketime/locations'],
    enabled: true
  });

  // Get forecast for selected creek
  const { data: forecast, isLoading: forecastLoading, refetch: refetchForecast } = useQuery({
    queryKey: ['/api/striketime/creek', selectedCreekId],
    enabled: !!selectedCreekId
  });

  // Mutation to save new location
  const saveLocationMutation = useMutation({
    mutationFn: (locationData: any) => apiRequest('/api/striketime/locations', {
      method: 'POST',
      body: JSON.stringify(locationData)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/striketime/locations'] });
      setNewLocation({ name: '', latitude: '', longitude: '' });
    }
  });

  // Find nearest creek for coordinates
  const findNearestCreek = async (lat: number, lon: number) => {
    try {
      const response = await apiRequest(`/api/striketime/nearest-creek?lat=${lat}&lon=${lon}`);
      return response;
    } catch (error) {
      console.error('Error finding nearest creek:', error);
      return null;
    }
  };

  // Get user's current location
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        const nearestCreek = await findNearestCreek(latitude, longitude);
        
        if (nearestCreek) {
          setSelectedCreekId(nearestCreek.id);
          setNewLocation({
            name: `My Location (${nearestCreek.name})`,
            latitude: latitude.toString(),
            longitude: longitude.toString()
          });
        }
      });
    }
  };

  // Set default creek on load
  useEffect(() => {
    if (userLocations && userLocations.length > 0 && !selectedCreekId) {
      const defaultLocation = userLocations.find((loc: UserLocation) => loc.isDefault) || userLocations[0];
      if (defaultLocation.creek) {
        setSelectedCreekId(defaultLocation.creek.id);
      }
    }
  }, [userLocations, selectedCreekId]);

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600 bg-green-100';
    if (score >= 6) return 'text-yellow-600 bg-yellow-100';
    if (score >= 4) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  const getMoonIcon = (phase: string) => {
    switch (phase) {
      case 'new': return '🌑';
      case 'waxing': return '🌓';
      case 'full': return '🌕';
      case 'waning': return '🌗';
      default: return '🌙';
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          🎯 StrikeTime Fishing Forecast
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Get your personalized daily fishing forecast with solunar times, weather insights, 
          and top lure recommendations for your favorite fishing spots.
        </p>
      </div>

      {/* Location Selection */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Choose Your Fishing Location
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {userLocations && userLocations.map((location: UserLocation) => (
              <Button
                key={location.id}
                variant={location.creek?.id === selectedCreekId ? 'default' : 'outline'}
                onClick={() => setSelectedCreekId(location.creek?.id)}
                className="flex items-center gap-2"
              >
                <MapPin className="h-4 w-4" />
                {location.name}
                {location.isDefault && <Star className="h-3 w-3 fill-current" />}
              </Button>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              onClick={getCurrentLocation}
              className="flex items-center gap-2"
            >
              <Target className="h-4 w-4" />
              Use My Location
            </Button>
            
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Add Location</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Fishing Location</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="locationName">Location Name</Label>
                    <Input
                      id="locationName"
                      placeholder="My Favorite Spot"
                      value={newLocation.name}
                      onChange={(e) => setNewLocation({...newLocation, name: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="latitude">Latitude</Label>
                      <Input
                        id="latitude"
                        placeholder="40.123456"
                        value={newLocation.latitude}
                        onChange={(e) => setNewLocation({...newLocation, latitude: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="longitude">Longitude</Label>
                      <Input
                        id="longitude"
                        placeholder="-83.123456"
                        value={newLocation.longitude}
                        onChange={(e) => setNewLocation({...newLocation, longitude: e.target.value})}
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={() => saveLocationMutation.mutate(newLocation)}
                    disabled={!newLocation.name || !newLocation.latitude || !newLocation.longitude}
                    className="w-full"
                  >
                    Save Location
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Forecast Display */}
      {selectedCreekId && (
        <>
          {forecastLoading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p>Consulting the cosmic fishing forces...</p>
              </CardContent>
            </Card>
          ) : forecast ? (
            <div className="space-y-6">
              {/* Main Forecast */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Fish className="h-5 w-5" />
                      Today's Fishing Forecast
                    </CardTitle>
                    <Badge className={`px-3 py-1 text-lg font-bold ${getScoreColor(forecast.fishingScore)}`}>
                      {forecast.fishingScore}/10
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-lg leading-relaxed mb-4">{forecast.forecastText}</p>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <CloudRain className="h-4 w-4" />
                      {forecast.weatherConditions}
                    </span>
                    <span>
                      {getMoonIcon(forecast.solunarTimes.moonPhase)} {forecast.solunarTimes.moonPhase} moon
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Solunar Times */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Prime Strike Times
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold text-green-700 mb-3 flex items-center gap-2">
                        <Sun className="h-4 w-4" />
                        Major Feeding Periods (90 min)
                      </h4>
                      <div className="space-y-2">
                        {forecast.solunarTimes.major.map((time, index) => (
                          <div key={index} className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                            <span className="font-medium">{time.start} - {time.end}</span>
                            <Badge variant="secondary">Peak Activity</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold text-blue-700 mb-3 flex items-center gap-2">
                        <Moon className="h-4 w-4" />
                        Minor Feeding Periods (30 min)
                      </h4>
                      <div className="space-y-2">
                        {forecast.solunarTimes.minor.map((time, index) => (
                          <div key={index} className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                            <span className="font-medium">{time.start} - {time.end}</span>
                            <Badge variant="outline">Good Activity</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 text-center">
                      Solunar Quality: <span className="font-semibold capitalize">{forecast.solunarTimes.quality}</span>
                      {' '}• Moon Phase: <span className="font-semibold">{getMoonIcon(forecast.solunarTimes.moonPhase)} {forecast.solunarTimes.moonPhase}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Lure Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Top 5 Lure Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    {forecast.lureRecommendations.map((lure: LureRecommendation, index) => (
                      <div key={lure.id} className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50">
                        <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                          {index + 1}
                        </div>
                        
                        {lure.imageUrl && (
                          <img 
                            src={lure.imageUrl} 
                            alt={lure.name}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        )}
                        
                        <div className="flex-1">
                          <h4 className="font-semibold text-lg">{lure.name}</h4>
                          <p className="text-gray-600 text-sm mb-2">{lure.reason}</p>
                          <div className="flex gap-2">
                            <Badge style={{backgroundColor: lure.primaryColor.toLowerCase(), color: 'white'}}>
                              {lure.primaryColor}
                            </Badge>
                            <Badge variant="outline" style={{borderColor: lure.secondaryColor.toLowerCase(), color: lure.secondaryColor.toLowerCase()}}>
                              {lure.secondaryColor}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Weather Alerts */}
              {forecast.alertsIncluded && forecast.alertsIncluded.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-orange-600">
                      <CloudRain className="h-5 w-5" />
                      Weather Alerts
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {forecast.alertsIncluded.map((alert: any, index) => (
                        <div key={index} className="p-4 border-l-4 border-orange-500 bg-orange-50">
                          <h4 className="font-semibold text-orange-800">{alert.event}</h4>
                          <p className="text-orange-700 text-sm">{alert.headline}</p>
                          <p className="text-xs text-orange-600 mt-1">
                            Effective until: {new Date(alert.expires).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-gray-600">No forecast available for this location today.</p>
                <Button 
                  onClick={() => refetchForecast()}
                  className="mt-4"
                >
                  Generate Forecast
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!selectedCreekId && (
        <Card>
          <CardContent className="p-8 text-center">
            <Fish className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Select a Fishing Location</h3>
            <p className="text-gray-600">Choose a saved location or add a new one to get your personalized fishing horoscope.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}