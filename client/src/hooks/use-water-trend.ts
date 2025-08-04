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

    // Calculate baseline from historical data (median of all values)
    const allValues = primaryData.map((d: any) => parseFloat(d.value)).filter((v: number) => !isNaN(v));
    const sortedValues = [...allValues].sort((a, b) => a - b);
    const baseline = sortedValues[Math.floor(sortedValues.length / 2)]; // median value
    
    // Determine water body classification 
    // For height (depth) data, we need to use flow data for classification when available
    // because depth doesn't scale linearly with river size like flow does
    let waterBodyType: 'small_creek' | 'medium_creek' | 'large_creek' | 'river' | 'major_river';
    
    if (isFlow) {
      // Use flow-based classification (this works well)
      if (baseline < 100) waterBodyType = 'small_creek';
      else if (baseline < 500) waterBodyType = 'medium_creek'; 
      else if (baseline < 1000) waterBodyType = 'large_creek';
      else if (baseline < 2000) waterBodyType = 'river';
      else waterBodyType = 'major_river';
    } else {
      // For height-only data, check if we have historical flow data to classify properly
      const flowTimeSeries = flowData?.value?.timeSeries?.[0];
      if (flowTimeSeries?.values?.[0]?.value?.length > 0) {
        // Use flow data for classification even when analyzing height trends
        const flowValues = flowTimeSeries.values[0].value.map((d: any) => parseFloat(d.value)).filter((v: number) => !isNaN(v));
        const sortedFlowValues = [...flowValues].sort((a, b) => a - b);
        const flowBaseline = sortedFlowValues[Math.floor(sortedFlowValues.length / 2)];
        
        if (flowBaseline < 100) waterBodyType = 'small_creek';
        else if (flowBaseline < 500) waterBodyType = 'medium_creek'; 
        else if (flowBaseline < 1000) waterBodyType = 'large_creek';
        else if (flowBaseline < 2000) waterBodyType = 'river';
        else waterBodyType = 'major_river';
      } else {
        // Fallback to height-based classification with more realistic thresholds
        if (baseline < 1) waterBodyType = 'small_creek';
        else if (baseline < 2) waterBodyType = 'medium_creek';
        else if (baseline < 4) waterBodyType = 'large_creek';
        else if (baseline < 8) waterBodyType = 'river';
        else waterBodyType = 'major_river';
      }
    }

    // Set thresholds based on water body type and baseline
    let significantRateThreshold: number;
    let moderateRateThreshold: number;
    
    switch (waterBodyType) {
      case 'small_creek':
        significantRateThreshold = isFlow ? Math.max(baseline * 0.05, 2) : Math.max(baseline * 0.1, 0.1);
        moderateRateThreshold = isFlow ? Math.max(baseline * 0.02, 1) : Math.max(baseline * 0.05, 0.05);
        break;
      case 'medium_creek':
        significantRateThreshold = isFlow ? Math.max(baseline * 0.04, 10) : Math.max(baseline * 0.08, 0.2);
        moderateRateThreshold = isFlow ? Math.max(baseline * 0.015, 5) : Math.max(baseline * 0.04, 0.1);
        break;
      case 'large_creek':
        significantRateThreshold = isFlow ? Math.max(baseline * 0.03, 20) : Math.max(baseline * 0.06, 0.3);
        moderateRateThreshold = isFlow ? Math.max(baseline * 0.01, 10) : Math.max(baseline * 0.03, 0.15);
        break;
      case 'river':
        significantRateThreshold = isFlow ? Math.max(baseline * 0.025, 30) : Math.max(baseline * 0.05, 0.4);
        moderateRateThreshold = isFlow ? Math.max(baseline * 0.008, 15) : Math.max(baseline * 0.025, 0.2);
        break;
      case 'major_river':
        significantRateThreshold = isFlow ? Math.max(baseline * 0.02, 50) : Math.max(baseline * 0.04, 0.5);
        moderateRateThreshold = isFlow ? Math.max(baseline * 0.005, 25) : Math.max(baseline * 0.02, 0.25);
        break;
    }

    console.log('💧 Baseline analysis:', {
      dataType: isFlow ? 'flow' : 'height',
      waterBodyType,
      baseline: baseline.toFixed(3),
      currentLevel: currentLevel.toFixed(3),
      percentChange: percentChange.toFixed(2) + '%',
      ratePerHour: ratePerHour.toFixed(4),
      significantThreshold: significantRateThreshold.toFixed(3),
      moderateThreshold: moderateRateThreshold.toFixed(3),
      willShowSignificant: Math.abs(ratePerHour) > significantRateThreshold,
      willShowModerate: Math.abs(ratePerHour) > moderateRateThreshold,
      hasFlowDataForClassification: !isFlow && flowData?.value?.timeSeries?.[0]?.values?.[0]?.value?.length > 0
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
    } else if (percentChange > 20 || Math.abs(ratePerHour) > significantRateThreshold) {
      return {
        direction: 'rising',
        intensity: 'high',
        symbol: '↑++',
        color: 'text-orange-600',
        description: 'Creek actively rising'
      };
    } else if (percentChange > 5 || Math.abs(ratePerHour) > moderateRateThreshold) {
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
    } else if (percentChange < -10 || Math.abs(ratePerHour) > moderateRateThreshold) {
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