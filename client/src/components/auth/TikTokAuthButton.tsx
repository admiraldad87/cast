import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { SiTiktok } from 'react-icons/si';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

interface TikTokAuthButtonProps {
  size?: 'default' | 'sm' | 'lg' | 'icon';
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  className?: string;
  showErrors?: boolean;
}

export function TikTokAuthButton({ 
  size = 'default',
  variant = 'outline',
  className = '',
  showErrors = true
}: TikTokAuthButtonProps) {
  const [location] = useLocation();
  const { toast } = useToast();
  const [recentlyAttempted, setRecentlyAttempted] = useState(false);
  
  // Get the current TikTok verification status
  const { data, isLoading } = useQuery<{
    authenticated: boolean;
    tiktokVerified: boolean;
    tiktokUsername: string | null;
  }>({
    queryKey: ['/api/auth/tiktok/status'],
    // Only refetch when component mounts
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: false,
    // Don't trigger errors if the user isn't authenticated
    retry: false,
    enabled: true
  });
  
  // Check for error params in URL (coming from TikTok auth callback)
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const errorParam = searchParams.get('error');
    
    if (errorParam && showErrors) {
      let errorMessage = 'Failed to connect with TikTok. Please try again later.';
      
      switch (errorParam) {
        case 'tiktok_auth_error':
          errorMessage = 'TikTok authentication failed. Please check your TikTok account settings.';
          break;
        case 'tiktok_auth_failed':
          errorMessage = 'TikTok authentication failed. This could be due to incorrect app configuration.';
          break;
        case 'login_error':
          errorMessage = 'Error logging in with TikTok credentials. Please try again.';
          break;
      }
      
      toast({
        title: 'TikTok Authentication Error',
        description: errorMessage,
        variant: 'destructive'
      });
      
      // Remove error param from URL without page reload
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, [location, toast, showErrors]);

  const handleTikTokAuth = () => {
    // Prevent multiple rapid attempts that could cause a redirect loop
    if (recentlyAttempted) {
      toast({
        title: 'Please wait',
        description: 'A TikTok authentication attempt is already in progress',
      });
      return;
    }
    
    // Mark as recently attempted to prevent spam clicks
    setRecentlyAttempted(true);
    setTimeout(() => setRecentlyAttempted(false), 5000); // Reset after 5 seconds
    
    // Check if we're on the login page or not
    const isLoginPage = window.location.pathname === '/login';
    
    // If we're on login page, don't set returnTo to the login page again
    const returnTo = isLoginPage 
      ? encodeURIComponent('/') 
      : encodeURIComponent(window.location.pathname);
      
    // Use a normal link rather than window.location.href to prevent redirection issues
    try {
      window.location.href = `/auth/tiktok?returnTo=${returnTo}`;
    } catch (error) {
      console.error('TikTok redirect error:', error);
      toast({
        title: 'Redirect Error',
        description: 'Unable to redirect to TikTok authentication. Please try again.',
        variant: 'destructive'
      });
      setRecentlyAttempted(false);
    }
  };

  // If already verified, show a "Connected" button
  if (data?.tiktokVerified) {
    return (
      <Button
        size={size}
        variant="secondary"
        className={`${className} flex items-center gap-2 bg-[#000000] text-white hover:bg-[#333333]`}
        disabled
      >
        <SiTiktok className="h-4 w-4" />
        <span>TikTok Connected</span>
        {data.tiktokUsername && <span className="text-xs">({data.tiktokUsername})</span>}
      </Button>
    );
  }

  return (
    <Button
      size={size}
      variant={variant}
      className={`${className} flex items-center gap-2 bg-[#000000] text-white hover:bg-[#333333]`}
      onClick={handleTikTokAuth}
      disabled={isLoading || recentlyAttempted}
    >
      <SiTiktok className="h-4 w-4" />
      <span>
        {isLoading ? 'Loading...' : 
         recentlyAttempted ? 'Connecting...' : 
         'Connect with TikTok'}
      </span>
    </Button>
  );
}