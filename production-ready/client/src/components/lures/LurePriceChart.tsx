import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Label
} from "recharts";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export interface PriceHistoryPoint {
  date: string;
  price: number;
  source?: string;
}

export interface ChartProps {
  historyData: Record<string, PriceHistoryPoint[]>;
  title?: string;
  isLoading?: boolean;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(value);
};

const formatDate = (dateStr: string) => {
  try {
    const date = parseISO(dateStr);
    return format(date, 'MMM d, yyyy');
  } catch (error) {
    return dateStr;
  }
};

const COLORS = [
  "#2563eb", // Blue
  "#16a34a", // Green
  "#dc2626", // Red
  "#9333ea", // Purple
  "#ea580c", // Orange
  "#0891b2", // Cyan
  "#4f46e5", // Indigo
  "#65a30d", // Lime
  "#be123c", // Rose
  "#0284c7", // Light Blue
];

export default function LurePriceChart({ historyData, title = "Price History", isLoading = false }: ChartProps) {
  const [timeRange, setTimeRange] = useState<string>("all");
  
  const sources = useMemo(() => {
    return Object.keys(historyData || {});
  }, [historyData]);

  const chartData = useMemo(() => {
    if (!historyData || Object.keys(historyData).length === 0) {
      return [];
    }

    // Create a mapping of dates to prices from different sources
    const dateMap: Record<string, Record<string, number>> = {};
    
    Object.entries(historyData).forEach(([source, points]) => {
      points.forEach((point) => {
        if (!dateMap[point.date]) {
          dateMap[point.date] = {};
        }
        dateMap[point.date][source] = point.price;
      });
    });

    // Convert to array for chart
    let data = Object.entries(dateMap).map(([date, prices]) => {
      return {
        date,
        formattedDate: formatDate(date),
        ...prices
      };
    });

    // Sort by date
    data = data.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Apply time range filter
    const now = new Date();
    if (timeRange === "1m") {
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      data = data.filter(item => new Date(item.date) >= oneMonthAgo);
    } else if (timeRange === "3m") {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      data = data.filter(item => new Date(item.date) >= threeMonthsAgo);
    } else if (timeRange === "6m") {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      data = data.filter(item => new Date(item.date) >= sixMonthsAgo);
    } else if (timeRange === "1y") {
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      data = data.filter(item => new Date(item.date) >= oneYearAgo);
    }

    return data;
  }, [historyData, timeRange]);

  // Find min and max prices across all sources
  const { minPrice, maxPrice } = useMemo(() => {
    if (!chartData.length) return { minPrice: 0, maxPrice: 0 };
    
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    
    chartData.forEach(dataPoint => {
      Object.entries(dataPoint).forEach(([key, value]) => {
        if (key !== 'date' && key !== 'formattedDate' && typeof value === 'number') {
          min = Math.min(min, value);
          max = Math.max(max, value);
        }
      });
    });
    
    // Add 10% padding to min/max for better visualization
    const padding = (max - min) * 0.1;
    return { 
      minPrice: Math.max(0, min - padding), 
      maxPrice: max + padding 
    };
  }, [chartData]);

  if (isLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">Price History</CardTitle>
          <CardDescription>Loading price data...</CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!historyData || Object.keys(historyData).length === 0 || !chartData.length) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>No price history available</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px] text-muted-foreground">
          Price tracking data will appear here once available
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>Prices from multiple sources</CardDescription>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-[120px]">
            <SelectValue placeholder="Time Range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="1m">1 Month</SelectItem>
            <SelectItem value="3m">3 Months</SelectItem>
            <SelectItem value="6m">6 Months</SelectItem>
            <SelectItem value="1y">1 Year</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis 
                dataKey="formattedDate" 
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={70}
              />
              <YAxis 
                domain={[minPrice, maxPrice]}
                tickFormatter={formatCurrency}
                tick={{ fontSize: 12 }}
                width={80}
              >
                <Label
                  value="Price (USD)"
                  angle={-90}
                  position="insideLeft"
                  style={{ textAnchor: 'middle', fontSize: 12 }}
                />
              </YAxis>
              <Tooltip 
                formatter={(value) => [formatCurrency(value as number), "Price"]}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Legend />
              {sources.map((source, index) => (
                <Line
                  key={source}
                  type="monotone"
                  dataKey={source}
                  stroke={COLORS[index % COLORS.length]}
                  activeDot={{ r: 6 }}
                  strokeWidth={2}
                  name={source}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}