import { Card, CardContent } from "@/components/ui/card";
import Features from "@/components/sections/features";
import Benefits from "@/components/sections/benefits";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";

export default function Main() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <h1 className="text-xl font-bold">CreekCaster</h1>
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Card className="mb-8">
          <CardContent className="p-6">
            <h2 className="text-2xl font-bold mb-4">Welcome to CreekCaster</h2>
            <p className="text-muted-foreground">
              Manage your streaming content and engage with your audience effectively.
            </p>
          </CardContent>
        </Card>

        {/* Features Section */}
        <div className="mb-8">
          <Features />
        </div>

        {/* Benefits Section */}
        <div className="mb-8">
          <Benefits />
        </div>
      </main>
    </div>
  );
}