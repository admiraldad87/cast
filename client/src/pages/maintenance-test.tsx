import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocation } from 'wouter';

export default function MaintenanceTestPage() {
  const [location, setLocation] = useLocation();
  const [seconds, setSeconds] = useState(5);
  
  const { data: settings, isLoading, error } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/site-settings");
      if (!response.ok) {
        throw new Error("Failed to fetch site settings");
      }
      return response.json();
    },
    retry: 1,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (seconds > 0) {
      const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
      return () => clearTimeout(timer);
    } else if (seconds === 0) {
      window.location.href = "/";
    }
  }, [seconds]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-md w-full space-y-8 text-center">
          <h1 className="text-2xl font-bold text-red-500">Error</h1>
          <p className="text-muted-foreground">{(error as Error).message}</p>
          <Button onClick={() => setLocation("/admin/site-settings")}>
            Return to Site Settings
          </Button>
        </div>
      </div>
    );
  }

  const isMaintenanceEnabled = settings?.maintenanceMode;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-2xl w-full space-y-8 text-center">
        <div className="flex justify-center mb-8">
          <div className={`h-24 w-24 rounded-full flex items-center justify-center ${isMaintenanceEnabled ? 'bg-green-100' : 'bg-red-100'}`}>
            <span className="text-4xl">{isMaintenanceEnabled ? '✅' : '❌'}</span>
          </div>
        </div>

        <div className="space-y-6 bg-card rounded-lg p-8 shadow-lg border">
          <h1 className="text-4xl font-bold text-primary">Maintenance Mode Status</h1>
          
          <div className="py-4 text-xl">
            {isMaintenanceEnabled ? (
              <div className="text-green-600 font-semibold">
                Maintenance Mode is currently ENABLED
              </div>
            ) : (
              <div className="text-red-600 font-semibold">
                Maintenance Mode is currently DISABLED
              </div>
            )}
          </div>

          <div className="py-4">
            {isMaintenanceEnabled ? (
              <div className="bg-muted p-4 rounded-md">
                <h3 className="font-medium mb-2">Current Maintenance Message:</h3>
                <p className="italic">
                  "{settings?.maintenanceMessage || "No message set"}"
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">
                Enable maintenance mode in site settings to display a maintenance message to your users.
              </p>
            )}
          </div>

          <div className="space-y-2 pt-4">
            <p className="text-sm text-muted-foreground">
              Redirecting to homepage in {seconds} seconds to test the maintenance page...
            </p>
            <div className="w-full bg-muted rounded-full h-2.5 mt-2">
              <div 
                className="bg-primary h-2.5 rounded-full" 
                style={{ width: `${(seconds / 5) * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 justify-center pt-6">
            <Button 
              onClick={() => setLocation("/admin/site-settings")}
              variant="outline"
            >
              Return to Settings
            </Button>
            <Button 
              onClick={() => window.location.href = "/"}
              variant="default"
            >
              Test Homepage Now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}