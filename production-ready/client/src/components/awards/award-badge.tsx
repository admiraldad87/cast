import { Award } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface AwardType {
  id: number;
  name: string;
  iconUrl: string;
  description?: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
}

interface AwardBadgeProps {
  awards: Array<{
    id: number;
    awardType: AwardType;
    count?: number;
  }>;
  size?: 'sm' | 'default' | 'lg';
  limit?: number;
}

export default function AwardBadge({ awards, size = 'default', limit = 4 }: AwardBadgeProps) {
  if (!awards || awards.length === 0) return null;
  
  const sizeClass = {
    sm: 'h-4 w-4',
    default: 'h-5 w-5',
    lg: 'h-6 w-6'
  }[size];
  
  const textSize = {
    sm: 'text-xs',
    default: 'text-sm',
    lg: 'text-base'
  }[size];
  
  const displayedAwards = awards.slice(0, limit);
  const remainingCount = awards.length - limit;
  
  return (
    <div className="flex items-center gap-1">
      <TooltipProvider>
        {displayedAwards.map((award) => (
          <Tooltip key={award.id}>
            <TooltipTrigger asChild>
              <div className={`flex items-center ${award.count && award.count > 1 ? 'mr-1' : ''}`}>
                {award.awardType.iconUrl ? (
                  <img 
                    src={award.awardType.iconUrl} 
                    alt={award.awardType.name}
                    className={`${sizeClass} object-contain`}
                  />
                ) : (
                  <span className="inline-block">
                    {getTierEmoji(award.awardType.tier)}
                  </span>
                )}
                {award.count && award.count > 1 && (
                  <span className={`${textSize} ml-0.5 text-muted-foreground font-medium`}>
                    {award.count}
                  </span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="font-medium">{award.awardType.name}</p>
              {award.awardType.description && (
                <p className="text-xs text-muted-foreground">{award.awardType.description}</p>
              )}
            </TooltipContent>
          </Tooltip>
        ))}
        
        {remainingCount > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center">
                <span className={`${textSize} text-muted-foreground font-medium`}>
                  +{remainingCount} more
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{remainingCount} more awards</p>
            </TooltipContent>
          </Tooltip>
        )}
      </TooltipProvider>
    </div>
  );
}

// Helper function to get an emoji based on the award tier
function getTierEmoji(tier: string): string {
  switch (tier) {
    case 'bronze':
      return '🥉';
    case 'silver':
      return '🥈';
    case 'gold':
      return '🥇';
    case 'platinum':
      return '💎';
    default:
      return '🏆';
  }
}