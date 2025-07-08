import * as React from "react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Info } from "lucide-react"

interface BassCoinsTooltipProps {
  content: React.ReactNode
  children?: React.ReactNode
  showIcon?: boolean
}

export function BassCoinsTooltip({ 
  content, 
  children, 
  showIcon = true 
}: BassCoinsTooltipProps) {
  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <span className="inline-flex items-center gap-1 cursor-help">
            {children}
            {showIcon && (
              <Info className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent 
          side="top" 
          align="center"
          className="max-w-[300px] p-4 text-sm"
        >
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Predefined tooltip contents for common Bass Coins explanations
export const BASS_COINS_TOOLTIPS = {
  general: (
    <div className="space-y-2">
      <p><strong>Bass Coins</strong> are your rewards for engaging with our community!</p>
      <p>Earn coins by:</p>
      <ul className="list-disc pl-4">
        <li>Creating collections</li>
        <li>Sharing casts</li>
        <li>Following creators</li>
        <li>Daily activities</li>
      </ul>
    </div>
  ),
  dailyLimit: (
    <div className="space-y-2">
      <p>Daily limits help maintain a fair and balanced reward system.</p>
      <p>Once you reach your daily limit, you'll need to wait until the next day to earn more Bass Coins from this activity.</p>
    </div>
  ),
  rewards: (amount: number) => (
    <div className="space-y-2">
      <p>Complete this action to earn <strong>{amount} Bass Coins</strong>!</p>
      <p>Bass Coins can be used for special features and rewards in our community.</p>
    </div>
  )
}
