import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplets, Wind, Thermometer, Calendar } from 'lucide-react';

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

interface DailyWeatherDisplayProps {
  forecast: HourlyForecast[];
  location: {
    latitude: number;
    longitude: number;
  };
}

export default function DailyWeatherDisplay({ forecast, location }: DailyWeatherDisplayProps) {
  // Group forecast by day and calculate daily summaries
  const dailyForecast = useMemo(() => {
    const grouped: Record<string, HourlyForecast[]> = {};
    
    // Group periods by day
    forecast.forEach(period => {
      const date = new Date(period.startTime).toDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(period);
    });

    // Calculate daily summaries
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
        nightForecast: nightPeriods.length > 0 ? nightPeriods[Math.floor(nightPeriods.length / 2)] : null,
        periods: periods.length
      };
    }).slice(0, 3); // Only show 3 days
  }, [forecast]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          3-Day Weather Forecast
        </CardTitle>
      </CardHeader>
      
      <CardContent>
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
      </CardContent>
    </Card>
  );
}