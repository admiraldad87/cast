
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function TemplatePage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Example query
  const { data, isLoading: dataLoading } = useQuery({
    queryKey: ['/api/your-endpoint'],
    enabled: false // Remove this when you have an actual endpoint
  });

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  const handleAction = async () => {
    try {
      setIsLoading(true);
      // Your action logic here
      toast({
        title: "Success",
        description: "Action completed successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Template Page</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Template page description
        </p>
      </div>

      <div className="grid gap-4">
        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4">Section Title</h2>
          <p className="text-muted-foreground mb-4">
            Section description or content goes here
          </p>
          <Button onClick={handleAction} disabled={isLoading}>
            {isLoading ? "Processing..." : "Action Button"}
          </Button>
        </Card>
      </div>
    </div>
  );
}
