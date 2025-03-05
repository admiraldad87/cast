
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';

// Simple authentication component
const SimpleAuth = ({ onLogin }: { onLogin: (authenticated: boolean) => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { toast } = useToast();

  const handleLogin = () => {
    if (username === 'ourcasts' && password === 'ourbass') {
      onLogin(true);
      toast({
        title: "Authenticated",
        description: "Welcome to the debug console",
      });
    } else {
      setError('Invalid credentials');
      toast({
        title: "Authentication Failed",
        description: "Invalid username or password",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto mt-10">
      <CardHeader>
        <CardTitle>Debug Console Authentication</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="username">Username</label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-red-500">{error}</p>}
          <Button onClick={handleLogin} className="w-full">Login</Button>
        </div>
      </CardContent>
    </Card>
  );
};

// Server status component
const ServerStatus = () => {
  const [status, setStatus] = useState<'checking' | 'up' | 'down'>('checking');
  const [lastChecked, setLastChecked] = useState<string>('');

  const checkServer = async () => {
    setStatus('checking');
    try {
      const response = await fetch('/api/debug/status');
      if (response.ok) {
        setStatus('up');
      } else {
        setStatus('down');
      }
    } catch (error) {
      setStatus('down');
    }
    setLastChecked(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    checkServer();
    const interval = setInterval(checkServer, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Database Server Status</h3>
        <Button onClick={checkServer} variant="outline" size="sm">
          Refresh
        </Button>
      </div>
      <div className="flex items-center space-x-2">
        <div
          className={`w-3 h-3 rounded-full ${
            status === 'up'
              ? 'bg-green-500'
              : status === 'down'
              ? 'bg-red-500'
              : 'bg-yellow-500 animate-pulse'
          }`}
        />
        <span>
          {status === 'up'
            ? 'Server is up and running'
            : status === 'down'
            ? 'Server is down'
            : 'Checking server status...'}
        </span>
      </div>
      {lastChecked && <p className="text-sm text-muted-foreground">Last checked: {lastChecked}</p>}
    </div>
  );
};

// Log viewer component
const LogViewer = () => {
  const [logs, setLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLogLines, setSelectedLogLines] = useState<number[]>([]);
  const { toast } = useToast();

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/debug/logs');
      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch logs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch logs",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveSelectedLogs = async () => {
    if (selectedLogLines.length === 0) {
      toast({
        title: "Warning",
        description: "No log lines selected",
        variant: "warning",
      });
      return;
    }

    try {
      const selectedLogs = selectedLogLines.map(index => logs[index]);
      const response = await fetch('/api/debug/logs/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ logs: selectedLogs }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Logs saved to buglog.log",
        });
        setSelectedLogLines([]);
        // Remove saved logs from the current list
        setLogs(logs.filter((_, index) => !selectedLogLines.includes(index)));
      } else {
        toast({
          title: "Error",
          description: "Failed to save logs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save logs",
        variant: "destructive",
      });
    }
  };

  const clearLogs = async () => {
    try {
      const response = await fetch('/api/debug/logs/clear', {
        method: 'POST',
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Logs cleared",
        });
        setLogs([]);
        setSelectedLogLines([]);
      } else {
        toast({
          title: "Error",
          description: "Failed to clear logs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to clear logs",
        variant: "destructive",
      });
    }
  };

  const toggleLogSelection = (index: number) => {
    setSelectedLogLines(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index) 
        : [...prev, index]
    );
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Server Logs</h3>
        <div className="space-x-2">
          <Button onClick={fetchLogs} variant="outline" size="sm" disabled={isLoading}>
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
          <Button onClick={saveSelectedLogs} variant="outline" size="sm" disabled={selectedLogLines.length === 0}>
            Save Selected
          </Button>
          <Button onClick={clearLogs} variant="destructive" size="sm">
            Clear Logs
          </Button>
        </div>
      </div>
      
      <div className="border rounded-md max-h-96 overflow-y-auto bg-black text-white font-mono text-sm p-4">
        {logs.length === 0 ? (
          <p className="text-gray-400">No logs found</p>
        ) : (
          logs.map((log, index) => (
            <div 
              key={index} 
              className={`py-1 cursor-pointer hover:bg-gray-800 ${
                selectedLogLines.includes(index) ? 'bg-gray-700' : ''
              }`}
              onClick={() => toggleLogSelection(index)}
            >
              <span className="text-gray-400 mr-2">[{index}]</span>
              {log}
            </div>
          ))
        )}
      </div>
      
      {selectedLogLines.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {selectedLogLines.length} log line(s) selected
        </p>
      )}
    </div>
  );
};

// BugLog viewer component
const BugLogViewer = () => {
  const [bugLogs, setBugLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchBugLogs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/debug/buglogs');
      if (response.ok) {
        const data = await response.json();
        setBugLogs(data.logs);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch bug logs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch bug logs",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const clearBugLogs = async () => {
    try {
      const response = await fetch('/api/debug/buglogs/clear', {
        method: 'POST',
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Bug logs cleared",
        });
        setBugLogs([]);
      } else {
        toast({
          title: "Error",
          description: "Failed to clear bug logs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to clear bug logs",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchBugLogs();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Bug Logs</h3>
        <div className="space-x-2">
          <Button onClick={fetchBugLogs} variant="outline" size="sm" disabled={isLoading}>
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
          <Button onClick={clearBugLogs} variant="destructive" size="sm">
            Clear Bug Logs
          </Button>
        </div>
      </div>
      
      <div className="border rounded-md max-h-96 overflow-y-auto bg-black text-white font-mono text-sm p-4">
        {bugLogs.length === 0 ? (
          <p className="text-gray-400">No bug logs found</p>
        ) : (
          bugLogs.map((log, index) => (
            <div key={index} className="py-1">
              <span className="text-gray-400 mr-2">[{index}]</span>
              {log}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default function DebugPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  if (!isAuthenticated) {
    return <SimpleAuth onLogin={setIsAuthenticated} />;
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <h2 className="text-2xl font-bold">Debug Console</h2>
      
      <ServerStatus />
      
      <Tabs defaultValue="logs">
        <TabsList>
          <TabsTrigger value="logs">Server Logs</TabsTrigger>
          <TabsTrigger value="buglogs">Bug Logs</TabsTrigger>
        </TabsList>
        <TabsContent value="logs">
          <Card>
            <CardContent className="pt-6">
              <LogViewer />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="buglogs">
          <Card>
            <CardContent className="pt-6">
              <BugLogViewer />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
