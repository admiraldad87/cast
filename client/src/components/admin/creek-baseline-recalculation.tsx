import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

const CreekBaselineRecalculation = () => {
  const { toast } = useToast();
  const [status, setStatus] = useState<string>('');
  const [nextScheduledRun, setNextScheduledRun] = useState<string>('');
  const [isInProgress, setIsInProgress] = useState<boolean>(false);
  
  // Mutation for triggering the baseline recalculation
  const recalculateMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/admin/creeks/recalculate-all-baselines', {
        method: 'POST'
      });
    },
    onMutate: () => {
      setIsInProgress(true);
      setStatus('Starting recalculation of baseline values for all creeks...');
    },
    onSuccess: (response) => {
      toast({
        title: 'Baseline recalculation initiated',
        description: 'The process is running in the background and may take some time to complete.',
        variant: 'default',
      });
      
      setStatus('Recalculation process is running in the background. This may take several minutes to complete.');
      
      if (response.nextScheduledRun) {
        setNextScheduledRun(response.nextScheduledRun);
      }
    },
    onError: (error) => {
      toast({
        title: 'Recalculation failed',
        description: `Error: ${error.message || 'Unknown error occurred'}`,
        variant: 'destructive',
      });
      setStatus('Recalculation failed. See error details in the toast notification.');
      setIsInProgress(false);
    },
    onSettled: () => {
      // We keep isInProgress true even after completion
      // since the actual process continues running in the background
      setTimeout(() => {
        setIsInProgress(false);
        setStatus('Recalculation process was initiated. Check logs for completion status.');
      }, 10000);
    }
  });

  const handleRecalculate = () => {
    if (isInProgress) return;
    
    recalculateMutation.mutate();
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Creek Baseline Recalculation</CardTitle>
            <CardDescription>
              Force recalculation of long-term baseline values for all creeks in the system
            </CardDescription>
          </div>
          <Badge variant="outline">Runs every 60 days</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Alert className="mb-4 border-amber-500 bg-amber-50 dark:bg-amber-950/20">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertTitle>Important</AlertTitle>
          <AlertDescription>
            This process will recalculate baselines for ALL creeks using one year of historical data.
            It may take a significant amount of time to complete and will run in the background.
          </AlertDescription>
        </Alert>
        
        {nextScheduledRun && (
          <Alert className="mb-4">
            <Info className="h-4 w-4" />
            <AlertTitle>Next Scheduled Run</AlertTitle>
            <AlertDescription>
              The next automatic baseline calculation is scheduled for: <strong>{nextScheduledRun}</strong>
            </AlertDescription>
          </Alert>
        )}
        
        {status && (
          <div className="mt-4 p-4 bg-muted rounded-md">
            <p className="text-sm font-medium">{status}</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <div className="text-sm text-muted-foreground">
          <p>Uses flood filtering to exclude extreme values (top 10% depth, top 15% flow)</p>
        </div>
        <Button 
          onClick={handleRecalculate} 
          disabled={isInProgress}
          variant="default"
        >
          {isInProgress ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Recalculate All Baselines
        </Button>
      </CardFooter>
    </Card>
  );
};

export default CreekBaselineRecalculation;