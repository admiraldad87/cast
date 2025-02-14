import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function MaintenancePage() {
  const { data: settings } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/admin/site-settings");
      if (!response.ok) throw new Error("Failed to fetch site settings");
      return response.json();
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-lg w-full">
        <CardContent className="pt-6 text-center space-y-4">
          <img
            src="/assets/current-casts-logo.jpg"
            alt="Logo"
            className="mx-auto h-20 w-auto"
          />
          <h1 className="text-2xl font-bold text-primary">Site Maintenance</h1>
          <p className="text-muted-foreground">
            {settings?.maintenanceMessage ||
              "We are currently performing maintenance. Please check back soon."}
          </p>
          <div className="mt-6">
            <Button
              variant="outline"
              onClick={() => (window.location.href = "/login")}
            >
              Administrator Login
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
