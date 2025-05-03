import { useQuery } from "@tanstack/react-query";
import { Coins } from "lucide-react";
import { BassCoinsTooltip, BASS_COINS_TOOLTIPS } from "./bass-coins-tooltip";

export function BassCoinsDisplay() {
  const { data: balance, isLoading } = useQuery({
    queryKey: ["/api/user/bass-coins"],
    queryFn: async () => {
      const response = await fetch("/api/user/bass-coins");
      if (!response.ok) throw new Error("Failed to fetch Bass Coins balance");
      return response.json();
    },
  });

  if (isLoading) return null;

  return (
    <BassCoinsTooltip content={BASS_COINS_TOOLTIPS.general}>
      <div 
        data-bass-coins-display 
        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium hover:bg-accent/50 rounded-full transition-colors cursor-help"
      >
        <Coins className="h-4 w-4" />
        <span>{Number(balance?.balance ?? 0).toFixed(2)}</span>
      </div>
    </BassCoinsTooltip>
  );
}