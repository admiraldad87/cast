import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useWaterTrend } from '@/hooks/use-water-trend';

interface WaterTrendIndicatorProps {
  creekData: any;
  className?: string;
}

export default function WaterTrendIndicator({ creekData, className = '' }: WaterTrendIndicatorProps) {
  const { trendData, isLoading } = useWaterTrend(creekData?.usgsId);

  if (isLoading) {
    return (
      <div className={`flex items-center gap-3 p-4 rounded-lg border bg-card ${className}`}>
        <div className="animate-pulse">
          <div className="h-5 w-5 bg-gray-300 rounded"></div>
        </div>
        <div className="flex-1">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-300 rounded w-24 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-32"></div>
          </div>
        </div>
      </div>
    );
  }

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