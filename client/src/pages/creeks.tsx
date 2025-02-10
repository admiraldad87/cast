
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useCreeks } from '@/hooks/use-creeks';

export default function CreeksPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const { data: creeks, isLoading: creeksLoading } = useCreeks();

  if (creeksLoading) {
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
        <h1 className="text-4xl font-bold">Creeks</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          View creek information and water levels
        </p>
      </div>

      <div className="grid gap-4">
        {creeks?.map((creek: any) => (
          <Card key={creek.id} className="p-6">
            <h2 className="text-2xl font-semibold mb-4">{creek.name}</h2>
            <p className="text-muted-foreground mb-4">
              USGS ID: {creek.usgsId}
            </p>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <span className="block text-sm text-muted-foreground">Last Updated</span>
                <span>{new Date(creek.lastUpdated).toLocaleString()}</span>
              </div>
              <div>
                <span className="block text-sm text-muted-foreground">Status</span>
                <span>{creek.active ? "Active" : "Inactive"}</span>
              </div>
            </div>
            <Button 
              onClick={() => window.open(`https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`, '_blank')}
              variant="outline"
            >
              View USGS Data
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
