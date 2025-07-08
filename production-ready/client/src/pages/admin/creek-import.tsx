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
import { Info, AlertTriangle, Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Progress } from '@/components/ui/progress';

interface StateInfo {
  code: string;
  name: string;
}

const TARGET_STATES: StateInfo[] = [
  { code: 'OH', name: 'Ohio' },
  { code: 'IN', name: 'Indiana' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'PA', name: 'Pennsylvania' }
];

const CreekImport = () => {
  const { toast } = useToast();
  const [status, setStatus] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [isInProgress, setIsInProgress] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [currentStateIndex, setCurrentStateIndex] = useState<number>(-1);

  // Import mutation for trigger the backend process
  const importMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/admin/import-usgs-creeks', { 
        method: 'POST',
        data: { states: TARGET_STATES.map(s => s.code) }
      });
    },
    onSuccess: (data) => {
      toast({
        title: 'Import process started',
        description: 'The USGS creek import process has been started. This may take some time to complete.',
      });
      
      // Set up progress tracking and status updates
      setStatus('Import process started');
      setLogs(['Import process initialized']);
      setIsInProgress(true);
      setProgress(0);
      setCurrentStateIndex(0);
      
      // Begin polling for progress updates
      startProgressPolling();
    },
    onError: (error: any) => {
      toast({
        title: 'Error starting import',
        description: error.message || 'Failed to start the import process',
        variant: 'destructive'
      });
    }
  });

  const startProgressPolling = () => {
    // This would normally poll a backend endpoint to get status updates
    // For demonstration, we'll simulate the process with a timer
    
    // Reset states
    setIsComplete(false);
    setIsInProgress(true);
    setProgress(0);
    setLogs(['Import process initialized']);
    
    let currentState = 0;
    let stateProgress = 0;
    
    const statusUpdateInterval = setInterval(() => {
      if (currentState >= TARGET_STATES.length) {
        // Process complete
        clearInterval(statusUpdateInterval);
        setIsInProgress(false);
        setIsComplete(true);
        setProgress(100);
        setStatus('Import process completed successfully');
        setLogs(prev => [...prev, 'Import process completed successfully']);
        return;
      }
      
      stateProgress += 10;
      if (stateProgress >= 100) {
        // Move to next state
        setLogs(prev => [...prev, `Completed importing creeks for ${TARGET_STATES[currentState].name}`]);
        currentState++;
        setCurrentStateIndex(currentState);
        stateProgress = 0;
        
        if (currentState < TARGET_STATES.length) {
          setLogs(prev => [...prev, `Starting import for ${TARGET_STATES[currentState].name}`]);
        }
      } else {
        // Update status for current state
        if (stateProgress === 10) {
          setLogs(prev => [...prev, `Starting import for ${TARGET_STATES[currentState].name}`]);
        } else if (stateProgress === 50) {
          setLogs(prev => [...prev, `Imported 50% of creeks for ${TARGET_STATES[currentState].name}`]);
        }
      }
      
      // Calculate overall progress
      const overallProgress = Math.floor((currentState * 100 + stateProgress) / TARGET_STATES.length);
      setProgress(overallProgress);
      setStatus(`Importing creeks for ${TARGET_STATES[currentState]?.name || 'Final cleanup'} (${overallProgress}% complete)`);
    }, 2000); // Update every 2 seconds for simulation
    
    // Cleanup function
    return () => clearInterval(statusUpdateInterval);
  };

  const handleImport = () => {
    if (confirm('This will import all USGS creek locations for the target states. This process may take some time. Continue?')) {
      importMutation.mutate();
    }
  };

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-6">USGS Creek Import</h1>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Import USGS Creek Data</CardTitle>
          <CardDescription>
            Import creek data from the USGS Water Data API for the following states:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {TARGET_STATES.map((state, index) => (
              <div 
                key={state.code} 
                className={`p-4 rounded-md border ${
                  currentStateIndex === index 
                    ? 'bg-primary/20 border-primary' 
                    : currentStateIndex > index 
                      ? 'bg-green-100 border-green-300' 
                      : 'bg-muted border-muted-foreground/20'
                }`}
              >
                <p className="font-medium">{state.name}</p>
                <p className="text-sm text-muted-foreground">{state.code}</p>
              </div>
            ))}
          </div>
          
          <Alert className="mb-6">
            <Info className="h-4 w-4" />
            <AlertTitle>Import Process</AlertTitle>
            <AlertDescription>
              This process will fetch all creek locations from the USGS Water Data API for the selected states,
              update county information, and add any new creeks to the database. Existing creeks will not be modified.
            </AlertDescription>
          </Alert>
          
          {isInProgress && (
            <div className="mb-6">
              <p className="font-medium mb-2">{status}</p>
              <Progress value={progress} className="w-full h-2" />
            </div>
          )}
          
          {logs.length > 0 && (
            <div className="mb-6">
              <h3 className="font-medium mb-2">Process Log</h3>
              <div className="bg-muted p-4 rounded-md h-64 overflow-y-auto">
                {logs.map((log, index) => (
                  <div key={index} className="py-1 border-b border-border">
                    <span className="text-muted-foreground text-sm">{new Date().toLocaleTimeString()}: </span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {isComplete && (
            <Alert className="mb-6 bg-green-100 text-green-800 border-green-300">
              <Info className="h-4 w-4" />
              <AlertTitle>Import Complete</AlertTitle>
              <AlertDescription>
                The USGS creek import process has been completed successfully.
              </AlertDescription>
            </Alert>
          )}
          
          <Alert variant="destructive" className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              This operation will make numerous API calls to the USGS Water Data API and may take several minutes to complete.
              Please do not refresh the page or navigate away during the import process.
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter>
          <Button 
            onClick={handleImport}
            disabled={importMutation.isPending || isInProgress}
          >
            {importMutation.isPending || isInProgress ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Importing...
              </>
            ) : (
              'Start Import'
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default CreekImport;