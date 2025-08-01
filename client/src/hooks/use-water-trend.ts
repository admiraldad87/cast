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
    // The historical endpoint returns data wrapped in a value property
    const flowTimeSeries = flowData?.value?.timeSeries?.[0];
    const heightTimeSeries = heightData?.value?.timeSeries?.[0];
    
    console.log('💧 Historical data analysis:', {
      hasFlowData: !!flowTimeSeries?.values?.[0]?.value,
      hasHeightData: !!heightTimeSeries?.values?.[0]?.value,
      flowDataPoints: flowTimeSeries?.values?.[0]?.value?.length || 0,
      heightDataPoints: heightTimeSeries?.values?.[0]?.value?.length || 0,
      flowSample: flowTimeSeries?.values?.[0]?.value?.slice(0, 2),
      heightSample: heightTimeSeries?.values?.[0]?.value?.slice(0, 2)
    });

    // Use flow data if available, otherwise height data
    let primaryData = null;
    let isFlow = false;

    if (flowTimeSeries?.values?.[0]?.value?.length > 0) {
      primaryData = flowTimeSeries.values[0].value;
      isFlow = true;
    } else if (heightTimeSeries?.values?.[0]?.value?.length > 0) {
      primaryData = heightTimeSeries.values[0].value;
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

    // Calculate dynamic rate thresholds based on current flow level
    const significantRateThreshold = isFlow ? Math.max(currentLevel * 0.02, 10) : 0.5; // 2% of current flow or minimum 10 cfs for flow, 0.5 ft for height
    const moderateRateThreshold = isFlow ? Math.max(currentLevel * 0.01, 5) : 0.25; // 1% of current flow or minimum 5 cfs for flow, 0.25 ft for height

    console.log('📊 Rate thresholds:', {
      currentLevel: currentLevel.toFixed(3),
      ratePerHour: ratePerHour.toFixed(4),
      significantRateThreshold: significantRateThreshold.toFixed(3),
      moderateRateThreshold: moderateRateThreshold.toFixed(3)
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
    } else if (percentChange > 20 || ratePerHour > significantRateThreshold) {
      return {
        direction: 'rising',
        intensity: 'high',
        symbol: '↑++',
        color: 'text-orange-600',
        description: 'Creek actively rising'
      };
    } else if (percentChange > 5 || ratePerHour > moderateRateThreshold) {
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