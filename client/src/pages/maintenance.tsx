import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useRouter } from 'next/router'; // Assuming Next.js is used

interface MaintenancePageProps {
  message?: string;
}

export default function MaintenancePage({ message }: MaintenancePageProps) {
  const router = useRouter();
  const { data: settings, isError, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/admin/site-settings");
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

  const isLoginPage = router.pathname === '/login'; // Added check for login page

  if (settings?.maintenanceMode && !isLoginPage) { // Check maintenance mode and exclude login page
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-2xl w-full space-y-8 text-center">
          <div className="relative">
            <div className="flex justify-center mb-8">
              <div className="h-24 w-24 bg-primary/10 rounded-full flex items-center justify-center">
                <span className="text-4xl">🔧</span>
              </div>
            </div>
          </div>

          <div className="space-y-6 bg-card rounded-lg p-8 shadow-lg border">
            <h1 className="text-4xl font-bold text-primary">Site Maintenance</h1>
            <p className="text-xl text-muted-foreground">
              {isError
                ? "We're currently performing some updates to make your experience even better. Please check back soon."
                : message || settings?.maintenanceMessage ||
                  "We're currently performing some updates to make your experience even better. Please check back soon."}
            </p>

            <div className="flex items-center justify-center gap-2 text-yellow-500">
              <div className="w-3 h-3 rounded-full bg-current animate-pulse" />
              <span className="text-sm font-medium">Maintenance in Progress</span>
            </div>

            <div className="pt-6">
              <Button
                variant="outline"
                className="hover:bg-primary hover:text-primary-foreground transition-colors"
                onClick={() => {
                  window.location.href = "/login";
                }}
              >
                Administrator Login
              </Button>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            We appreciate your patience while we improve our services.
          </p>
        </div>
      </div>
    );
  } else {
    // Render the rest of the application here. This is a placeholder.
    return <p>Application Content</p>; 
  }
}