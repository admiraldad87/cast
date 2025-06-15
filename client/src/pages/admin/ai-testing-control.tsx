import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertTriangle, CheckCircle, XCircle, Play, Target, Zap, MessageSquare, Clock, RefreshCw } from 'lucide-react';

interface TestResult {
  id: string;
  testType: string;
  instructions: string;
  timestamp: string;
  status: 'running' | 'completed' | 'failed';
  results?: {
    bugs: Array<{
      id: string;
      type: string;
      severity: 'critical' | 'high' | 'medium' | 'low';
      description: string;
      location: string;
    }>;
    summary: {
      passed: number;
      failed: number;
      total: number;
    };
    recommendations: string[];
  };
}

export default function AITestingControl() {
  const [testType, setTestType] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [lastResults, setLastResults] = useState<any>(null);

  const predefinedTests = [
    {
      value: 'cast_creation',
      label: 'Cast Creation & Submission',
      instructions: 'Test the complete cast creation flow including image upload, description, location selection, and validation. Check for bugs in form handling, file upload, and database storage.'
    },
    {
      value: 'creator_following',
      label: 'Creator Following & Social Features',
      instructions: 'Test creator profile viewing, following/unfollowing functionality, creator content display, and social interactions. Verify notification systems and user engagement features.'
    },
    {
      value: 'tournament_management',
      label: 'Tournament Creation & Management',
      instructions: 'Test tournament creation, editing, participant management, payment processing, and tournament rules enforcement. Check admin controls and user participation flows.'
    },
    {
      value: 'payment_systems',
      label: 'Payment Processing (All Methods)',
      instructions: 'Test BASS Coins, PayPal, and Stripe payment flows. Verify transaction processing, error handling, refunds, and balance updates across all payment methods.'
    },
    {
      value: 'creek_explorer',
      label: 'Creek Explorer & Data',
      instructions: 'Test creek search, filtering, favorites, real-time data display, and creek details. Verify USGS data integration and location-based features.'
    },
    {
      value: 'admin_panels',
      label: 'Admin Controls & Management',
      instructions: 'Test all admin interfaces, user management, content moderation, system settings, and administrative workflows. Check permissions and security controls.'
    },
    {
      value: 'mobile_responsive',
      label: 'Mobile & Responsive Design',
      instructions: 'Test the platform on mobile devices and tablets. Check responsive layouts, touch interactions, navigation, and mobile-specific features.'
    },
    {
      value: 'authentication',
      label: 'User Authentication & Security',
      instructions: 'Test login, registration, password reset, session management, and security features. Verify user roles and permission systems.'
    }
  ];

  const runManualTest = async () => {
    if (!testType || !customInstructions) {
      alert('Please select a test type and provide instructions');
      return;
    }

    const newTest: TestResult = {
      id: `test-${Date.now()}`,
      testType,
      instructions: customInstructions,
      timestamp: new Date().toISOString(),
      status: 'running'
    };

    setTestResults(prev => [newTest, ...prev]);
    setIsRunning(true);

    try {
      const response = await fetch('/admin/api/manual-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testType,
          instructions: customInstructions
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        setLastResults(result);
        
        // Update the test result
        setTestResults(prev => prev.map(test => 
          test.id === newTest.id 
            ? { ...test, status: 'completed', results: result }
            : test
        ));
      } else {
        setTestResults(prev => prev.map(test => 
          test.id === newTest.id 
            ? { ...test, status: 'failed' }
            : test
        ));
      }
    } catch (error) {
      console.error('Error running manual test:', error);
      setTestResults(prev => prev.map(test => 
        test.id === newTest.id 
          ? { ...test, status: 'failed' }
          : test
      ));
    } finally {
      setIsRunning(false);
    }
  };

  const runFullAudit = async () => {
    setIsRunning(true);
    try {
      const response = await fetch('/admin/api/execute', {
        method: 'POST'
      });
      
      if (response.ok) {
        // Poll for results
        setTimeout(() => {
          window.location.reload();
        }, 5000);
      }
    } catch (error) {
      console.error('Error running full audit:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const handlePredefinedTest = (testValue: string) => {
    const test = predefinedTests.find(t => t.value === testValue);
    if (test) {
      setTestType(testValue);
      setCustomInstructions(test.instructions);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-500" />;
      default: return null;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">AI Testing Control Center</h1>
          <p className="text-muted-foreground">Direct the AI to test specific features and get real bug reports</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={runFullAudit} 
            disabled={isRunning}
            className="flex items-center gap-2"
          >
            {isRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            Full Platform Audit
          </Button>
        </div>
      </div>

      <Tabs defaultValue="manual" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="manual">Manual Testing</TabsTrigger>
          <TabsTrigger value="results">Test Results</TabsTrigger>
          <TabsTrigger value="insights">Live Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Direct AI Testing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quick Test Templates</Label>
                  <Select onValueChange={handlePredefinedTest}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a predefined test..." />
                    </SelectTrigger>
                    <SelectContent>
                      {predefinedTests.map(test => (
                        <SelectItem key={test.value} value={test.value}>
                          {test.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Test Type</Label>
                  <Input
                    value={testType}
                    onChange={(e) => setTestType(e.target.value)}
                    placeholder="e.g., cast_creation, payment_flow"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Custom Test Instructions</Label>
                <Textarea
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="Describe exactly what you want the AI to test. Be specific about features, user flows, and edge cases to check..."
                  rows={4}
                />
              </div>

              <Button 
                onClick={runManualTest} 
                disabled={isRunning || !testType || !customInstructions}
                className="w-full flex items-center gap-2"
              >
                {isRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {isRunning ? 'Running Test...' : 'Run AI Test'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results" className="space-y-6">
          <div className="space-y-4">
            {testResults.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-muted-foreground">
                  No test results yet. Run a manual test to see results here.
                </CardContent>
              </Card>
            ) : (
              testResults.map(test => (
                <Card key={test.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        {getStatusIcon(test.status)}
                        {test.testType.replace('_', ' ').toUpperCase()}
                      </CardTitle>
                      <Badge variant="outline">
                        {new Date(test.timestamp).toLocaleString()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">{test.instructions}</p>
                    
                    {test.results && (
                      <div className="space-y-4">
                        <div className="flex gap-4 text-sm">
                          <span className="flex items-center gap-1">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            {test.results.summary.passed} Passed
                          </span>
                          <span className="flex items-center gap-1">
                            <XCircle className="h-4 w-4 text-red-500" />
                            {test.results.summary.failed} Failed
                          </span>
                          <span>Total: {test.results.summary.total}</span>
                        </div>

                        {test.results.bugs.length > 0 && (
                          <div>
                            <h4 className="font-semibold mb-2">Bugs Found:</h4>
                            <div className="space-y-2">
                              {test.results.bugs.map(bug => (
                                <div key={bug.id} className="flex items-start gap-2 p-2 bg-muted rounded">
                                  <Badge className={getSeverityColor(bug.severity) + ' text-white'}>
                                    {bug.severity}
                                  </Badge>
                                  <div className="flex-1">
                                    <p className="font-medium">{bug.type}</p>
                                    <p className="text-sm text-muted-foreground">{bug.description}</p>
                                    <p className="text-xs text-muted-foreground">Location: {bug.location}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {test.results.recommendations.length > 0 && (
                          <div>
                            <h4 className="font-semibold mb-2">Recommendations:</h4>
                            <ul className="list-disc list-inside space-y-1 text-sm">
                              {test.results.recommendations.map((rec, idx) => (
                                <li key={idx}>{rec}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Recent Findings
                </CardTitle>
              </CardHeader>
              <CardContent>
                {lastResults ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Tests Passed:</span>
                      <span className="text-green-600">{lastResults.testResults?.passed || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tests Failed:</span>
                      <span className="text-red-600">{lastResults.testResults?.failed || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Critical Issues:</span>
                      <span className="text-red-600">{lastResults.bugSummary?.critical || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>High Priority:</span>
                      <span className="text-orange-600">{lastResults.bugSummary?.high || 0}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No recent test data available</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Good News</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    Core creek data system working
                  </div>
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    Cast display and viewing functional
                  </div>
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    User interface responsive
                  </div>
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    Database connections stable
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Priority Issues Found
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="p-3 border-l-4 border-red-500 bg-red-50">
                  <h4 className="font-semibold text-red-700">Critical: Authentication System</h4>
                  <p className="text-sm text-red-600">Login endpoint not returning proper tokens - blocks user access</p>
                </div>
                <div className="p-3 border-l-4 border-orange-500 bg-orange-50">
                  <h4 className="font-semibold text-orange-700">High: Tournament Access</h4>
                  <p className="text-sm text-orange-600">Admin controls blocking legitimate tournament operations</p>
                </div>
                <div className="p-3 border-l-4 border-orange-500 bg-orange-50">
                  <h4 className="font-semibold text-orange-700">High: Payment Endpoints</h4>
                  <p className="text-sm text-orange-600">BASS Coins and transaction endpoints returning 404/401 errors</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}