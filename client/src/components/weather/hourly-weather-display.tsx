import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Droplets, Wind, Thermometer, Eye, Clock, Calendar } from 'lucide-react';

interface HourlyForecast {
  startTime: string;
  endTime: string;
  temperature: number;
  temperatureUnit: string;
  temperatureTrend?: string;
  probabilityOfPrecipitation: {
    value: number | null;
  };
  relativeHumidity: {
    value: number | null;
  };
  windSpeed: string;
  windDirection: string;
  icon: string;
  shortForecast: string;
  detailedForecast: string;
  dewpoint?: {
    value: number;
    unitCode: string;
  };
}

interface HourlyWeatherDisplayProps {
  forecast: HourlyForecast[];
  location: {
    latitude: number;
    longitude: number;
  };
}

type SortOption = 'time' | 'temperature' | 'precipitation' | 'wind';
type TimeFilter = 'all' | '24h' | '48h' | '72h';

export default function HourlyWeatherDisplay({ forecast, location }: HourlyWeatherDisplayProps) {
  const [sortBy, setSortBy] = useState<SortOption>('time');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [viewMode, setViewMode] = useState<'hourly' | 'daily'>('daily');

  // Filter forecast by time period
  const filteredForecast = useMemo(() => {
    if (timeFilter === 'all') return forecast;
    
    const now = new Date();
    const hours = timeFilter === '24h' ? 24 : timeFilter === '48h' ? 48 : 72;
    const cutoff = new Date(now.getTime() + (hours * 60 * 60 * 1000));
    
    return forecast.filter(period => new Date(period.startTime) <= cutoff);
  }, [forecast, timeFilter]);

  // Sort forecast based on selected criteria
  const sortedForecast = useMemo(() => {
    const sorted = [...filteredForecast];
    
    switch (sortBy) {
      case 'temperature':
        return sorted.sort((a, b) => b.temperature - a.temperature);
      case 'precipitation':
        return sorted.sort((a, b) => 
          (b.probabilityOfPrecipitation.value || 0) - (a.probabilityOfPrecipitation.value || 0)
        );
      case 'wind':
        return sorted.sort((a, b) => {
          const aWind = parseFloat(a.windSpeed.replace(/[^\d.]/g, '')) || 0;
          const bWind = parseFloat(b.windSpeed.replace(/[^\d.]/g, '')) || 0;
          return bWind - aWind;
        });
      case 'time':
      default:
        return sorted.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    }
  }, [filteredForecast, sortBy]);

  // Group forecast by day for daily view
  const dailyForecast = useMemo(() => {
    const grouped: Record<string, HourlyForecast[]> = {};
    
    sortedForecast.forEach(period => {
      const date = new Date(period.startTime).toDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(period);
    });
    
    return grouped;
  }, [sortedForecast]);

  const formatTime = (timeString: string, includeDate = false) => {
    const date = new Date(timeString);
    const timeOptions: Intl.DateTimeFormatOptions = { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    };
    
    if (includeDate) {
      return date.toLocaleString('en-US', {
        ...timeOptions,
        month: 'short',
        day: 'numeric'
      });
    }
    
    return date.toLocaleTimeString('en-US', timeOptions);
  };

  const getTemperatureColor = (temp: number) => {
    if (temp >= 80) return 'text-red-600';
    if (temp >= 70) return 'text-orange-500';
    if (temp >= 60) return 'text-yellow-500';
    if (temp >= 50) return 'text-green-500';
    if (temp >= 40) return 'text-blue-500';
    return 'text-blue-700';
  };

  const getPrecipitationColor = (precip: number | null) => {
    if (!precip || precip === 0) return 'text-gray-400';
    if (precip >= 70) return 'text-blue-700';
    if (precip >= 50) return 'text-blue-500';
    if (precip >= 30) return 'text-blue-400';
    return 'text-blue-300';
  };

  const WeatherPeriodCard = ({ period }: { period: HourlyForecast }) => (
    <Card className="mb-2 hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">
              {formatTime(period.startTime, true)}
            </span>
          </div>
          <Badge variant="outline" className="text-xs">
            {period.shortForecast}
          </Badge>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Thermometer className="h-4 w-4 text-muted-foreground" />
            <span className={`font-semibold ${getTemperatureColor(period.temperature)}`}>
              {period.temperature}°{period.temperatureUnit}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Droplets className={`h-4 w-4 ${getPrecipitationColor(period.probabilityOfPrecipitation.value)}`} />
            <span>
              {period.probabilityOfPrecipitation.value || 0}%
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Wind className="h-4 w-4 text-muted-foreground" />
            <span>
              {period.windSpeed} {period.windDirection}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <span>
              {period.relativeHumidity.value || 0}%
            </span>
          </div>
        </div>
        
        {period.detailedForecast && (
          <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
            {period.detailedForecast}
          </p>
        )}
      </CardContent>
    </Card>
  );

  if (!forecast || forecast.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            3-Day Weather Forecast
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No weather data available for this location.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          3-Day Weather Forecast
        </CardTitle>
        <div className="flex flex-wrap gap-2 mt-4">
          <div className="flex gap-1">
            <Button
              variant={viewMode === 'hourly' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('hourly')}
            >
              Hourly
            </Button>
            <Button
              variant={viewMode === 'daily' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('daily')}
            >
              Daily
            </Button>
          </div>
          
          {viewMode === 'hourly' && (
            <div className="flex gap-1">
              {(['all', '24h', '48h', '72h'] as TimeFilter[]).map((filter) => (
                <Button
                  key={filter}
                  variant={timeFilter === filter ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTimeFilter(filter)}
                >
                  {filter === 'all' ? 'All' : filter}
                </Button>
              ))}
            </div>
          )}
          
          {viewMode === 'hourly' && (
            <div className="flex gap-1">
              <label className="text-sm font-medium self-center">Sort:</label>
              {(['time', 'temperature', 'precipitation', 'wind'] as SortOption[]).map((sort) => (
                <Button
                  key={sort}
                  variant={sortBy === sort ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSortBy(sort)}
                >
                  {sort.charAt(0).toUpperCase() + sort.slice(1)}
                </Button>
              ))}
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        {viewMode === 'hourly' ? (
          <div className="space-y-2">
            {sortedForecast.map((period, index) => (
              <WeatherPeriodCard key={`${period.startTime}-${index}`} period={period} />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(dailyForecast).map(([date, periods]) => {
              // Calculate daily summary from periods
              const dayPeriods = periods.filter(p => p.isDaytime);
              const nightPeriods = periods.filter(p => !p.isDaytime);
              
              const highTemp = Math.max(...periods.map(p => p.temperature));
              const lowTemp = Math.min(...periods.map(p => p.temperature));
              const maxPrecip = Math.max(...periods.map(p => p.probabilityOfPrecipitation?.value || 0));
              
              // Get representative day and night periods
              const dayPeriod = dayPeriods[0] || periods[0];
              const nightPeriod = nightPeriods[0] || periods[periods.length - 1];
              
              return (
                <div key={date} className="border rounded-lg p-4 bg-card">
                  <h3 className="font-semibold mb-3 text-lg">{date}</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Day Summary */}
                    <div className="flex items-center gap-3">
                      <img 
                        src={dayPeriod.icon} 
                        alt={dayPeriod.shortForecast}
                        className="w-12 h-12"
                      />
                      <div>
                        <div className="text-sm text-muted-foreground">Day</div>
                        <div className="font-medium">{dayPeriod.shortForecast}</div>
                        <div className="text-sm">
                          High: <span className="font-medium">{highTemp}°F</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Night Summary */}
                    <div className="flex items-center gap-3">
                      <img 
                        src={nightPeriod.icon} 
                        alt={nightPeriod.shortForecast}
                        className="w-12 h-12"
                      />
                      <div>
                        <div className="text-sm text-muted-foreground">Night</div>
                        <div className="font-medium">{nightPeriod.shortForecast}</div>
                        <div className="text-sm">
                          Low: <span className="font-medium">{lowTemp}°F</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Additional Details */}
                  <div className="mt-3 pt-3 border-t grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Precipitation:</span> {maxPrecip}%
                    </div>
                    <div>
                      <span className="text-muted-foreground">Wind:</span> {dayPeriod.windSpeed} {dayPeriod.windDirection}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Humidity:</span> {dayPeriod.relativeHumidity?.value || 'N/A'}%
                    </div>
                    <div>
                      <span className="text-muted-foreground">Periods:</span> {periods.length}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        <div className="mt-4 p-3 bg-muted rounded-lg text-xs text-muted-foreground">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium">Weather Data:</span>
            <span>National Weather Service</span>
          </div>
          <div>
            Location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          </div>
          <div>
            Showing {sortedForecast.length} periods
          </div>
        </div>
      </CardContent>
    </Card>
  );
}