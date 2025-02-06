import { Card, CardContent } from "@/components/ui/card";

export default function Main() {
  return (
    <div className="min-h-screen bg-background p-4">
      <Card>
        <CardContent className="p-6">
          <h1 className="text-2xl font-bold mb-4">Main Page</h1>
          <p className="text-muted-foreground">
            This is the main application page where the core functionality will live.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}