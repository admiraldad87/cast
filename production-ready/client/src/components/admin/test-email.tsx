import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { apiRequest } from '@/lib/queryClient';

export const TestEmailComponent = () => {
  const { user } = useUser();
  const { toast } = useToast();
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleSendTestEmail = async () => {
    if (!user?.isAdmin) {
      toast({
        title: 'Unauthorized',
        description: 'You need administrator access to send test emails.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSending(true);
      setResult(null);
      
      const response = await apiRequest('/api/auth/test-email', {
        method: 'POST',
      });
      
      if (response.success) {
        toast({
          title: 'Email Sent',
          description: 'Test email was sent successfully.',
          variant: 'default',
        });
        setResult('Email sent successfully to fishnrepeat@gmail.com');
      } else {
        toast({
          title: 'Email Error',
          description: response.message || 'Failed to send test email.',
          variant: 'destructive',
        });
        setResult(`Error: ${response.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error sending test email:', error);
      toast({
        title: 'Server Error',
        description: 'An error occurred while trying to send the test email.',
        variant: 'destructive',
      });
      setResult(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSending(false);
    }
  };

  if (!user?.isAdmin) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Test Email</CardTitle>
        <CardDescription>
          Send a test email to verify email functionality with the info@ourcasts.com domain
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-500">
          This will send a test email to fishnrepeat@gmail.com to verify the system's email sending capabilities and confirm emails are being sent from info@ourcasts.com
        </p>
        
        <Button 
          onClick={handleSendTestEmail} 
          disabled={sending}
          variant="default"
          className="w-full"
        >
          {sending ? 'Sending...' : 'Send Test Email'}
        </Button>
        
        {result && (
          <div className={`p-4 rounded-md mt-4 text-sm ${result.startsWith('Error') ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
            {result}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TestEmailComponent;