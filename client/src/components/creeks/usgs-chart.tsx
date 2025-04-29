import { useState, useEffect } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

type TimeSeriesData = {
  dateTime: string;
  value: string | number;
}

type ChartData = {
  time: string;
  value: number;
  rawDate: Date;
}

type ChartDisplayOptions = '1d' | '7d' | '14d' | '30d' | '1y' | 'all';

type USGSChartProps = {
  creekId: number;
  usgsId: string;
  timeSeries?: any[];
  parameterCode?: string;
  title?: string;
  color?: string;
  yAxisLabel?: string;
}

export default function USGSChart({ 
  creekId, 
  usgsId, 
  timeSeries, 
  parameterCode = '00060', // Default to discharge
  title = 'USGS Data Chart',
  color = '#3b82f6',
  yAxisLabel = 'Value'
}: USGSChartProps) {
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<ChartDisplayOptions>('7d');
  
  // Debug time range change
  useEffect(() => {
    console.log("Time range changed to:", timeRange);
    
    // Fetch data whenever time range changes
    fetchHistoricalData(timeRange);
  }, [timeRange]);
  
  // Function to convert time range to USGS period format
  const timeRangeToPeriod = (range: ChartDisplayOptions): string => {
    switch(range) {
      case '1d': return 'P1D';
      case '7d': return 'P7D';
      case '14d': return 'P14D';
      case '30d': return 'P30D';
      case '1y': return 'P1Y';
      case 'all': return 'P1Y'; // Default to 1 year for 'all' option
      default: return 'P7D';
    }
  };
  
  // Fetch historical data from our new API endpoint
  const fetchHistoricalData = async (range: ChartDisplayOptions) => {
    try {
      setLoading(true);
      setError(null);
      
      // Map the time range to a period string the USGS API understands
      const period = timeRangeToPeriod(range);
      
      console.log(`Fetching historical data for creek ${usgsId} with period ${period}`);
      
      // Call our new API endpoint to get historical data - must include the exact path
      const response = await fetch(`/api/creeks/${usgsId}/historical?period=${period}&parameterCd=${parameterCode}`);
      
      // Log the URL we're fetching
      console.log(`Fetching URL: /api/creeks/${usgsId}/historical?period=${period}&parameterCd=${parameterCode}`);
      
      if (!response.ok) {
        throw new Error(`Error fetching historical data: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (!data.value?.timeSeries || data.value.timeSeries.length === 0) {
        setError('No time series data available for the selected time range');
        setLoading(false);
        return;
      }
      
      // Process the time series data from the response
      processTimeSeriesData(data.value.timeSeries);
    } catch (error) {
      console.error('Error fetching historical data:', error);
      setError('Failed to load historical data');
      setLoading(false);
    }
  };
  
  // Process data from timeSeries from either the props or from the API
  const processTimeSeriesData = (data: any[]) => {
    try {
      // Find the correct time series for the requested parameter
      const targetSeries = data.find((series: any) => {
        // For discharge (flow)
        if (parameterCode === '00060' && 
            (series.variable?.variableName?.toLowerCase().includes('discharge') || 
             series.variable?.variableName?.toLowerCase().includes('flow'))) {
          return true;
        }
        // For gage height (depth)
        if (parameterCode === '00065' && 
            (series.variable?.variableName?.toLowerCase().includes('gage height') || 
             series.variable?.variableName?.toLowerCase().includes('depth'))) {
          return true;
        }
        // Fallback to parameter code match
        return series.variable?.variableCode?.[0]?.value === parameterCode;
      });
      
      if (!targetSeries) {
        setError('No matching data found for the selected parameter');
        setLoading(false);
        return;
      }
      
      // Extract values
      const values = targetSeries.values?.[0]?.value || [];
      
      if (!values.length) {
        setError('No values available in the selected time series');
        setLoading(false);
        return;
      }
      
      // Convert to chart data format
      const formattedData = values.map((item: TimeSeriesData) => {
        // Parse the value and format to one decimal place for consistency
        const numValue = parseFloat(item.value as string);
        
        // Store the original DateTime for proper date filtering
        const dateObj = new Date(item.dateTime);
        
        return {
          // Store the date object directly for proper filtering
          rawDate: dateObj,
          // Format for display
          time: dateObj.toLocaleString(),
          value: isNaN(numValue) ? 0 : numValue // Keep as number for chart display
        };
      }).filter((item: ChartData) => !isNaN(item.value));
      
      // Sort by date (oldest first)
      formattedData.sort((a: ChartData, b: ChartData) => a.rawDate.getTime() - b.rawDate.getTime());
      
      // Log the date range in the data for debugging
      if (formattedData.length > 0) {
        const oldestDate = formattedData[0].rawDate;
        const newestDate = formattedData[formattedData.length - 1].rawDate;
        console.log(`Data range: ${oldestDate.toISOString()} to ${newestDate.toISOString()}`);
      }
      
      setChartData(formattedData);
      setLoading(false);
    } catch (error) {
      console.error('Error processing USGS data:', error);
      setError('Error processing USGS data');
      setLoading(false);
    }
  };
  
  // Initial data loading
  useEffect(() => {
    // If time series is provided directly, use it first
    if (timeSeries && Array.isArray(timeSeries) && timeSeries.length > 0) {
      processTimeSeriesData(timeSeries);
    } else {
      // Otherwise fetch from API
      fetchHistoricalData(timeRange);
    }
  }, [usgsId, parameterCode]);
  
  // Filter data based on the selected time range
  const filterDataByTimeRange = (data: ChartData[], range: ChartDisplayOptions): ChartData[] => {
    if (range === 'all') return data;
    
    const now = new Date();
    let cutoffDate: Date;
    
    switch(range) {
      case '1d':
        cutoffDate = new Date(now.getTime() - (1 * 24 * 60 * 60 * 1000));
        break;
      case '7d':
        cutoffDate = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
        break;
      case '14d':
        cutoffDate = new Date(now.getTime() - (14 * 24 * 60 * 60 * 1000));
        break;
      case '30d':
        cutoffDate = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
        break;
      case '1y':
        cutoffDate = new Date(now.getTime() - (365 * 24 * 60 * 60 * 1000));
        break;
      default:
        cutoffDate = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
        break;
    }
    
    console.log(`Filtering data: cutoff date is ${cutoffDate.toISOString()}`);
    
    // Use the rawDate property for filtering
    const filtered = data.filter(item => item.rawDate >= cutoffDate);
    
    console.log(`Filtered from ${data.length} to ${filtered.length} items`);
    
    if (filtered.length > 0) {
      console.log(`First filtered date: ${filtered[0].rawDate.toISOString()}`);
      console.log(`Last filtered date: ${filtered[filtered.length-1].rawDate.toISOString()}`);
    }
    
    return filtered;
  };
  
  if (loading) {
    return (
      <Card className="p-4">
        <h3 className="text-lg font-medium mb-4">{title}</h3>
        <Skeleton className="h-[300px] w-full" />
      </Card>
    );
  }
  
  if (error) {
    return (
      <Card className="p-4">
        <h3 className="text-lg font-medium mb-4">{title}</h3>
        <div className="flex flex-col items-center justify-center h-[300px] bg-muted/30 rounded-md">
          <p className="text-muted-foreground">{error}</p>
          <a 
            href={`https://waterdata.usgs.gov/nwis/uv?site_no=${usgsId}`} 
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline mt-2"
          >
            View on USGS Website
          </a>
        </div>
      </Card>
    );
  }
  
  return (
    <Card className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">{title}</h3>
        <div className="flex items-center space-x-1 flex-wrap justify-end">
          <Button 
            variant={timeRange === '1d' ? 'default' : 'outline'} 
            onClick={() => setTimeRange('1d')}
            size="sm"
            className="mb-1"
          >
            1d
          </Button>
          <Button 
            variant={timeRange === '7d' ? 'default' : 'outline'} 
            onClick={() => setTimeRange('7d')}
            size="sm"
            className="mb-1"
          >
            7d
          </Button>
          <Button 
            variant={timeRange === '14d' ? 'default' : 'outline'} 
            onClick={() => setTimeRange('14d')}
            size="sm"
            className="mb-1"
          >
            14d
          </Button>
          <Button 
            variant={timeRange === '30d' ? 'default' : 'outline'} 
            onClick={() => setTimeRange('30d')}
            size="sm"
            className="mb-1"
          >
            30d
          </Button>
          <Button 
            variant={timeRange === '1y' ? 'default' : 'outline'} 
            onClick={() => setTimeRange('1y')}
            size="sm"
            className="mb-1"
          >
            1y
          </Button>
          <Button 
            variant={timeRange === 'all' ? 'default' : 'outline'} 
            onClick={() => setTimeRange('all')}
            size="sm"
            className="mb-1"
          >
            All
          </Button>
        </div>
      </div>
      
      {chartData.length > 0 ? (
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="time"
                tickFormatter={(time) => {
                  const date = new Date(time);
                  return date.toLocaleDateString();
                }}
                angle={-45}
                textAnchor="end"
                height={70}
              />
              <YAxis label={{ value: yAxisLabel, angle: -90, position: 'insideLeft' }} />
              <Tooltip 
                labelFormatter={(label) => new Date(label).toLocaleString()}
                formatter={(value) => [parseFloat(value.toString()).toFixed(1), yAxisLabel]}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke={color} 
                activeDot={{ r: 8 }} 
                animationDuration={500}
                name={yAxisLabel}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-[300px] bg-muted/30 rounded-md">
          <p className="text-muted-foreground">No data available for the selected time range</p>
          <a 
            href={`https://waterdata.usgs.gov/nwis/uv?site_no=${usgsId}`} 
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline mt-2"
          >
            View on USGS Website
          </a>
        </div>
      )}
    </Card>
  );
}