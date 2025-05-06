import React from 'react';
import { Button } from '@/components/ui/button';
import { SiGoogle } from 'react-icons/si';
import { useQuery } from '@tanstack/react-query';

interface GoogleAuthButtonProps {
  size?: 'default' | 'sm' | 'lg' | 'icon';
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  className?: string;
}

export function GoogleAuthButton({ 
  size = 'default',
  variant = 'outline',
  className = ''
}: GoogleAuthButtonProps) {
  // Get the current Google verification status
  const { data, isLoading } = useQuery<{
    authenticated: boolean;
    googleConnected: boolean;
    googleProfileUrl: string | null;
  }>({
    queryKey: ['/api/auth/google/status'],
    // Only refetch when component mounts
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: false
  });

  const handleGoogleAuth = () => {
    // Redirect to Google auth endpoint with force parameters
    // These parameters ensure Google always shows the account selection screen
    window.location.href = '/auth/google?prompt=select_account&approval_prompt=force&include_granted_scopes=false&access_type=online';
  };

  // If already connected, show a "Connected" button
  if (data?.googleConnected) {
    return (
      <Button
        size={size}
        variant="secondary"
        className={`${className} flex items-center gap-2 bg-[#4285F4] text-white hover:bg-[#2A75F3]`}
        disabled
      >
        <SiGoogle className="h-4 w-4" />
        <span>Google Connected</span>
      </Button>
    );
  }

  return (
    <Button
      size={size}
      variant={variant}
      className={`${className} flex items-center gap-2 bg-[#4285F4] text-white hover:bg-[#2A75F3]`}
      onClick={handleGoogleAuth}
      disabled={isLoading}
    >
      <SiGoogle className="h-4 w-4" />
      <span>{isLoading ? 'Loading...' : 'Sign in with Google'}</span>
    </Button>
  );
}