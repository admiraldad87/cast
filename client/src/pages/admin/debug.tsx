
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DebugEntry {
  timestamp: string;
  component?: string;
  data?: any;
  sql?: string;
  error?: Error;
  stack?: string;
}

export default function AdminDebug() {
  const [logs, setLogs] = useState<DebugEntry[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchLogs = async () => {
    try {
      const response = await fetch('/api/admin/debug/logs');
      const data = await response.json();
      setLogs(data);
    } catch (error) {
      console.error('Failed to fetch debug logs:', error);
    }
  };

  useEffect(() => {
    fetchLogs();
    let interval: NodeJS.Timeout;
    
    if (autoRefresh) {
      interval = setInterval(fetchLogs, 5000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  return (
    <div className="space-y-4 p-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Debug Logs</h1>
        <div className="space-x-2">
          <Button onClick={fetchLogs}>Refresh</Button>
          <Button 
            variant={autoRefresh ? "default" : "outline"}
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            Auto Refresh
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-150px)]">
        <div className="space-y-4">
          {logs.map((log, index) => (
            <Card key={index} className="p-4">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-sm font-medium">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                  {log.component && (
                    <span className="text-sm bg-muted px-2 py-1 rounded">
                      {log.component}
                    </span>
                  )}
                </div>
                
                {log.data && (
                  <div className="mt-2">
                    <div className="text-sm font-medium">Data:</div>
                    <pre className="text-xs bg-muted p-2 rounded">
                      {JSON.stringify(log.data, null, 2)}
                    </pre>
                  </div>
                )}

                {log.sql && (
                  <div className="mt-2">
                    <div className="text-sm font-medium">SQL:</div>
                    <pre className="text-xs bg-muted p-2 rounded">{log.sql}</pre>
                  </div>
                )}

                {log.error && (
                  <div className="mt-2">
                    <div className="text-sm font-medium text-destructive">Error:</div>
                    <pre className="text-xs bg-destructive/10 p-2 rounded">
                      {log.error.message}
                      {log.stack && `\n\n${log.stack}`}
                    </pre>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
