import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp, TrendingDown, DollarSign, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface PriceHistoryProps {
  lureId: number;
  lureName: string;
}

interface PriceDataPoint {
  date: string;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  sources: string[];
  inStock: boolean;
}

export function LurePriceHistory({ lureId, lureName }: PriceHistoryProps) {
  const [timeframe, setTimeframe] = useState('30');
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['lure-price-history', lureId, timeframe],
    queryFn: async () => {
      const response = await fetch(`/api/lures/${lureId}/price-history?days=${timeframe}`);
      if (!response.ok) throw new Error('Failed to fetch price history');
      return response.json();
    },
    enabled: !!lureId
  });

  const priceHistory: PriceDataPoint[] = data?.priceHistory || [];

  // Calculate price statistics
  const stats = priceHistory.length > 0 ? {
    currentPrice: priceHistory[priceHistory.length - 1]?.avgPrice || 0,
    lowestPrice: Math.min(...priceHistory.map(p => p.minPrice)),
    highestPrice: Math.max(...priceHistory.map(p => p.maxPrice)),
    averagePrice: priceHistory.reduce((sum, p) => sum + p.avgPrice, 0) / priceHistory.length,
    priceChange: priceHistory.length > 1 
      ? priceHistory[priceHistory.length - 1].avgPrice - priceHistory[0].avgPrice 
      : 0
  } : null;

  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Price History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !priceHistory.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Price History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            {error ? 'Failed to load price history' : 'No price history available for this lure'}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Current</p>
                  <p className="font-semibold">{formatCurrency(stats.currentPrice)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-blue-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Lowest</p>
                  <p className="font-semibold text-green-600">{formatCurrency(stats.lowestPrice)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-red-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Highest</p>
                  <p className="font-semibold text-red-600">{formatCurrency(stats.highestPrice)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className={`h-4 w-4 rounded-full ${stats.priceChange >= 0 ? 'bg-green-600' : 'bg-red-600'}`} />
                <div>
                  <p className="text-sm text-muted-foreground">Change</p>
                  <p className={`font-semibold ${stats.priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stats.priceChange >= 0 ? '+' : ''}{formatCurrency(stats.priceChange)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Price Chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Price History - {lureName}
            </CardTitle>
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 Days</SelectItem>
                <SelectItem value="30">30 Days</SelectItem>
                <SelectItem value="90">90 Days</SelectItem>
                <SelectItem value="180">6 Months</SelectItem>
                <SelectItem value="365">1 Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={priceHistory}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={formatDate}
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  tickFormatter={formatCurrency}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  formatter={(value: number, name: string) => [formatCurrency(value), name]}
                  labelFormatter={(date: string) => new Date(date).toLocaleDateString()}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as PriceDataPoint;
                      return (
                        <div className="bg-white border rounded-lg shadow-lg p-3">
                          <p className="font-medium">{new Date(label).toLocaleDateString()}</p>
                          <div className="space-y-1 mt-2">
                            <p className="text-sm">
                              <span className="text-muted-foreground">Average:</span> {formatCurrency(data.avgPrice)}
                            </p>
                            <p className="text-sm">
                              <span className="text-muted-foreground">Range:</span> {formatCurrency(data.minPrice)} - {formatCurrency(data.maxPrice)}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {data.sources.map(source => (
                                <Badge key={source} variant="secondary" className="text-xs">
                                  {source}
                                </Badge>
                              ))}
                            </div>
                            <Badge variant={data.inStock ? "default" : "destructive"} className="text-xs">
                              {data.inStock ? "In Stock" : "Out of Stock"}
                            </Badge>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avgPrice"
                  stroke="#2563eb"
                  fill="#3b82f6"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="minPrice"
                  stroke="#10b981"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="maxPrice"
                  stroke="#ef4444"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          
          <div className="flex items-center justify-center gap-6 mt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-blue-600"></div>
              <span>Average Price</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-green-600" style={{ borderTop: '1px dashed' }}></div>
              <span>Lowest Price</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-red-600" style={{ borderTop: '1px dashed' }}></div>
              <span>Highest Price</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}