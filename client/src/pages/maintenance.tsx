import { useQuery } from "@tanstack/react-query";

export default function MaintenancePage() {
  const { data: settings, isLoading, error } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/site-settings");
      if (!response.ok) {
        throw new Error("Failed to fetch site settings");
      }
      const data = await response.json();
      return data;
    },
    // Disable caching for maintenance mode
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    console.error('Maintenance page error:', error);
    // Show a generic maintenance message if we can't fetch settings
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <div className="max-w-lg w-full space-y-8 text-center">
          <h1 className="text-4xl font-bold">Site Under Maintenance</h1>
          <p>Please check back soon.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <div className="max-w-lg w-full space-y-8 text-center">
        <div className="space-y-4">
          <img
            src="/assets/current-casts-logo.jpg"
            alt="Logo"
            className="mx-auto h-24 w-auto rounded-lg shadow-lg"
          />
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-muted-foreground/20"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-background px-4 text-lg font-semibold text-muted-foreground">
                Under Maintenance
              </span>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-lg p-8 space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">
            We'll be right back!
          </h1>
          <p className="text-xl text-muted-foreground">
            {settings?.maintenanceMessage ||
              "Our team is performing some maintenance. Please check back soon."}
          </p>
          <div className="animate-pulse flex justify-center pt-4">
            <div className="flex space-x-2">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <div className="w-2 h-2 bg-primary rounded-full"></div>
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Thank you for your patience while we make improvements to enhance your
          experience.
        </p>
      </div>
    </div>
  );
}