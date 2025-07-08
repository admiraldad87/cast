import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertCircle, CheckCircle, ExternalLink, RefreshCw, Activity } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface LinkCheckResult {
  url: string;
  description: string;
  status: number;
  statusText: string;
  timestamp: string;
  redirectTo?: string;
  error?: string;
}

interface LinkCheckReport {
  summary: {
    total: number;
    working: number;
    broken: number;
    redirects: number;
    errors: number;
  };
  details: {
    working: LinkCheckResult[];
    broken: LinkCheckResult[];
    redirects: LinkCheckResult[];
    errors: LinkCheckResult[];
  };
  recommendations: Array<{
    type: string;
    priority: string;
    message: string;
  }>;
  timestamp: string;
}

export default function LinkChecker() {
  const [isRunning, setIsRunning] = useState(false);
  const [report, setReport] = useState<LinkCheckReport | null>(null);
  const [output, setOutput] = useState<string>('');
  const { toast } = useToast();

  const runLinkChecker = async () => {
    setIsRunning(true);
    setOutput('');
    setReport(null);

    try {
      const response = await fetch('/api/admin/link-checker/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              
              if (data.type === 'progress') {
                setOutput(prev => prev + data.data);
              } else if (data.type === 'complete') {
                if (data.report) {
                  setReport(data.report);
                }
                setOutput(prev => prev + '\n✅ Link check completed!');
              } else if (data.type === 'error') {
                setOutput(prev => prev + '\n❌ Error: ' + data.message);
              }
            } catch (parseError) {
              console.error('Failed to parse progress data:', parseError);
            }
          }
        }
      }

      toast({
        title: 'Link Check Complete',
        description: 'All links have been checked successfully'
      });

    } catch (error) {
      console.error('Link checker error:', error);
      setOutput(prev => prev + '\n❌ Failed to run link checker: ' + (error as Error).message);
      toast({
        title: 'Link Check Failed',
        description: 'There was an error running the link checker',
        variant: 'destructive'
      });
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'bg-green-500';
    if (status >= 300 && status < 400) return 'bg-yellow-500';
    if (status >= 400 && status < 500) return 'bg-red-500';
    return 'bg-gray-500';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Link Checker
          </CardTitle>
          <CardDescription>
            Scan all routes, API endpoints, and navigation links for broken links and 404 errors
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={runLinkChecker} 
            disabled={isRunning}
            className="mb-4"
          >
            {isRunning ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Running Link Check...
              </>
            ) : (
              <>
                <Activity className="mr-2 h-4 w-4" />
                Run Link Check
              </>
            )}
          </Button>

          {output && (
            <div className="mb-4">
              <h3 className="text-sm font-medium mb-2">Console Output:</h3>
              <ScrollArea className="h-48 w-full border rounded-md p-3">
                <pre className="text-xs whitespace-pre-wrap font-mono">
                  {output}
                </pre>
              </ScrollArea>
            </div>
          )}
        </CardContent>
      </Card>

      {report && (
        <Card>
          <CardHeader>
            <CardTitle>Link Check Results</CardTitle>
            <CardDescription>
              Last run: {new Date(report.timestamp).toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{report.summary.total}</div>
                <div className="text-xs text-muted-foreground">Total Links</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{report.summary.working}</div>
                <div className="text-xs text-muted-foreground">Working</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{report.summary.broken}</div>
                <div className="text-xs text-muted-foreground">Broken</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{report.summary.redirects}</div>
                <div className="text-xs text-muted-foreground">Redirects</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{report.summary.errors}</div>
                <div className="text-xs text-muted-foreground">Errors</div>
              </div>
            </div>

            {/* Recommendations */}
            {report.recommendations.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-3">Recommendations</h3>
                <div className="space-y-2">
                  {report.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 mt-0.5 text-yellow-600" />
                      <div className="flex-1">
                        <Badge variant={getPriorityColor(rec.priority)} className="mb-1">
                          {rec.priority.toUpperCase()}
                        </Badge>
                        <p className="text-sm">{rec.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Detailed Results */}
            <Tabs defaultValue="broken" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="broken" className="relative">
                  Broken Links
                  {report.summary.broken > 0 && (
                    <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 text-xs">
                      {report.summary.broken}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="errors">
                  Errors
                  {report.summary.errors > 0 && (
                    <Badge variant="secondary" className="ml-2 h-5 w-5 p-0 text-xs">
                      {report.summary.errors}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="redirects">
                  Redirects
                  {report.summary.redirects > 0 && (
                    <Badge variant="outline" className="ml-2 h-5 w-5 p-0 text-xs">
                      {report.summary.redirects}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="working">
                  Working
                  <Badge variant="outline" className="ml-2 h-5 w-5 p-0 text-xs">
                    {report.summary.working}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="broken" className="space-y-2">
                {report.details.broken.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
                    No broken links found!
                  </div>
                ) : (
                  <ScrollArea className="h-64">
                    {report.details.broken.map((link, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg mb-2">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{link.description}</div>
                          <div className="text-xs text-muted-foreground flex items-center gap-2">
                            <span>{link.url}</span>
                            <a href={link.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                        <Badge variant="destructive">
                          {link.status} {link.statusText}
                        </Badge>
                      </div>
                    ))}
                  </ScrollArea>
                )}
              </TabsContent>

              <TabsContent value="errors" className="space-y-2">
                <ScrollArea className="h-64">
                  {report.details.errors.map((link, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{link.description}</div>
                        <div className="text-xs text-muted-foreground">{link.url}</div>
                        {link.error && (
                          <div className="text-xs text-red-600 mt-1">{link.error}</div>
                        )}
                      </div>
                      <Badge variant="secondary">
                        {link.status || 'ERROR'}
                      </Badge>
                    </div>
                  ))}
                </ScrollArea>
              </TabsContent>

              <TabsContent value="redirects" className="space-y-2">
                <ScrollArea className="h-64">
                  {report.details.redirects.map((link, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{link.description}</div>
                        <div className="text-xs text-muted-foreground">{link.url}</div>
                        {link.redirectTo && (
                          <div className="text-xs text-blue-600 mt-1">→ {link.redirectTo}</div>
                        )}
                      </div>
                      <Badge variant="outline">
                        {link.status} {link.statusText}
                      </Badge>
                    </div>
                  ))}
                </ScrollArea>
              </TabsContent>

              <TabsContent value="working" className="space-y-2">
                <ScrollArea className="h-64">
                  {report.details.working.slice(0, 50).map((link, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{link.description}</div>
                        <div className="text-xs text-muted-foreground">{link.url}</div>
                      </div>
                      <Badge variant="outline" className="border-green-500 text-green-600">
                        {link.status} OK
                      </Badge>
                    </div>
                  ))}
                  {report.details.working.length > 50 && (
                    <div className="text-center py-2 text-muted-foreground text-sm">
                      ... and {report.details.working.length - 50} more working links
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}