import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TriangleAlert, CheckCircle, XCircle, RefreshCw, Send } from "lucide-react";
import AdminLayout from "@/components/admin/layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface ConfigStatus {
  sendgridConfigured: boolean;
  apiKeyExists: boolean;
  apiKeyValid: boolean;
  fromEmailExists: boolean;
  environment: string;
  fromEmail: string;
  redactedKey: string;
}

interface ApiStatus {
  success: boolean;
  status: string;
  statusCode?: string | number;
  message?: string;
  details?: any;
}

interface TestEmailResponse {
  success: boolean;
  message: string;
}

const EmailDiagnostics = () => {
  const [testEmail, setTestEmail] = useState("");
  const [testResult, setTestResult] = useState<null | { success: boolean; message?: string; error?: string }>(null);
  
  const { 
    data: configStatus, 
    error: configError, 
    isLoading: configLoading,
    refetch: refetchConfig
  } = useQuery<ConfigStatus>({
    queryKey: ['/api/email-diagnostics/check-sendgrid'],
    retry: 1
  });
  
  const { 
    data: apiStatus, 
    error: apiError, 
    isLoading: apiLoading,
    refetch: refetchApiStatus
  } = useQuery<ApiStatus>({
    queryKey: ['/api/email-diagnostics/sendgrid-status'],
    retry: 1
  });
  
  const sendTestEmail = useMutation({
    mutationFn: async (email: string) => {
      return apiRequest('/api/email-diagnostics/send-test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });
    },
    onSuccess: (data) => {
      setTestResult({ 
        success: true, 
        message: data.message || 'Test email sent successfully'
      });
    },
    onError: (error: any) => {
      setTestResult({ 
        success: false, 
        error: error?.message || 'Failed to send test email'
      });
    }
  });
  
  const handleSendTestEmail = () => {
    if (!testEmail || !testEmail.includes('@')) {
      setTestResult({
        success: false,
        error: 'Please enter a valid email address'
      });
      return;
    }
    
    setTestResult(null);
    sendTestEmail.mutate(testEmail);
  };
  
  const renderStatusBadge = (status: boolean) => {
    return status ? (
      <Badge className="bg-green-600 hover:bg-green-700">
        <CheckCircle className="h-4 w-4 mr-1" /> Working
      </Badge>
    ) : (
      <Badge className="bg-red-600 hover:bg-red-700">
        <XCircle className="h-4 w-4 mr-1" /> Not Working
      </Badge>
    );
  };
  
  return (
    <AdminLayout title="Email Diagnostics">
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <CardTitle>Email System Diagnostics</CardTitle>
            <CardDescription>
              Troubleshoot and test email functionality across the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="configuration">
              <TabsList>
                <TabsTrigger value="configuration">Configuration</TabsTrigger>
                <TabsTrigger value="test-email">Send Test Email</TabsTrigger>
                <TabsTrigger value="api-status">API Status</TabsTrigger>
              </TabsList>
              
              <TabsContent value="configuration">
                <div className="my-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium">SendGrid Configuration</h3>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => refetchConfig()}
                      disabled={configLoading}
                    >
                      <RefreshCw className={`h-4 w-4 mr-1 ${configLoading ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                  </div>
                  
                  {configError ? (
                    <Alert variant="destructive">
                      <TriangleAlert className="h-4 w-4" />
                      <AlertTitle>Error fetching configuration</AlertTitle>
                      <AlertDescription>
                        {configError instanceof Error ? configError.message : 'Failed to check configuration'}
                      </AlertDescription>
                    </Alert>
                  ) : configLoading ? (
                    <div className="flex justify-center items-center py-6">
                      <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                      <span>Loading configuration...</span>
                    </div>
                  ) : configStatus ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">SendGrid Configured</div>
                        <div className="col-span-2">
                          {renderStatusBadge(configStatus.sendgridConfigured)}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">API Key Available</div>
                        <div className="col-span-2">
                          {renderStatusBadge(configStatus.apiKeyExists)}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">API Key Valid</div>
                        <div className="col-span-2">
                          {renderStatusBadge(configStatus.apiKeyValid)}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">From Email Available</div>
                        <div className="col-span-2">
                          {renderStatusBadge(configStatus.fromEmailExists)}
                        </div>
                      </div>
                      
                      <Separator className="my-4" />
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">Environment</div>
                        <div className="col-span-2">
                          <Badge variant="outline">
                            {configStatus.environment || 'unknown'}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">From Email</div>
                        <div className="col-span-2">
                          <code>{configStatus.fromEmail}</code>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">API Key</div>
                        <div className="col-span-2">
                          <code>{configStatus.redactedKey}</code>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <TriangleAlert className="h-4 w-4" />
                      <AlertTitle>No configuration data</AlertTitle>
                      <AlertDescription>
                        No configuration data was returned. Please try refreshing.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="test-email">
                <div className="my-4 space-y-6">
                  <div>
                    <Label htmlFor="test-email">Recipient Email Address</Label>
                    <div className="flex mt-1">
                      <Input
                        id="test-email"
                        placeholder="Enter email address"
                        value={testEmail}
                        onChange={(e) => setTestEmail(e.target.value)}
                        className="flex-1 mr-2"
                      />
                      <Button
                        onClick={handleSendTestEmail}
                        disabled={sendTestEmail.isPending}
                      >
                        {sendTestEmail.isPending ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-1" />
                            Send Test
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  {testResult && (
                    <Alert variant={testResult.success ? "default" : "destructive"}>
                      {testResult.success ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <TriangleAlert className="h-4 w-4" />
                      )}
                      <AlertTitle>
                        {testResult.success ? "Success" : "Error"}
                      </AlertTitle>
                      <AlertDescription>
                        {testResult.success 
                          ? testResult.message 
                          : testResult.error || "Unknown error"
                        }
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  <div className="pt-4">
                    <Alert>
                      <TriangleAlert className="h-4 w-4" />
                      <AlertTitle>Test Email Information</AlertTitle>
                      <AlertDescription>
                        This will send a test email to verify that the email delivery system is working.
                        The email will come from the configured sender email address.
                        Check your spam folder if you don't see the email in your inbox.
                      </AlertDescription>
                    </Alert>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="api-status">
                <div className="my-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium">SendGrid API Status</h3>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => refetchApiStatus()}
                      disabled={apiLoading}
                    >
                      <RefreshCw className={`h-4 w-4 mr-1 ${apiLoading ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                  </div>
                  
                  {apiError ? (
                    <Alert variant="destructive">
                      <TriangleAlert className="h-4 w-4" />
                      <AlertTitle>Error checking API status</AlertTitle>
                      <AlertDescription>
                        {apiError instanceof Error ? apiError.message : 'Failed to check API status'}
                      </AlertDescription>
                    </Alert>
                  ) : apiLoading ? (
                    <div className="flex justify-center items-center py-6">
                      <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                      <span>Checking API status...</span>
                    </div>
                  ) : apiStatus ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">SendGrid API</div>
                        <div className="col-span-2">
                          {renderStatusBadge(apiStatus.success)}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 font-medium">Status</div>
                        <div className="col-span-2">
                          <Badge variant={apiStatus.status === 'online' ? 'default' : 'destructive'}>
                            {apiStatus.status}
                          </Badge>
                        </div>
                      </div>
                      
                      {apiStatus.statusCode && (
                        <div className="grid grid-cols-3 gap-4">
                          <div className="col-span-1 font-medium">Status Code</div>
                          <div className="col-span-2">
                            <code>{apiStatus.statusCode}</code>
                          </div>
                        </div>
                      )}
                      
                      {apiStatus.message && (
                        <div className="grid grid-cols-3 gap-4">
                          <div className="col-span-1 font-medium">Message</div>
                          <div className="col-span-2">
                            {apiStatus.message}
                          </div>
                        </div>
                      )}
                      
                      {apiStatus.details && (
                        <div className="grid grid-cols-3 gap-4">
                          <div className="col-span-1 font-medium">Details</div>
                          <div className="col-span-2">
                            <pre className="bg-slate-100 dark:bg-slate-800 p-2 rounded text-xs overflow-auto">
                              {JSON.stringify(apiStatus.details, null, 2)}
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Alert>
                      <TriangleAlert className="h-4 w-4" />
                      <AlertTitle>No API status data</AlertTitle>
                      <AlertDescription>
                        No API status data was returned. Please try refreshing.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter className="flex flex-col items-start">
            <div className="text-sm text-muted-foreground">
              <strong>Note:</strong> These diagnostic tools are only available to administrators.
              If emails are not being delivered, check the configuration settings, API key validity,
              and sending domain verification status in your SendGrid account.
            </div>
          </CardFooter>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default EmailDiagnostics;