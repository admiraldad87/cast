import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

// Define key API endpoints to test
const API_ENDPOINTS = [
  { name: 'User Profile', path: '/api/user', method: 'GET' },
  { name: 'Site Settings', path: '/api/admin/site-settings', method: 'GET' },
  { name: 'Menu Items', path: '/api/menu?type=admin', method: 'GET' },
  { name: 'Creators', path: '/api/creators', method: 'GET' },
  { name: 'Merchandise Sources', path: '/api/admin/merchandise-sources', method: 'GET' },
  { name: 'SEO Settings', path: '/api/seo', method: 'GET' },
  { name: 'Lazy Load Settings', path: '/api/lazy-load-settings', method: 'GET' },
  { name: 'Site Notifications', path: '/api/admin/site-notifications', method: 'GET' },
  { name: 'Featured Casts', path: '/api/admin/featured-casts', method: 'GET' },
  { name: 'Themes', path: '/api/themes', method: 'GET' }
];

interface ApiTestResult {
  endpoint: string;
  status: number;
  success: boolean;
  data?: any;
  error?: string;
  timeTaken: number;
}

export default function ApiTesterPage() {
  const [results, setResults] = useState<ApiTestResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [customEndpoint, setCustomEndpoint] = useState('');
  const [customMethod, setCustomMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [customBody, setCustomBody] = useState('');

  const testEndpoint = async (endpoint: string, method: string, body?: string) => {
    const startTime = performance.now();
    try {
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json'
        }
      };

      if (body && (method === 'POST' || method === 'PUT')) {
        try {
          options.body = body;
        } catch (e) {
          return {
            endpoint,
            status: 0,
            success: false,
            error: 'Invalid JSON in request body',
            timeTaken: performance.now() - startTime
          };
        }
      }

      const response = await fetch(endpoint, options);
      const data = await response.json().catch(() => null);
      
      return {
        endpoint,
        status: response.status,
        success: response.ok,
        data: data,
        timeTaken: performance.now() - startTime
      };
    } catch (error) {
      return {
        endpoint,
        status: 0,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timeTaken: performance.now() - startTime
      };
    }
  };

  const runAllTests = async () => {
    setIsLoading(true);
    const testResults = [];
    
    for (const endpoint of API_ENDPOINTS) {
      const result = await testEndpoint(endpoint.path, endpoint.method);
      testResults.push(result);
    }
    
    setResults(testResults);
    setIsLoading(false);
  };

  const runCustomTest = async () => {
    if (!customEndpoint) return;
    
    setIsLoading(true);
    const result = await testEndpoint(customEndpoint, customMethod, customBody);
    setResults(prev => [result, ...prev]);
    setIsLoading(false);
  };

  useEffect(() => {
    // You can automatically run tests on load if needed
    // runAllTests();
  }, []);

  return (
    <div className="min-h-screen bg-background p-6">
      <Helmet>
        <title>API Endpoint Tester</title>
      </Helmet>
      
      <div className="container mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-2">API Endpoint Tester</h1>
          <p className="text-muted-foreground mb-4">
            Test API endpoints to identify 500 errors and other issues
          </p>
          
          <Button 
            onClick={runAllTests} 
            disabled={isLoading}
            className="mb-4"
          >
            {isLoading ? 'Testing...' : 'Test All Endpoints'}
          </Button>
        </header>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Custom Endpoint Test</CardTitle>
            <CardDescription>
              Test any API endpoint with custom parameters
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-4">
                <div className="flex-grow">
                  <Input
                    placeholder="API Endpoint (e.g., /api/custom)"
                    value={customEndpoint}
                    onChange={(e) => setCustomEndpoint(e.target.value)}
                  />
                </div>
                <div>
                  <select 
                    className="h-10 px-3 py-2 rounded-md border border-input bg-background"
                    value={customMethod}
                    onChange={(e) => setCustomMethod(e.target.value as any)}
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>
                <Button 
                  onClick={runCustomTest} 
                  disabled={isLoading || !customEndpoint}
                >
                  Test
                </Button>
              </div>
              
              {(customMethod === 'POST' || customMethod === 'PUT') && (
                <div>
                  <textarea
                    placeholder="Request body (JSON)"
                    className="w-full h-32 p-2 rounded-md border border-input bg-background"
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        <div className="space-y-4">
          {results.map((result, index) => (
            <Card key={index} className={result.success ? 'border-green-200' : 'border-red-200'}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">{result.endpoint}</CardTitle>
                  <Badge variant={result.success ? 'outline' : 'destructive'}>
                    {result.status} {result.success ? 'Success' : 'Error'}
                  </Badge>
                </div>
                <CardDescription>
                  Time: {result.timeTaken.toFixed(2)}ms
                </CardDescription>
              </CardHeader>
              <CardContent>
                {result.error ? (
                  <div className="text-red-500 text-sm overflow-auto max-h-32">
                    <strong>Error:</strong> {result.error}
                  </div>
                ) : (
                  <div className="overflow-auto max-h-60">
                    <pre className="text-xs p-2 bg-muted rounded">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          
          {results.length === 0 && !isLoading && (
            <div className="text-center p-8 bg-muted rounded-md">
              <p>No tests run yet. Click "Test All Endpoints" to begin.</p>
            </div>
          )}
          
          {isLoading && (
            <div className="text-center p-8">
              <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent mx-auto"></div>
              <p className="mt-4">Testing endpoints...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}