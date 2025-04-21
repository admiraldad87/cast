import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { 
  getCreekWaterCondition, 
  getWaterLevelTrend,
  getWaterConditionIcon, 
  getTrendDirectionIcon,
  getWaterConditionDescription, 
  WaterCondition, 
  TrendDirection 
} from '@/utils/creek-weather';
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";

interface CreekWeatherIconProps {
  metadata: any;
  baselineDepth?: number | null;
  baselineFlow?: number | null;
  className?: string;
  showTooltip?: boolean;
  showTrend?: boolean;
  showLabel?: boolean;
}

const CreekWeatherIcon: React.FC<CreekWeatherIconProps> = ({
  metadata,
  baselineDepth,
  baselineFlow,
  className = '',
  showTooltip = true,
  showTrend = true,
  showLabel = false
}) => {
  const isMobile = useMediaQuery("(max-width: 768px)");

  // Extract flow and depth values for detailed descriptions
  let flowValue: number | null = null;
  let depthValue: number | null = null;

  if (metadata?.value?.timeSeries) {
    for (const series of metadata.value.timeSeries) {
      if (series.name.includes(':00060:')) {
        const rawValue = series.values?.[0]?.value?.[0]?.value;
        if (rawValue && !isNaN(parseFloat(rawValue)) && rawValue !== '-999999') {
          flowValue = parseFloat(rawValue);
        }
      } 
      else if (series.name.includes(':00065:')) {
        const rawValue = series.values?.[0]?.value?.[0]?.value;
        if (rawValue && !isNaN(parseFloat(rawValue))) {
          depthValue = parseFloat(rawValue);
        }
      }
    }
  }

  // Get the water condition and trend based on creek data
  const condition = getCreekWaterCondition(metadata, { baselineDepth, baselineFlow });
  const trend = getWaterLevelTrend(metadata);

  // Get the appropriate icons
  const WaterIcon = getWaterConditionIcon(condition);
  const TrendIcon = showTrend ? getTrendDirectionIcon(trend) : null;

  // Get description for tooltip
  const description = getWaterConditionDescription(
    condition, 
    trend, 
    flowValue, 
    depthValue, 
    baselineFlow, 
    baselineDepth,
    metadata // Pass the full metadata to get unit information
  );

  // Color based on condition - using more appropriate water-related colors
  const getColor = (condition: WaterCondition) => {
    switch (condition) {
      case 'dry':
        return 'text-amber-500'; // Brown/amber for dry creek beds
      case 'low':
        return 'text-blue-300'; // Light blue for low water
      case 'normal':
        return 'text-blue-500'; // Medium blue for normal water
      case 'high':
        return 'text-blue-700'; // Darker blue for high water
      case 'flood':
        return 'text-purple-600'; // Purple for flood conditions
      case 'dangerous':
        return 'text-red-600'; // Red for dangerous conditions
      default:
        return 'text-gray-400';
    }
  };

  // Color for trend direction
  const getTrendColor = (trend: TrendDirection) => {
    switch (trend) {
      case 'rising':
        return 'text-red-500'; // Rising water is potentially more dangerous
      case 'falling':
        return 'text-green-500'; // Falling water is generally safer
      case 'stable':
        return 'text-blue-400'; // Stable water is neutral
      default:
        return 'text-gray-400';
    }
  };

  const colorClass = getColor(condition);
  const trendColorClass = getTrendColor(trend);

  if (condition === 'unknown') {
    return null;
  }

  // Apply special animation for dangerous conditions to draw attention
  const animationClass = condition === 'dangerous' ? 'animate-pulse' : '';

  // Create the main icon, optional trend icon, and optional label
  const icon = (
    <div className="flex items-center">
      <div className="flex">
        <WaterIcon className={`h-5 w-5 ${colorClass} ${animationClass} ${className}`} />
        {TrendIcon && <TrendIcon className={`h-3 w-3 ml-0.5 ${trendColorClass}`} />}
      </div>
      {showLabel && (
        <span className={`ml-2 text-xs font-medium capitalize ${colorClass}`}>
          {condition}
          {trend !== 'unknown' && showTrend && (
            <span className={`text-xs ml-1 ${trendColorClass}`}>
              ({trend})
            </span>
          )}
        </span>
      )}
    </div>
  );

  const tooltipContent = (
    <div>
      <p className="font-medium capitalize">
        {condition} {trend !== 'unknown' ? `(${trend})` : ''}
      </p>
      <p className="text-xs">{description}</p>
    </div>
  );

  if (showTooltip) {
    return (
      <>
        {isMobile ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="p-0 h-auto hover:bg-transparent relative">
                <div className="relative inline-flex items-center">
                  {icon}
                  <span className="absolute -top-[15px] -right-6 text-muted-foreground opacity-60 animate-pulse px-2">
                    👆
                  </span>
                </div>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
              {tooltipContent}
            </PopoverContent>
          </Popover>
        ) : (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-help">
                  {icon}
                </div>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-xs">
                {tooltipContent}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </>
    );
  }

  return icon;
};

export default CreekWeatherIcon;