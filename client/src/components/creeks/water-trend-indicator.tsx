import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface WaterTrendIndicatorProps {
  creekData: any;
  className?: string;
}

interface TrendData {
  direction: 'rising' | 'falling' | 'stable' | 'flooding' | 'drought';
  intensity: 'low' | 'medium' | 'high' | 'extreme';
  symbol: string;
  color: string;
  description: string;
}

export default function WaterTrendIndicator({ creekData, className = '' }: WaterTrendIndicatorProps) {
  console.log('💧 WaterTrendIndicator analyzing creek data:', {
    hasCreekData: !!creekData,
    hasMetadata: !!creekData?.metadata,
    hasTimeSeries: !!creekData?.metadata?.value?.timeSeries,
    componentLoaded: 'WaterTrendIndicator'
  });

  const getTrendData = (): TrendData => {
    if (!creekData?.metadata?.value?.timeSeries) {
      return {
        direction: 'stable',
        intensity: 'low',
        symbol: '→',
        color: 'text-gray-500',
        description: 'No trend data available'
      };
    }

    const timeSeries = creekData.metadata.value.timeSeries;
    
    // Find flow (discharge) data - parameter code 00060
    const flowSeries = timeSeries.find((ts: any) =>
      ts.variable?.variableCode?.[0]?.value === '00060'
    );
    
    // Find height (gage height) data - parameter code 00065  
    const heightSeries = timeSeries.find((ts: any) =>
      ts.variable?.variableCode?.[0]?.value === '00065'
    );

    console.log('💧 Found series:', {
      hasFlowData: !!flowSeries,
      hasHeightData: !!heightSeries,
      flowValues: flowSeries?.values?.[0]?.value?.length || 0,
      heightValues: heightSeries?.values?.[0]?.value?.length || 0,
      flowSample: flowSeries?.values?.[0]?.value?.slice(0, 2),
      heightSample: heightSeries?.values?.[0]?.value?.slice(0, 2)
    });

    if (!flowSeries?.values?.[0]?.value && !heightSeries?.values?.[0]?.value) {
      return {
        direction: 'stable',
        intensity: 'low', 
        symbol: '→',
        color: 'text-gray-500',
        description: 'No water level data'
      };
    }

    // Use whichever data series is available, prioritizing flow over height
    let primarySeries = null;
    let isFlow = false;
    
    if (flowSeries?.values?.[0]?.value && Array.isArray(flowSeries.values[0].value)) {
      primarySeries = flowSeries.values[0].value;
      isFlow = true;
    } else if (heightSeries?.values?.[0]?.value && Array.isArray(heightSeries.values[0].value)) {
      primarySeries = heightSeries.values[0].value;
      isFlow = false;
    }
    
    if (!primarySeries || primarySeries.length < 2) {
      return {
        direction: 'stable',
        intensity: 'low',
        symbol: '→', 
        color: 'text-gray-500',
        description: `Insufficient data points (${primarySeries?.length || 0})`
      };
    }

    // Get recent readings (last 6 data points for trend analysis)
    const recentData = primarySeries.slice(-Math.min(6, primarySeries.length));
    const values = recentData.map((d: any) => parseFloat(d.value)).filter((v: number) => !isNaN(v));
    
    if (values.length < 2) {
      return {
        direction: 'stable',
        intensity: 'low',
        symbol: '→',
        color: 'text-gray-500', 
        description: `Invalid data values (${values.length} valid)`
      };
    }

    // Calculate trend
    const first = values[0];
    const last = values[values.length - 1];
    const percentChange = ((last - first) / first) * 100;
    
    // Calculate rate of change (per hour approximation)
    const timeSpanHours = recentData.length * 0.25; // Assuming 15-minute intervals
    const ratePerHour = (last - first) / timeSpanHours;

    // Determine trend based on percentage change and absolute values
    const currentLevel = last;
    const isExtremeLevel = isFlow ? currentLevel > 2000 : currentLevel > 15; // High flow/height thresholds
    const isDroughtLevel = isFlow ? currentLevel < 50 : currentLevel < 2;   // Low flow/height thresholds

    console.log('💧 Trend analysis:', {
      isFlow,
      dataPoints: values.length,
      timeSpanHours: timeSpanHours.toFixed(2),
      first: first.toFixed(3),
      last: last.toFixed(3),
      percentChange: percentChange.toFixed(2) + '%',
      ratePerHour: ratePerHour.toFixed(4),
      currentLevel: last.toFixed(3),
      isExtremeLevel,
      isDroughtLevel,
      rawDataLength: primarySeries.length
    });

    // Classify the trend
    if (percentChange > 50 || (percentChange > 20 && isExtremeLevel)) {
      return {
        direction: 'flooding',
        intensity: 'extreme',
        symbol: '↑+++',
        color: 'text-red-600',
        description: 'Creek is flooding - extreme rise!'
      };
    } else if (percentChange > 20 || ratePerHour > 2) {
      return {
        direction: 'rising',
        intensity: 'high',
        symbol: '↑++',
        color: 'text-orange-600',
        description: 'Creek is actively rising'
      };
    } else if (percentChange > 5) {
      return {
        direction: 'rising',
        intensity: 'medium',
        symbol: '↑+',
        color: 'text-blue-600',
        description: 'Creek levels increasing'
      };
    } else if (percentChange < -50 || isDroughtLevel) {
      return {
        direction: 'drought',
        intensity: 'high',
        symbol: '↓--',
        color: 'text-amber-600',
        description: 'Drought conditions - very low water'
      };
    } else if (percentChange < -10) {
      return {
        direction: 'falling',
        intensity: 'medium',
        symbol: '↓-',
        color: 'text-yellow-600',
        description: 'Creek levels dropping'
      };
    } else {
      return {
        direction: 'stable',
        intensity: 'low',
        symbol: '→',
        color: 'text-green-600',
        description: 'Creek levels stable'
      };
    }
  };

  const trendData = getTrendData();

  const getIcon = () => {
    switch (trendData.direction) {
      case 'flooding':
        return <AlertTriangle className="h-5 w-5" />;
      case 'rising':
        return <TrendingUp className="h-5 w-5" />;
      case 'falling':
      case 'drought':
        return <TrendingDown className="h-5 w-5" />;
      default:
        return <Minus className="h-5 w-5" />;
    }
  };

  const getBadgeVariant = () => {
    switch (trendData.direction) {
      case 'flooding':
        return 'destructive';
      case 'rising':
        return 'default';
      case 'drought':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  return (
    <div className={`flex items-center gap-3 p-4 rounded-lg border bg-card ${className}`}>
      <div className={`flex items-center gap-2 ${trendData.color}`}>
        {getIcon()}
        <span className="text-2xl font-mono font-bold">
          {trendData.symbol}
        </span>
      </div>
      
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium">Water Trend</span>
          <Badge variant={getBadgeVariant()} className="text-xs">
            {trendData.direction.toUpperCase()}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {trendData.description}
        </p>
      </div>
    </div>
  );
}