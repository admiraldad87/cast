import React, { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const EmailVerificationPage: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // Get token from URL query parameter
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');

        if (!token) {
          setStatus('error');
          setErrorMessage('Verification token is missing.');
          return;
        }

        // Call the verification API
        const response = await fetch(`/api/verify-email?token=${token}`);
        
        let data;
        try {
          data = await response.json(); // Parse JSON response
        } catch (err) {
          // Handle case where response might not be valid JSON
          console.error('Failed to parse response as JSON:', err);
          data = { success: false, message: 'Invalid response from server' }; 
        }
        
        if (response.ok) {
          setStatus('success');
          toast({
            title: 'Email Verified!',
            description: data.message || 'Your email has been successfully verified. You can now log in.',
            variant: 'default',
          });
        } else {
          setStatus('error');
          setErrorMessage(data.message || 'Failed to verify email. The verification link may have expired or is invalid.');
        }
      } catch (error) {
        console.error('Email verification error:', error);
        setStatus('error');
        setErrorMessage('An unexpected error occurred. Please try again later.');
      }
    };

    verifyEmail();
  }, [toast]);

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return (
          <>
            <div className="flex justify-center mb-4">
              <Loader2 className="h-16 w-16 animate-spin text-primary" />
            </div>
            <p className="text-center text-muted-foreground">
              Verifying your email address. Please wait...
            </p>
          </>
        );

      case 'success':
        return (
          <>
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-16 w-16 text-green-500" />
            </div>
            <p className="text-center mb-6">
              Your email has been successfully verified. You can now log in to your account.
            </p>
            <div className="flex justify-center">
              <Button onClick={() => setLocation('/login')}>Go to Login</Button>
            </div>
          </>
        );

      case 'error':
        return (
          <>
            <div className="flex justify-center mb-4">
              <XCircle className="h-16 w-16 text-red-500" />
            </div>
            <p className="text-center mb-2 font-semibold text-red-500">Verification Failed</p>
            <p className="text-center mb-6 text-muted-foreground">{errorMessage}</p>
            <div className="flex justify-center">
              <Button onClick={() => setLocation('/login')}>Go to Login</Button>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/30">
      <Card className="w-full max-w-md mx-auto shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Email Verification</CardTitle>
        </CardHeader>
        <CardContent>{renderContent()}</CardContent>
      </Card>
    </div>
  );
};

export default EmailVerificationPage;