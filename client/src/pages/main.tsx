import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default function Main() {
  return (
    <div className="min-h-screen bg-background p-4">
      <Link href="/">
        <Button variant="ghost" className="mb-8">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Landing
        </Button>
      </Link>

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
