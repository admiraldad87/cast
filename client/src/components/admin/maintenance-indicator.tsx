import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { MaintenanceBadge } from "@/components/ui/maintenance-badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

interface MaintenanceIndicatorProps {
  className?: string;
  showControls?: boolean;
}

export function MaintenanceIndicator({ 
  className,
  showControls = false
}: MaintenanceIndicatorProps) {
  const [, setLocation] = useLocation();
  const [showAlert, setShowAlert] = useState<boolean>(true);
  
  const { data: settings, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/site-settings");
      if (!response.ok) {
        throw new Error("Failed to fetch site settings");
      }
      return response.json();
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  useEffect(() => {
    // If maintenance mode is suddenly turned off, reset the alert dismissal
    if (settings && !settings.maintenanceMode) {
      setShowAlert(true);
    }
  }, [settings?.maintenanceMode]);

  if (isLoading || !settings) {
    return null;
  }

  if (!settings.maintenanceMode) {
    return (
      <div className={cn(
        "flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400 rounded-md", 
        className
      )}>
        <CheckCircle2 className="h-5 w-5" />
        <span className="text-sm">Site is operating normally</span>
      </div>
    );
  }

  if (!showAlert) {
    return null;
  }

  return (
    <div className={cn(
      "relative",
      className
    )}>
      <div className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-md border border-amber-200 dark:border-amber-800/50">
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-5 w-5" />
          <span className="font-semibold">Maintenance Mode Active</span>
        </div>
        
        <MaintenanceBadge variant="warning" className="mr-auto" />
        
        {showControls && (
          <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">
            <Button 
              size="sm" 
              variant="outline"
              className="bg-white/80 dark:bg-black/20 border-amber-200 dark:border-amber-800/50 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/50"
              onClick={() => window.open("/", "_blank")}
            >
              View Site
            </Button>
            
            <Button 
              size="sm"
              onClick={() => setLocation("/admin/site-settings")}
            >
              Manage
            </Button>
            
            <Button 
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 rounded-full"
              onClick={() => setShowAlert(false)}
            >
              <span className="sr-only">Dismiss</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}