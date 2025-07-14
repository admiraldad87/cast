import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Star, MapPin, Clock, Target, Fish, Moon, Sun, CloudRain, ExternalLink, AlertTriangle } from 'lucide-react';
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
  brand?: string;
  slug: string;
  primaryColor: string;
  secondaryColor: string;
  description: string;
  imageUrl?: string;
  weight?: string;
  length?: string;
  price?: number;
  averageRating?: number;
  reviewCount?: number;
  reason: string;
  priceInfo?: {
    price: number;
    currency: string;
    isInStock: boolean;
  };
  trackerUrl: string;
  shopUrl?: string;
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
    queryKey: [`/api/striketime/creek/${selectedCreekId}`],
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

  // Mutation to generate new forecast
  const generateForecastMutation = useMutation({
    mutationFn: async (creekId: number) => {
      console.log('🎯 Generating forecast for creek ID:', creekId);
      const response = await apiRequest(`/api/striketime/generate/${creekId}`, {
        method: 'POST'
      });
      console.log('🎯 Generate forecast API response:', response);
      return response;
    },
    onSuccess: (data) => {
      console.log('🎯 Generate forecast successful:', data);
      queryClient.invalidateQueries({ queryKey: [`/api/striketime/creek/${selectedCreekId}`] });
      refetchForecast();
    },
    onError: (error) => {
      console.error('🎯 Generate forecast error:', error);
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

  // Location state
  const [locationStatus, setLocationStatus] = useState('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isInWebframe, setIsInWebframe] = useState(false);
  const [webframeName, setWebframeName] = useState('');

  // Detect if running in third-party webframe/embedded browser
  useEffect(() => {
    const detectWebframe = () => {
      try {
        // Check if page is in an iframe or embedded browser
        const isFramed = window.self !== window.top;
        
        // Detect specific embedded browsers by user agent
        const userAgent = navigator.userAgent.toLowerCase();
        const isMessenger = userAgent.includes('messenger') || userAgent.includes('fban') || userAgent.includes('fbav');
        const isInstagram = userAgent.includes('instagram');
        const isTikTok = userAgent.includes('tiktok') || userAgent.includes('musically');
        const isTwitter = userAgent.includes('twitter');
        const isLinkedIn = userAgent.includes('linkedin');
        const isWeChat = userAgent.includes('micromessenger');
        const isWhatsApp = userAgent.includes('whatsapp');
        
        // Check for WebView indicators
        const isWebView = userAgent.includes('webview') || userAgent.includes('wv');
        
        // Detect social media in-app browsers
        if (isMessenger) {
          setIsInWebframe(true);
          setWebframeName('Facebook Messenger');
        } else if (isInstagram) {
          setIsInWebframe(true);
          setWebframeName('Instagram');
        } else if (isTikTok) {
          setIsInWebframe(true);
          setWebframeName('TikTok');
        } else if (isTwitter) {
          setIsInWebframe(true);
          setWebframeName('Twitter');
        } else if (isLinkedIn) {
          setIsInWebframe(true);
          setWebframeName('LinkedIn');
        } else if (isWeChat) {
          setIsInWebframe(true);
          setWebframeName('WeChat');
        } else if (isWhatsApp) {
          setIsInWebframe(true);
          setWebframeName('WhatsApp');
        } else if (isFramed || isWebView) {
          setIsInWebframe(true);
          setWebframeName('embedded browser');
        }
        
        console.log('Webframe detection:', { 
          isFramed, 
          isMessenger, 
          isInstagram, 
          isTikTok, 
          isWebView, 
          userAgent,
          detected: isInWebframe ? webframeName : 'none'
        });
        
      } catch (error) {
        console.error('Error detecting webframe:', error);
      }
    };

    detectWebframe();
  }, []);
  
  // Get user's current location with enhanced error handling
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Location not supported by browser');
      setTimeout(() => setLocationStatus(''), 3000);
      return;
    }

    // Check if in webframe and warn before attempting location
    if (isInWebframe) {
      setLocationStatus(`Location typically doesn't work in ${webframeName}. Try opening this page in your main browser first.`);
      setTimeout(() => setLocationStatus(''), 7000);
      return;
    }

    setIsGettingLocation(true);
    setLocationStatus('Getting your location...');
    
    // Check if location is available and request permission
    navigator.permissions?.query({name: 'geolocation'}).then((permissionStatus) => {
      console.log('Location permission status:', permissionStatus.state);
      
      if (permissionStatus.state === 'denied') {
        setLocationStatus('Location permission denied. Please enable location access in your browser settings.');
        setIsGettingLocation(false);
        setTimeout(() => setLocationStatus(''), 5000);
        return;
      }
    }).catch(() => {
      // permissions API not supported, continue with location request
    });
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          // Get city name using reverse geocoding
          const geocodeResponse = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
          const locationData = await geocodeResponse.json();
          const city = locationData.city || locationData.locality || 'your area';
          
          setLocationStatus(`Finding a creek near you in ${city}...`);
          
          const nearestCreek = await findNearestCreek(latitude, longitude);
          console.log('🎯 Nearest creek found:', nearestCreek);
          
          if (nearestCreek && nearestCreek.id) {
            setSelectedCreekId(nearestCreek.id);
            setLocationStatus(`Found ${nearestCreek.name}!`);
            setNewLocation({
              name: `My Location (${nearestCreek.name})`,
              latitude: latitude.toString(),
              longitude: longitude.toString()
            });
            setTimeout(() => setLocationStatus(''), 3000);
          } else {
            setLocationStatus('No creeks found nearby');
            setTimeout(() => setLocationStatus(''), 3000);
          }
        } catch (error) {
          console.error('Error finding nearest creek:', error);
          setLocationStatus('Error finding creek');
          setTimeout(() => setLocationStatus(''), 3000);
        } finally {
          setIsGettingLocation(false);
        }
      },
      (error) => {
        console.error('Location error:', error);
        setIsGettingLocation(false);
        
        let errorMessage = 'Location access denied';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location permission denied. Please enable location access in your browser settings and try again.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information unavailable. Check your internet connection.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out. Please try again.";
            break;
          default:
            errorMessage = "Unable to retrieve location. Please try again or enter your location manually.";
            break;
        }
        
        setLocationStatus(errorMessage);
        setTimeout(() => setLocationStatus(''), 7000);
      },
      {
        timeout: 10000, // 10 second timeout
        enableHighAccuracy: true,
        maximumAge: 300000 // 5 minutes
      }
    );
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

      {/* Webframe Warning */}
      {isInWebframe && (
        <Alert className="mb-6 border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium mb-2">Location Services Restricted</p>
                <p className="text-sm">
                  You're viewing this page in {webframeName}. Location access is typically blocked in embedded browsers. 
                  For the best experience and to use location features, please open this page in your phone's main browser.
                </p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="ml-4 flex-shrink-0 border-orange-300 text-orange-700 hover:bg-orange-100"
                onClick={() => {
                  const currentUrl = window.location.href;
                  window.open(currentUrl, '_blank');
                }}
              >
                <ExternalLink className="h-4 w-4 mr-1" />
                Open in Browser
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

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
          
          {/* Location Status */}
          {locationStatus && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2">
                {isGettingLocation && <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>}
                <span className="text-blue-700">{locationStatus}</span>
              </div>
              {locationStatus.includes('denied') && (
                <div className="mt-2 text-sm text-gray-600">
                  <p><strong>To enable location access:</strong></p>
                  <ul className="list-disc list-inside mt-1 space-y-1">
                    <li><strong>Chrome/Edge:</strong> Click the location icon in the address bar</li>
                    <li><strong>Firefox:</strong> Click the shield icon and allow location</li>
                    <li><strong>Safari:</strong> Go to Safari → Settings → Websites → Location</li>
                    <li><strong>Mobile:</strong> Check your browser's location permissions in device settings</li>
                  </ul>
                  <p className="mt-2">Alternatively, you can manually select a creek from your saved locations or add a new location below.</p>
                </div>
              )}
            </div>
          )}
          
          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              onClick={getCurrentLocation}
              disabled={isGettingLocation}
              className="flex items-center gap-2"
            >
              <Target className="h-4 w-4" />
              {isGettingLocation ? 'Finding Location...' : 'Use My Location'}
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
                  <p className="text-lg leading-relaxed mb-4">{forecast.horoscopeText}</p>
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
                      <div key={lure.id} className="border rounded-lg p-4 hover:bg-gray-50">
                        {/* Mobile-First Layout */}
                        <div className="flex gap-3">
                          {/* Rank Badge */}
                          <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0">
                            {index + 1}
                          </div>
                          
                          {/* Lure Image */}
                          {lure.imageUrl && (
                            <img 
                              src={lure.imageUrl} 
                              alt={lure.name}
                              className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg flex-shrink-0"
                            />
                          )}
                          
                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            {/* Header */}
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-base sm:text-lg truncate">{lure.name}</h4>
                                {lure.brand && (
                                  <p className="text-gray-500 text-sm">by {lure.brand}</p>
                                )}
                                
                                {/* Price - Mobile Prominent */}
                                {lure.priceInfo && (
                                  <div className="sm:hidden mt-1">
                                    <span className="text-lg font-bold text-green-600">
                                      ${lure.priceInfo.price}
                                    </span>
                                    <span className="text-xs text-gray-500 ml-2">
                                      {lure.priceInfo.retailer || 'Available'}
                                    </span>
                                  </div>
                                )}
                              </div>
                              
                              {/* Price - Desktop */}
                              {lure.priceInfo && (
                                <div className="hidden sm:block text-right">
                                  <p className="text-lg font-bold text-green-600">
                                    ${lure.priceInfo.price}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {lure.priceInfo.retailer || 'Available'}
                                  </p>
                                </div>
                              )}
                            </div>
                            
                            {/* Reason */}
                            <p className="text-gray-600 text-sm mt-2 line-clamp-2">{lure.reason}</p>
                            
                            {/* Specs */}
                            <div className="flex flex-wrap gap-3 text-xs text-gray-500 mt-2">
                              {lure.weight && <span>Weight: {lure.weight}</span>}
                              {lure.length && <span>Length: {lure.length}</span>}
                              {lure.averageRating && (
                                <span className="flex items-center gap-1">
                                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                  {lure.averageRating} ({lure.reviewCount} reviews)
                                </span>
                              )}
                            </div>
                            
                            {/* Color Badges */}
                            <div className="flex gap-2 mt-2">
                              <Badge style={{backgroundColor: lure.primaryColor.toLowerCase(), color: 'white'}} className="text-xs">
                                {lure.primaryColor}
                              </Badge>
                              <Badge variant="outline" style={{borderColor: lure.secondaryColor.toLowerCase(), color: lure.secondaryColor.toLowerCase()}} className="text-xs">
                                {lure.secondaryColor}
                              </Badge>
                            </div>
                            
                            {/* Action Buttons - Mobile Optimized */}
                            <div className="flex gap-2 mt-3">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => window.location.href = lure.trackerUrl}
                                className="flex-1 text-sm font-medium"
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                View Details
                              </Button>
                              
                              {lure.shopUrl && (
                                <Button 
                                  size="sm"
                                  onClick={() => window.location.href = lure.shopUrl}
                                  className="flex-1 text-sm font-medium"
                                >
                                  <Target className="h-4 w-4 mr-2" />
                                  Shop Now
                                </Button>
                              )}
                            </div>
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
                <Fish className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No forecast available for this location today</h3>
                <p className="text-gray-600 mb-4">Generate a personalized fishing forecast with solunar times, weather insights, and lure recommendations.</p>
                <Button 
                  onClick={() => generateForecastMutation.mutate(selectedCreekId!)}
                  disabled={generateForecastMutation.isPending}
                  className="mt-4"
                >
                  {generateForecastMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Generating Forecast...
                    </>
                  ) : (
                    'Generate Forecast'
                  )}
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