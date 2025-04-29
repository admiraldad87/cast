import { useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CircleHelp } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface CreekCalculationsProps {
  creek: any;
}

/**
 * CreekCalculations component
 * Displays mathematical calculations and metrics based on creek data
 */
export default function CreekCalculations({ creek }: CreekCalculationsProps) {
  const timeSeries = useMemo(() => creek?.metadata?.value?.timeSeries || [], [creek]);
  
  // Extract current depth and flow values from time series data
  const currentValues = useMemo(() => {
    const result: {
      depth: number | null; 
      flow: number | null; 
      depthTime: string | null; 
      flowTime: string | null;
    } = { 
      depth: null, 
      flow: null, 
      depthTime: null, 
      flowTime: null 
    };
    
    if (!timeSeries?.length) return result;
    
    const depthSeries = timeSeries.find((series: any) => {
      return series.variable?.variableCode?.[0]?.value === '00065';
    });
    
    const flowSeries = timeSeries.find((series: any) => {
      return series.variable?.variableCode?.[0]?.value === '00060';
    });
    
    if (depthSeries?.values?.[0]?.value?.[0]) {
      result.depth = parseFloat(depthSeries.values[0].value[0].value);
      result.depthTime = depthSeries.values[0].value[0].dateTime;
    }
    
    if (flowSeries?.values?.[0]?.value?.[0]) {
      result.flow = parseFloat(flowSeries.values[0].value[0].value);
      result.flowTime = flowSeries.values[0].value[0].dateTime;
    }
    
    return result;
  }, [timeSeries]);
  
  // Calculate percentage from baseline
  const calculations = useMemo(() => {
    const result: {
      depthPercentage: number | null;
      flowPercentage: number | null;
      isFishable: boolean;
      fishabilityScore: number;
      fishabilityRating: string;
      velocityEstimate: string | null;
    } = {
      depthPercentage: null,
      flowPercentage: null,
      isFishable: false,
      fishabilityScore: 0,
      fishabilityRating: 'Unknown',
      velocityEstimate: null
    };
    
    // Calculate depth percentage if we have both current and baseline values
    if (currentValues.depth !== null && creek.baselineDepth) {
      const baselineDepth = parseFloat(String(creek.baselineDepth));
      result.depthPercentage = Math.round((currentValues.depth / baselineDepth) * 100);
    }
    
    // Calculate flow percentage if we have both current and baseline values
    if (currentValues.flow !== null && creek.baselineFlow) {
      const baselineFlow = parseFloat(String(creek.baselineFlow));
      result.flowPercentage = Math.round((currentValues.flow / baselineFlow) * 100);
    }
    
    // Calculate fishability - a score between 0-100 based on how close to baseline
    if (result.depthPercentage !== null && result.flowPercentage !== null) {
      // Ideal conditions are when depth and flow are near baseline (100%)
      // Scores decrease as values move away from baseline in either direction
      
      // Calculate scores that decrease as values move away from 100%
      const depthScore = Math.max(0, 100 - Math.abs(result.depthPercentage - 100));
      const flowScore = Math.max(0, 100 - Math.abs(result.flowPercentage - 100));
      
      // Combine scores with flow being weighted slightly more
      result.fishabilityScore = Math.round((depthScore * 0.4) + (flowScore * 0.6));
      
      // Determine if fishable (score above 50)
      result.isFishable = result.fishabilityScore >= 50;
      
      // Assign rating based on score
      if (result.fishabilityScore >= 90) {
        result.fishabilityRating = 'Perfect';
      } else if (result.fishabilityScore >= 75) {
        result.fishabilityRating = 'Excellent';
      } else if (result.fishabilityScore >= 60) {
        result.fishabilityRating = 'Good';
      } else if (result.fishabilityScore >= 50) {
        result.fishabilityRating = 'Fair';
      } else if (result.fishabilityScore >= 30) {
        result.fishabilityRating = 'Challenging';
      } else {
        result.fishabilityRating = 'Poor';
      }
    }
    
    // Calculate velocity estimate (flow / width * depth) - simplified approximation
    if (currentValues.flow !== null && currentValues.depth !== null) {
      // Assume average width based on flow category (simplified approach)
      let estimatedWidth = 30; // default for medium creeks
      
      if (currentValues.flow < 50) {
        estimatedWidth = 15; // small creek
      } else if (currentValues.flow > 500) {
        estimatedWidth = 50; // large creek/river
      }
      
      // velocity = flow / (width * depth)
      result.velocityEstimate = ((currentValues.flow / (estimatedWidth * currentValues.depth)) * 0.3048).toFixed(2);
    }
    
    return result;
  }, [currentValues, creek]);
  
  if (!creek || !creek.metadata) {
    return null;
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Creek Calculations
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <CircleHelp className="h-4 w-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">These calculations are estimates based on current conditions compared to historical baseline data.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
        <CardDescription>
          Mathematical analysis of current conditions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Current vs Baseline</h3>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-sm">Depth:</span>
                <span className="font-medium">
                  {calculations.depthPercentage !== null ? `${calculations.depthPercentage}%` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Flow:</span>
                <span className="font-medium">
                  {calculations.flowPercentage !== null ? `${calculations.flowPercentage}%` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Fishability</h3>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-sm">Score:</span>
                <span className="font-medium">
                  {calculations.fishabilityScore ? `${calculations.fishabilityScore}/100` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Rating:</span>
                <span className="font-medium">
                  {calculations.fishabilityRating}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="pt-2 border-t">
          <h3 className="text-sm font-medium mb-2">Advanced Metrics</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-sm">Est. Velocity:</span>
                <span className="font-medium">
                  {calculations.velocityEstimate ? `${calculations.velocityEstimate} m/s` : 'N/A'}
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-sm">Status:</span>
                <Badge className={`
                  ${calculations.fishabilityScore >= 75 ? 'bg-green-500' : ''} 
                  ${calculations.fishabilityScore >= 50 && calculations.fishabilityScore < 75 ? 'bg-yellow-500' : ''}
                  ${calculations.fishabilityScore < 50 ? 'bg-red-500' : ''}
                  ${calculations.fishabilityScore === 0 ? 'bg-gray-500' : ''}
                `}>
                  {calculations.fishabilityScore >= 50 ? 'Fishable' : 'Challenging'}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}