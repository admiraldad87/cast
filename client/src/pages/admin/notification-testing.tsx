import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TriangleAlert, CheckCircle, XCircle, RefreshCw, Send, MessageSquare, Mail } from "lucide-react";
import AdminLayout from "@/components/admin/layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

interface ServiceStatus {
  available: boolean;
  message: string;
  details?: string;
}

interface NotificationTestResponse {
  success: boolean;
  message: string;
  error?: string;
  details?: string;
}

const NotificationTesting = () => {
  // SMS testing state
  const [phoneNumber, setPhoneNumber] = useState("");
  const [smsMessage, setSmsMessage] = useState("This is a test SMS notification from CreekCast");
  const [smsTestResult, setSmsTestResult] = useState<null | NotificationTestResponse>(null);
  
  // Email testing state
  const [emailAddress, setEmailAddress] = useState("");
  const [emailSubject, setEmailSubject] = useState("Test Email Notification from CreekCast");
  const [emailMessage, setEmailMessage] = useState("This is a test email notification from CreekCast. If you received this message, email notifications are working correctly.");
  const [emailTestResult, setEmailTestResult] = useState<null | NotificationTestResponse>(null);
  
  // Service status
  const { 
    data: smsStatus, 
    isLoading: smsStatusLoading,
    refetch: refetchSmsStatus
  } = useQuery({
    queryKey: ['/api/notifications/sms-status'],
    enabled: false, // We'll manually trigger this when needed
    retry: 0
  });
  
  const { 
    data: emailStatus, 
    isLoading: emailStatusLoading,
    refetch: refetchEmailStatus
  } = useQuery({
    queryKey: ['/api/notifications/email-status'],
    enabled: false, // We'll manually trigger this when needed
    retry: 0
  });
  
  // SMS test mutation
  const smsTestMutation = useMutation({
    mutationFn: async (data: { phoneNumber: string; message: string }) => {
      const response = await fetch('/api/notifications/test-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSmsTestResult(data);
      if (data.success) {
        toast({
          title: "SMS Test Successful",
          description: `Test SMS sent to ${phoneNumber}`,
          variant: "default",
        });
      } else {
        toast({
          title: "SMS Test Failed",
          description: data.error || "An error occurred sending the test SMS",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      setSmsTestResult({
        success: false,
        message: "Failed to send test SMS",
        error: error.message || "Unknown error occurred"
      });
      toast({
        title: "SMS Test Failed",
        description: error.message || "An error occurred sending the test SMS",
        variant: "destructive",
      });
    }
  });
  
  // Email test mutation
  const emailTestMutation = useMutation({
    mutationFn: async (data: { email: string; subject: string; message: string }) => {
      const response = await fetch('/api/notifications/test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: (data) => {
      setEmailTestResult(data);
      if (data.success) {
        toast({
          title: "Email Test Successful",
          description: `Test email sent to ${emailAddress}`,
          variant: "default",
        });
      } else {
        toast({
          title: "Email Test Failed",
          description: data.error || "An error occurred sending the test email",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      setEmailTestResult({
        success: false,
        message: "Failed to send test email",
        error: error.message || "Unknown error occurred"
      });
      toast({
        title: "Email Test Failed",
        description: error.message || "An error occurred sending the test email",
        variant: "destructive",
      });
    }
  });
  
  // Handle SMS test submission
  const handleSmsTest = () => {
    if (!phoneNumber) {
      toast({
        title: "Missing Phone Number",
        description: "Please enter a phone number",
        variant: "destructive",
      });
      return;
    }
    
    setSmsTestResult(null);
    smsTestMutation.mutate({ 
      phoneNumber, 
      message: smsMessage || "This is a test SMS notification from CreekCast" 
    });
  };
  
  // Handle email test submission
  const handleEmailTest = () => {
    if (!emailAddress) {
      toast({
        title: "Missing Email Address",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }
    
    setEmailTestResult(null);
    emailTestMutation.mutate({ 
      email: emailAddress, 
      subject: emailSubject || "Test Email Notification from CreekCast",
      message: emailMessage || "This is a test email notification from CreekCast. If you received this message, email notifications are working correctly."
    });
  };
  
  // Render service status badge
  const renderServiceStatus = (status: any, isLoading = false) => {
    if (isLoading) {
      return (
        <Badge variant="outline" className="ml-2">
          <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
          Checking...
        </Badge>
      );
    }
    
    if (!status) {
      return (
        <Badge variant="outline" className="ml-2">
          <TriangleAlert className="w-3 h-3 mr-1" />
          Unknown
        </Badge>
      );
    }
    
    if (status.available) {
      return (
        <Badge variant="outline" className="ml-2 bg-green-100 text-green-800 border-green-200">
          <CheckCircle className="w-3 h-3 mr-1" />
          Available
        </Badge>
      );
    }
    
    return (
      <Badge variant="destructive" className="ml-2">
        <XCircle className="w-3 h-3 mr-1" />
        Unavailable
      </Badge>
    );
  };

  return (
    <AdminLayout>
      <div className="container py-10 relative">
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold tracking-tight">Notification Testing</h1>
          </div>
          
          <p className="text-muted-foreground">
            Test notification services by sending SMS and email messages
          </p>
          
          <Tabs defaultValue="sms" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="sms">
                <MessageSquare className="w-4 h-4 mr-2" />
                SMS Testing
              </TabsTrigger>
              <TabsTrigger value="email">
                <Mail className="w-4 h-4 mr-2" />
                Email Testing
              </TabsTrigger>
            </TabsList>
            
            {/* SMS Testing Tab */}
            <TabsContent value="sms" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    SMS Notification Testing
                    {renderServiceStatus(smsStatus, smsStatusLoading)}
                  </CardTitle>
                  <CardDescription>
                    Test SMS notification delivery by sending a test message to a phone number
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone-number">Phone Number</Label>
                    <Input
                      id="phone-number"
                      placeholder="+12025551234"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Enter a phone number in E.164 format (e.g., +12025551234)
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="sms-message">Message</Label>
                    <Textarea
                      id="sms-message"
                      placeholder="Enter your test message"
                      value={smsMessage}
                      onChange={(e) => setSmsMessage(e.target.value)}
                      rows={3}
                    />
                  </div>
                  
                  {smsTestResult && (
                    <Alert variant={smsTestResult.success ? "default" : "destructive"}>
                      <AlertTitle>
                        {smsTestResult.success ? (
                          <CheckCircle className="w-4 h-4 mr-2 inline" />
                        ) : (
                          <XCircle className="w-4 h-4 mr-2 inline" />
                        )}
                        {smsTestResult.success ? "Success" : "Error"}
                      </AlertTitle>
                      <AlertDescription>
                        {smsTestResult.message}
                        {smsTestResult.error && (
                          <div className="mt-2 text-sm">
                            <strong>Error:</strong> {smsTestResult.error}
                          </div>
                        )}
                        {smsTestResult.details && (
                          <div className="mt-2 text-sm">
                            <strong>Details:</strong> {smsTestResult.details}
                          </div>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      refetchSmsStatus();
                      setSmsTestResult(null);
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Check Status
                  </Button>
                  <Button 
                    onClick={handleSmsTest}
                    disabled={smsTestMutation.isPending || !phoneNumber}
                  >
                    {smsTestMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send Test SMS
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
            
            {/* Email Testing Tab */}
            <TabsContent value="email" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Email Notification Testing
                    {renderServiceStatus(emailStatus, emailStatusLoading)}
                  </CardTitle>
                  <CardDescription>
                    Test email notification delivery by sending a test message to an email address
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-address">Email Address</Label>
                    <Input
                      id="email-address"
                      placeholder="user@example.com"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      type="email"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email-subject">Subject</Label>
                    <Input
                      id="email-subject"
                      placeholder="Enter email subject"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email-message">Message</Label>
                    <Textarea
                      id="email-message"
                      placeholder="Enter your test message"
                      value={emailMessage}
                      onChange={(e) => setEmailMessage(e.target.value)}
                      rows={5}
                    />
                  </div>
                  
                  {emailTestResult && (
                    <Alert variant={emailTestResult.success ? "default" : "destructive"}>
                      <AlertTitle>
                        {emailTestResult.success ? (
                          <CheckCircle className="w-4 h-4 mr-2 inline" />
                        ) : (
                          <XCircle className="w-4 h-4 mr-2 inline" />
                        )}
                        {emailTestResult.success ? "Success" : "Error"}
                      </AlertTitle>
                      <AlertDescription>
                        {emailTestResult.message}
                        {emailTestResult.error && (
                          <div className="mt-2 text-sm">
                            <strong>Error:</strong> {emailTestResult.error}
                          </div>
                        )}
                        {emailTestResult.details && (
                          <div className="mt-2 text-sm">
                            <strong>Details:</strong> {emailTestResult.details}
                          </div>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      refetchEmailStatus();
                      setEmailTestResult(null);
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Check Status
                  </Button>
                  <Button 
                    onClick={handleEmailTest}
                    disabled={emailTestMutation.isPending || !emailAddress}
                  >
                    {emailTestMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send Test Email
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AdminLayout>
  );
};

export default NotificationTesting;