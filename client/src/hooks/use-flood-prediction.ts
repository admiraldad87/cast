import { useMemo } from 'react';

interface WaterDataPoint {
  value: string;
  dateTime: string;
}

interface FloodPredictionData {
  isRising: boolean;
  riseRate: number; // feet per hour or cfs per hour
  confidence: 'high' | 'medium' | 'low';
  timeframe: string;
  severity: 'minor' | 'moderate' | 'major' | 'none';
  prediction: string;
  weatherFactors: string[];
}

interface FloodAlert {
  type: 'rising' | 'prediction' | 'weather_risk';
  severity: 'warning' | 'watch' | 'advisory';
  message: string;
  timeframe?: string;
}

/**
 * Analyzes creek water level trends and predicts potential flooding
 */
export function useFloodPrediction(
  creekData: any,
  weatherAlerts: any[],
  weatherForecast: any
): { prediction: FloodPredictionData | null; alerts: FloodAlert[] } {

  const prediction = useMemo(() => {
    console.log('🌊 Flood prediction analyzing creek data:', {
      hasCreekData: !!creekData,
      hasMetadata: !!creekData?.metadata,
      hasTimeSeries: !!creekData?.metadata?.value?.timeSeries,
      timeSeriesLength: creekData?.metadata?.value?.timeSeries?.length
    });

    if (!creekData?.metadata?.value?.timeSeries) {
      console.log('🌊 No time series data available for flood prediction');
      return null;
    }

    const timeSeries = creekData.metadata.value.timeSeries;
    
    // Find discharge (flow) and stage (height) data
    const dischargeSeries = timeSeries.find((ts: any) =>
      ts.variable?.variableDescription?.toLowerCase().includes('discharge') ||
      ts.variable?.variableDescription?.toLowerCase().includes('flow')
    );
    
    const stageSeries = timeSeries.find((ts: any) =>
      ts.variable?.variableDescription?.toLowerCase().includes('gage height') ||
      ts.variable?.variableDescription?.toLowerCase().includes('stage')
    );

    console.log('🌊 Found time series:', {
      dischargeSeries: !!dischargeSeries,
      stageSeries: !!stageSeries,
      dischargeValues: dischargeSeries?.values?.[0]?.value?.length || 0,
      stageValues: stageSeries?.values?.[0]?.value?.length || 0
    });

    if (!dischargeSeries?.values?.[0]?.value || !stageSeries?.values?.[0]?.value) {
      console.log('🌊 Missing required data series for flood prediction');
      return null;
    }

    const flowData: WaterDataPoint[] = dischargeSeries.values[0].value.slice(-6); // Last 6 hours
    const heightData: WaterDataPoint[] = stageSeries.values[0].value.slice(-6); // Last 6 hours

    if (flowData.length < 3 && heightData.length < 3) {
      return null;
    }

    // Analyze rising trend in flow
    const flowTrend = analyzeWaterTrend(flowData);
    const heightTrend = analyzeWaterTrend(heightData);

    // Determine if creek is actively rising
    const isRising = flowTrend.isRising || heightTrend.isRising;
    const riseRate = Math.max(flowTrend.rate, heightTrend.rate);

    // Calculate confidence based on data consistency
    let confidence: 'high' | 'medium' | 'low' = 'low';
    if (flowTrend.isRising && heightTrend.isRising && flowData.length >= 5) {
      confidence = 'high';
    } else if ((flowTrend.isRising || heightTrend.isRising) && (flowData.length >= 3 || heightData.length >= 3)) {
      confidence = 'medium';
    }

    // Determine severity based on rise rate and current levels
    let severity: 'minor' | 'moderate' | 'major' | 'none' = 'none';
    if (isRising) {
      const currentFlow = parseFloat(flowData[flowData.length - 1]?.value || '0');
      const currentHeight = parseFloat(heightData[heightData.length - 1]?.value || '0');
      
      if (riseRate > 2.0 || currentFlow > 1000 || currentHeight > 8) {
        severity = 'major';
      } else if (riseRate > 1.0 || currentFlow > 500 || currentHeight > 5) {
        severity = 'moderate';
      } else if (riseRate > 0.3 || currentFlow > 200 || currentHeight > 3) {
        severity = 'minor';
      }
    }

    // Generate prediction text
    let prediction = '';
    let timeframe = '';
    
    if (isRising) {
      timeframe = riseRate > 1.5 ? 'next 2-4 hours' : 'next 4-8 hours';
      prediction = `Water levels are actively rising at ${riseRate.toFixed(2)} units/hour. `;
      
      if (severity === 'major') {
        prediction += 'Significant flooding possible.';
      } else if (severity === 'moderate') {
        prediction += 'Minor to moderate flooding possible.';
      } else {
        prediction += 'Monitor conditions closely.';
      }
    }

    // Analyze weather factors
    const weatherFactors: string[] = [];
    if (weatherAlerts?.length > 0) {
      weatherAlerts.forEach(alert => {
        if (alert.event?.toLowerCase().includes('flood')) {
          weatherFactors.push('Active flood watch/warning');
        }
        if (alert.event?.toLowerCase().includes('rain') || alert.event?.toLowerCase().includes('storm')) {
          weatherFactors.push('Heavy rain forecast');
        }
      });
    }

    return {
      isRising,
      riseRate,
      confidence,
      timeframe,
      severity,
      prediction,
      weatherFactors
    };

  }, [creekData, weatherAlerts, weatherForecast]);

  const alerts = useMemo(() => {
    const alertList: FloodAlert[] = [];

    if (prediction?.isRising) {
      alertList.push({
        type: 'rising',
        severity: prediction.severity === 'major' ? 'warning' : 
                 prediction.severity === 'moderate' ? 'watch' : 'advisory',
        message: `This creek is actively rising`,
        timeframe: prediction.timeframe
      });
    }

    // Check for weather-based flood risk even if not currently rising
    if (weatherAlerts?.length > 0 && !prediction?.isRising) {
      const floodRelatedAlerts = weatherAlerts.filter(alert =>
        alert.event?.toLowerCase().includes('flood') ||
        alert.event?.toLowerCase().includes('flash flood') ||
        (alert.event?.toLowerCase().includes('rain') && alert.severity !== 'Minor')
      );

      if (floodRelatedAlerts.length > 0) {
        alertList.push({
          type: 'weather_risk',
          severity: 'watch',
          message: 'Flood risk due to weather conditions',
          timeframe: 'next 6-12 hours'
        });
      }
    }

    // Weather-enhanced prediction for non-rising creeks
    if (!prediction?.isRising && weatherForecast) {
      const hasHeavyRain = checkForHeavyRainInForecast(weatherForecast);
      if (hasHeavyRain) {
        alertList.push({
          type: 'prediction',
          severity: 'advisory',
          message: 'Potential water level rise expected due to heavy rain',
          timeframe: 'next 12-24 hours'
        });
      }
    }

    return alertList;
  }, [prediction, weatherAlerts, weatherForecast]);

  return { prediction, alerts };
}

/**
 * Analyzes water level trend from time series data
 */
function analyzeWaterTrend(data: WaterDataPoint[]): { isRising: boolean; rate: number } {
  if (data.length < 2) {
    return { isRising: false, rate: 0 };
  }

  const values = data.map(d => parseFloat(d.value)).filter(v => !isNaN(v));
  if (values.length < 2) {
    return { isRising: false, rate: 0 };
  }

  // Calculate trend over the available data points
  let risingCount = 0;
  let totalChange = 0;
  
  for (let i = 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    totalChange += change;
    if (change > 0) {
      risingCount++;
    }
  }

  const averageChange = totalChange / (values.length - 1);
  const isRising = risingCount >= Math.ceil(values.length / 2) && averageChange > 0.1;
  
  // Calculate rate per hour (approximate)
  const timeSpanHours = data.length; // Assuming hourly data
  const rate = Math.abs(averageChange || 0) * timeSpanHours;

  return { isRising, rate };
}

/**
 * Checks weather forecast for heavy rain indicators
 */
function checkForHeavyRainInForecast(forecast: any): boolean {
  if (!forecast?.data?.forecast) {
    return false;
  }

  // Look for precipitation in the next 24 hours
  const next24Hours = forecast.data.forecast.slice(0, 24);
  
  return next24Hours.some((hour: any) => {
    const precipChance = hour.probabilityOfPrecipitation?.value || 0;
    const precipAmount = hour.quantitativePrecipitation?.value || 0;
    
    // Consider it heavy rain if >60% chance and >0.25" per hour
    return precipChance > 60 && precipAmount > 0.25;
  });
}