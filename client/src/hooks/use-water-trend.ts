import { useQuery } from '@tanstack/react-query';

interface TrendData {
  direction: 'rising' | 'falling' | 'stable' | 'flooding' | 'drought';
  intensity: 'low' | 'medium' | 'high' | 'extreme';
  symbol: string;
  color: string;
  description: string;
}

export function useWaterTrend(usgsId: string) {
  // Fetch 7-day historical data for both flow and height
  const { data: flowData } = useQuery({
    queryKey: ['/api/creeks', usgsId, 'historical', 'flow'],
    queryFn: () => fetch(`/api/creeks/${usgsId}/historical?period=P7D&parameterCd=00060`).then(res => res.json())
  });

  const { data: heightData } = useQuery({
    queryKey: ['/api/creeks', usgsId, 'historical', 'height'],
    queryFn: () => fetch(`/api/creeks/${usgsId}/historical?period=P7D&parameterCd=00065`).then(res => res.json())
  });

  const analyzeTrend = (): TrendData => {
    console.log('💧 Historical data analysis:', {
      hasFlowData: !!flowData?.timeSeries?.[0]?.values?.[0]?.value,
      hasHeightData: !!heightData?.timeSeries?.[0]?.values?.[0]?.value,
      flowDataPoints: flowData?.timeSeries?.[0]?.values?.[0]?.value?.length || 0,
      heightDataPoints: heightData?.timeSeries?.[0]?.values?.[0]?.value?.length || 0
    });

    // Use flow data if available, otherwise height data
    let primaryData = null;
    let isFlow = false;

    if (flowData?.timeSeries?.[0]?.values?.[0]?.value?.length > 0) {
      primaryData = flowData.timeSeries[0].values[0].value;
      isFlow = true;
    } else if (heightData?.timeSeries?.[0]?.values?.[0]?.value?.length > 0) {
      primaryData = heightData.timeSeries[0].values[0].value;
      isFlow = false;
    }

    if (!primaryData || primaryData.length < 2) {
      return {
        direction: 'stable',
        intensity: 'low',
        symbol: '→',
        color: 'text-gray-500',
        description: `Need more data (${primaryData?.length || 0} points)`
      };
    }

    // Get recent readings for trend analysis (last 12 points = ~3 hours)
    const recentData = primaryData.slice(-Math.min(12, primaryData.length));
    const values = recentData.map((d: any) => parseFloat(d.value)).filter((v: number) => !isNaN(v));

    if (values.length < 2) {
      return {
        direction: 'stable',
        intensity: 'low',
        symbol: '→',
        color: 'text-gray-500',
        description: 'Invalid readings'
      };
    }

    // Calculate trend over recent period
    const first = values[0];
    const last = values[values.length - 1];
    const percentChange = ((last - first) / first) * 100;

    // Calculate hourly rate of change
    const timeSpanHours = (recentData.length * 15) / 60; // 15-minute intervals
    const ratePerHour = (last - first) / timeSpanHours;

    // Determine extreme thresholds based on data type
    const currentLevel = last;
    const isExtremeLevel = isFlow ? currentLevel > 2000 : currentLevel > 15;
    const isDroughtLevel = isFlow ? currentLevel < 50 : currentLevel < 2;

    console.log('💧 Trend calculation:', {
      isFlow,
      dataPoints: values.length,
      timeSpanHours: timeSpanHours.toFixed(2),
      first: first.toFixed(3),
      last: last.toFixed(3),
      percentChange: percentChange.toFixed(2) + '%',
      ratePerHour: ratePerHour.toFixed(4),
      currentLevel: last.toFixed(3),
      isExtremeLevel,
      isDroughtLevel
    });

    // Classify the trend
    if (percentChange > 50 || (percentChange > 20 && isExtremeLevel)) {
      return {
        direction: 'flooding',
        intensity: 'extreme',
        symbol: '↑+++',
        color: 'text-red-600',
        description: 'Flooding conditions - extreme rise!'
      };
    } else if (percentChange > 20 || ratePerHour > 2) {
      return {
        direction: 'rising',
        intensity: 'high',
        symbol: '↑++',
        color: 'text-orange-600',
        description: 'Creek actively rising'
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

  return {
    trendData: analyzeTrend(),
    isLoading: !flowData && !heightData
  };
}