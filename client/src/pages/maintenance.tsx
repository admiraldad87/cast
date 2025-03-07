import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useLocation } from 'wouter';
import { Link } from 'wouter';
import { useState, useEffect } from "react";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import { Wrench, Clock, RefreshCw, Info, ArrowRight } from "lucide-react";
import { MaintenanceBadge } from "@/components/ui/maintenance-badge";

interface MaintenancePageProps {
  message?: string;
}

export default function MaintenancePage({ message }: MaintenancePageProps) {
  const [location, setLocation] = useLocation();
  const [refreshCountdown, setRefreshCountdown] = useState(60);
  const [isAutoRefresh, setIsAutoRefresh] = useState(false);
  
  // Auto-refresh countdown
  useEffect(() => {
    if (!isAutoRefresh) return;
    
    if (refreshCountdown <= 0) {
      window.location.reload();
      return;
    }
    
    const timer = setTimeout(() => {
      setRefreshCountdown(prev => prev - 1);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [refreshCountdown, isAutoRefresh]);
  
  const { data: settings, isError, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      // Use the standard site settings endpoint to be consistent with maintenance-check.tsx
      const response = await fetch("/api/site-settings");
      if (!response.ok) {
        throw new Error("Failed to fetch site settings");
      }
      return response.json();
    },
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: !message, // Don't fetch if we already have a message
  });

  if (isLoading && !message) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // Always render the maintenance page since this component is only called 
  // when maintenance mode is active (from maintenance-check.tsx)
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-3xl w-full space-y-8 text-center">
        <div className="relative">
          <div className="flex justify-center mb-8">
            <div className="h-28 w-28 bg-primary/10 rounded-full flex items-center justify-center">
              <Wrench className="h-14 w-14 text-primary" />
            </div>
          </div>
        </div>

        <Card className="border-2 shadow-lg">
          <CardContent className="pt-8 pb-8 px-8">
            <div className="space-y-6">
              <h1 className="text-4xl font-bold text-primary">Site Maintenance</h1>
              <p className="text-xl text-muted-foreground">
                {isError
                  ? "We're currently performing some updates to make your experience even better. Please check back soon."
                  : message || settings?.maintenanceMessage ||
                    "We're currently performing some updates to make your experience even better. Please check back soon."}
              </p>

              <div className="flex items-center justify-center">
                <MaintenanceBadge variant="warning" />
              </div>
              
              <Separator className="my-6" />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-muted rounded-lg p-4 text-left">
                  <div className="flex items-center mb-3">
                    <Info className="h-5 w-5 mr-2 text-primary" />
                    <h3 className="font-medium">What's Happening?</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Our team is making improvements to enhance your experience.
                    This maintenance helps us deliver better service and new features.
                  </p>
                </div>
                
                <div className="bg-muted rounded-lg p-4 text-left">
                  <div className="flex items-center mb-3">
                    <Clock className="h-5 w-5 mr-2 text-primary" />
                    <h3 className="font-medium">Expected Duration</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Maintenance periods typically take 1-2 hours.
                    We're working to minimize downtime and restore service quickly.
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-6">
                <Button
                  variant="default"
                  className="gap-2"
                  onClick={() => {
                    // Use the standard window.location.href here to ensure full page reload
                    window.location.href = "/login";
                  }}
                >
                  Administrator Login
                  <ArrowRight className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => {
                    setIsAutoRefresh(prev => !prev);
                    if (!isAutoRefresh) {
                      setRefreshCountdown(60);
                    }
                  }}
                >
                  <RefreshCw className={`h-4 w-4 ${isAutoRefresh ? 'animate-spin' : ''}`} />
                  {isAutoRefresh 
                    ? `Auto-refreshing in ${refreshCountdown}s` 
                    : "Enable Auto-refresh"}
                </Button>
              </div>
              
              {isAutoRefresh && (
                <div className="w-full bg-muted rounded-full h-2 mt-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-1000" 
                    style={{ width: `${(refreshCountdown / 60) * 100}%` }}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="text-sm text-muted-foreground space-y-2">
          <p>We appreciate your patience while we improve our services.</p>
          <p>
            <Button 
              variant="link" 
              size="sm" 
              className="text-muted-foreground hover:text-primary"
              onClick={() => window.location.reload()}
            >
              Click here to refresh manually
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}