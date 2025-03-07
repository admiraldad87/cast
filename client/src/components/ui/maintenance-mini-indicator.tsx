import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function MaintenanceMiniIndicator() {
  const { data: settings, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/site-settings");
      if (!response.ok) {
        throw new Error("Failed to fetch site settings");
      }
      return response.json();
    },
    refetchInterval: 60000, // Refetch every minute
  });

  if (isLoading || !settings || !settings.maintenanceMode) {
    return null;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link href="/admin/site-settings">
            <div className={cn(
              "flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-600 cursor-pointer relative"
            )}>
              <AlertTriangle className="h-4 w-4" />
              <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            </div>
          </Link>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <div className="text-center">
            <p className="font-medium text-amber-500">Maintenance Mode Active</p>
            <p className="text-xs text-muted-foreground">Click to manage</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}