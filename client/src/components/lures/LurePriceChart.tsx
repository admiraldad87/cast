import React, { useMemo } from 'react';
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
import { format, parseISO, subDays } from 'date-fns';

// Define the types for our chart data
interface PriceHistoryPoint {
  date: string;
  price: number;
}

interface ChartProps {
  historyData: Record<string, PriceHistoryPoint[]>;
}

// Define chart colors by source index
const CHART_COLORS = [
  '#2563eb', // blue-600
  '#16a34a', // green-600
  '#dc2626', // red-600
  '#9333ea', // purple-600
  '#ea580c', // orange-600
  '#0891b2', // cyan-600
  '#6366f1', // indigo-600
  '#ec4899', // pink-600
];

const LurePriceChart: React.FC<ChartProps> = ({ historyData }) => {
  // Process data for the chart
  const chartData = useMemo(() => {
    // Collect all unique dates from all sources
    const allDates = new Set<string>();
    
    // Collect source data
    const sourceDataMap: { [sourceId: string]: { [date: string]: number } } = {};
    
    // Get all sources and their data
    Object.entries(historyData).forEach(([sourceName, dataPoints]) => {
      sourceDataMap[sourceName] = {};
      
      dataPoints.forEach(point => {
        const date = point.date;
        allDates.add(date);
        sourceDataMap[sourceName][date] = point.price;
      });
    });
    
    // Sort dates
    const sortedDates = Array.from(allDates).sort((a, b) => {
      return new Date(a).getTime() - new Date(b).getTime();
    });
    
    // Generate chart data with all sources for each date
    return sortedDates.map(date => {
      const dataPoint: any = {
        date: format(parseISO(date), 'MMM dd'),
        fullDate: date, // Keep the full date for tooltip
      };
      
      // Add price data for each source
      Object.entries(sourceDataMap).forEach(([sourceName, dateMap]) => {
        dataPoint[sourceName] = dateMap[date] || null;
      });
      
      return dataPoint;
    });
  }, [historyData]);

  // Calculate domain for Y axis (min and max price)
  const { minPrice, maxPrice } = useMemo(() => {
    let min = Number.MAX_VALUE;
    let max = Number.MIN_VALUE;
    
    Object.values(historyData).forEach(dataPoints => {
      dataPoints.forEach(point => {
        min = Math.min(min, point.price);
        max = Math.max(max, point.price);
      });
    });
    
    // Add 10% padding to the range
    const padding = (max - min) * 0.1;
    return {
      minPrice: Math.max(0, min - padding),
      maxPrice: max + padding
    };
  }, [historyData]);

  // Sources for chart legend
  const sources = Object.keys(historyData);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const fullDate = payload[0]?.payload?.fullDate;
      return (
        <div className="bg-background border rounded-md shadow-sm p-2 text-sm">
          <p className="font-medium">{fullDate ? format(parseISO(fullDate), 'MMMM d, yyyy') : label}</p>
          {payload.map((entry: any, index: number) => (
            entry.value !== null && (
              <div key={index} className="flex items-center gap-2 mt-1">
                <span
                  className="inline-block w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}: ${entry.value.toFixed(2)}</span>
              </div>
            )
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={chartData}
        margin={{ top: 5, right: 5, left: 0, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
        <XAxis 
          dataKey="date" 
          tick={{ fontSize: 12 }}
          stroke="#6b7280"
        />
        <YAxis 
          domain={[minPrice, maxPrice]}
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => `$${value}`}
          stroke="#6b7280"
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend />
        {sources.map((source, index) => (
          <Line
            key={source}
            type="monotone"
            dataKey={source}
            stroke={CHART_COLORS[index % CHART_COLORS.length]}
            activeDot={{ r: 6 }}
            strokeWidth={2}
            dot={{ r: 3 }}
            name={source}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default LurePriceChart;