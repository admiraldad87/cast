import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Droplets, Wind, Thermometer, Calendar, MapPin } from 'lucide-react';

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

  // Group forecast by day for daily view (removing periods count)
  const dailyForecast = useMemo(() => {
    const grouped: Record<string, HourlyForecast[]> = {};
    
    sortedForecast.forEach(period => {
      const date = new Date(period.startTime).toDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(period);
    });

    return Object.entries(grouped).map(([date, periods]) => {
      const temps = periods.map(p => p.temperature);
      const precipChances = periods.map(p => p.probabilityOfPrecipitation?.value || 0);
      const winds = periods.map(p => parseFloat(p.windSpeed.replace(/[^\d.]/g, '')) || 0);
      
      // Get representative periods for day/night
      const dayPeriods = periods.filter(p => {
        const hour = new Date(p.startTime).getHours();
        return hour >= 6 && hour < 18; // 6 AM to 6 PM
      });
      const nightPeriods = periods.filter(p => {
        const hour = new Date(p.startTime).getHours();
        return hour < 6 || hour >= 18; // 6 PM to 6 AM
      });

      return {
        date,
        dayOfWeek: new Date(date).toLocaleDateString('en-US', { weekday: 'long' }),
        highTemp: Math.max(...temps),
        lowTemp: Math.min(...temps),
        maxPrecipChance: Math.max(...precipChances),
        avgWindSpeed: Math.round(winds.reduce((a, b) => a + b, 0) / winds.length),
        dayForecast: dayPeriods.length > 0 ? dayPeriods[Math.floor(dayPeriods.length / 2)] : periods[0],
        nightForecast: nightPeriods.length > 0 ? nightPeriods[Math.floor(nightPeriods.length / 2)] : null
        // Removed periods count - this was the "periods" display that user wanted removed
      };
    }).slice(0, 3); // Only show 3 days
  }, [sortedForecast]);

  const WeatherPeriodCard = ({ period }: { period: HourlyForecast }) => (
    <div className="flex items-center justify-between p-3 border rounded-lg bg-card">
      <div className="flex items-center gap-3">
        <img 
          src={period.icon} 
          alt={period.shortForecast}
          className="w-8 h-8"
        />
        <div>
          <div className="text-sm font-medium">
            {new Date(period.startTime).toLocaleDateString('en-US', { 
              weekday: 'short',
              hour: 'numeric',
              hour12: true
            })}
          </div>
          <div className="text-xs text-muted-foreground">
            {period.shortForecast}
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-1">
          <Thermometer className="h-4 w-4" />
          <span className="font-medium">{period.temperature}°</span>
        </div>
        
        {period.probabilityOfPrecipitation?.value && period.probabilityOfPrecipitation.value > 0 && (
          <div className="flex items-center gap-1">
            <Droplets className="h-4 w-4 text-blue-500" />
            <span>{period.probabilityOfPrecipitation.value}%</span>
          </div>
        )}
        
        <div className="flex items-center gap-1">
          <Wind className="h-4 w-4" />
          <span>{period.windSpeed}</span>
        </div>
      </div>
    </div>
  );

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
            {dailyForecast.map((day, index) => (
              <div key={day.date} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-medium">
                      {index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : day.dayOfWeek}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {new Date(day.date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold">
                      {day.highTemp}° / {day.lowTemp}°
                    </div>
                    <div className="flex gap-2 mt-1">
                      {day.maxPrecipChance > 20 && (
                        <Badge variant="secondary" className="text-xs">
                          <Droplets className="h-3 w-3 mr-1" />
                          {day.maxPrecipChance}%
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-xs">
                        <Wind className="h-3 w-3 mr-1" />
                        {day.avgWindSpeed} mph
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Day Forecast */}
                  <div className="flex items-center gap-3">
                    <img 
                      src={day.dayForecast.icon} 
                      alt={day.dayForecast.shortForecast}
                      className="w-8 h-8"
                    />
                    <div>
                      <div className="text-sm font-medium">Day</div>
                      <div className="text-sm text-muted-foreground">
                        {day.dayForecast.shortForecast}
                      </div>
                    </div>
                  </div>

                  {/* Night Forecast */}
                  {day.nightForecast && (
                    <div className="flex items-center gap-3">
                      <img 
                        src={day.nightForecast.icon} 
                        alt={day.nightForecast.shortForecast}
                        className="w-8 h-8"
                      />
                      <div>
                        <div className="text-sm font-medium">Night</div>
                        <div className="text-sm text-muted-foreground">
                          {day.nightForecast.shortForecast}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}