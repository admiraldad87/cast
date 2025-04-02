import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Award } from 'lucide-react';

interface AwardBadgeProps {
  award: {
    id: number;
    icon: string;
    name: string;
    description?: string;
    tier: 'bronze' | 'silver' | 'gold' | 'platinum';
    bassCoinsPrice: number;
  };
  count?: number;
  showPrice?: boolean;
  onClick?: () => void;
}

const tierColors = {
  bronze: 'bg-amber-700 hover:bg-amber-800',
  silver: 'bg-gray-400 hover:bg-gray-500',
  gold: 'bg-yellow-500 hover:bg-yellow-600',
  platinum: 'bg-purple-500 hover:bg-purple-600',
};

export default function AwardBadge({ award, count = 1, showPrice = false, onClick }: AwardBadgeProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant="outline" 
            className={`flex items-center gap-1 px-2 py-0.5 h-6 cursor-pointer ${tierColors[award.tier]}`}
            onClick={onClick}
          >
            <span className="text-base">{award.icon}</span>
            {count > 1 && <span className="text-xs font-bold">{count}</span>}
            {showPrice && <span className="text-xs">{award.bassCoinsPrice} BC</span>}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <div className="flex flex-col">
            <span className="font-medium">{award.name}</span>
            {award.description && <span className="text-xs text-muted-foreground">{award.description}</span>}
            {showPrice && <span className="text-xs mt-1">Costs {award.bassCoinsPrice} Bass Coins</span>}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}