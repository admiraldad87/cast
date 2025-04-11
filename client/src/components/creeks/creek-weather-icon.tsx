import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getCreekWeatherCondition, getWeatherIcon, getWeatherDescription, WeatherCondition } from '@/utils/creek-weather';

interface CreekWeatherIconProps {
  metadata: any;
  baselineDepth?: number | null;
  baselineFlow?: number | null;
  className?: string;
  showTooltip?: boolean;
}

const CreekWeatherIcon: React.FC<CreekWeatherIconProps> = ({
  metadata,
  baselineDepth,
  baselineFlow,
  className = '',
  showTooltip = true
}) => {
  // Get the weather condition based on creek data
  const condition = getCreekWeatherCondition(metadata, { baselineDepth, baselineFlow });
  
  // Get the appropriate icon for the condition
  const WeatherIcon = getWeatherIcon(condition);
  
  // Get description for tooltip
  const description = getWeatherDescription(condition);
  
  // Color based on condition
  const getColor = (condition: WeatherCondition) => {
    switch (condition) {
      case 'sunny':
        return 'text-yellow-500';
      case 'partly-cloudy':
        return 'text-blue-300';
      case 'cloudy':
        return 'text-slate-400';
      case 'rainy':
        return 'text-blue-500';
      case 'stormy':
        return 'text-purple-600';
      default:
        return 'text-gray-400';
    }
  };
  
  const colorClass = getColor(condition);
  
  if (condition === 'unknown') {
    return null;
  }
  
  const icon = <WeatherIcon className={`h-5 w-5 ${colorClass} ${className}`} />;
  
  if (showTooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="cursor-help">
              {icon}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p className="font-medium capitalize">{condition}</p>
            <p className="text-xs">{description}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  return icon;
};

export default CreekWeatherIcon;