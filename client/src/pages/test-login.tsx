import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function TestLoginPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const { toast } = useToast();

  const testLogin = async () => {
    setLoading(true);
    setResult(null);
    
    try {
      console.log('Testing login with:', { username, password: '***' });
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      console.log('Login response:', data);

      if (response.ok && data.token) {
        localStorage.setItem('auth_token', data.token);
        setResult({ success: true, data });
        toast({
          title: 'Login successful!',
          description: 'Token has been stored in localStorage.',
        });
      } else {
        setResult({ success: false, error: data.message || 'Login failed' });
        toast({
          title: 'Login failed',
          description: data.message || 'Please check your credentials.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setResult({ success: false, error: error?.message || 'Unknown error' });
      toast({
        title: 'Login error',
        description: error?.message || 'Unknown error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const testAuthenticatedRequest = async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      toast({
        title: 'No token',
        description: 'Please login first.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const response = await fetch('/api/user', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      const data = await response.json();
      console.log('User data:', data);
      
      toast({
        title: response.ok ? 'Authentication works!' : 'Authentication failed',
        description: response.ok ? `Logged in as: ${data.username}` : data.message,
        variant: response.ok ? 'default' : 'destructive',
      });
    } catch (error: any) {
      console.error('Auth test error:', error);
      toast({
        title: 'Auth test failed',
        description: error?.message || 'Unknown error occurred',
        variant: 'destructive',
      });
    }
  };

  const clearToken = () => {
    localStorage.removeItem('auth_token');
    setResult(null);
    toast({
      title: 'Token cleared',
      description: 'Authentication token has been removed.',
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Authentication Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={testLogin} disabled={loading} className="flex-1">
              {loading ? 'Logging in...' : 'Test Login'}
            </Button>
            <Button variant="outline" onClick={testAuthenticatedRequest}>
              Test Auth
            </Button>
            <Button variant="outline" onClick={clearToken}>
              Clear Token
            </Button>
          </div>

          {result && (
            <div className="mt-4 p-4 rounded-md bg-muted">
              <pre className="text-sm overflow-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}

          <div className="text-sm text-muted-foreground">
            <p><strong>Current token:</strong> {localStorage.getItem('auth_token') ? 'Present' : 'None'}</p>
            <p className="mt-2">This page tests the authentication flow and token storage.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}