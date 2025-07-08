import React from 'react';
import { Button } from '@/components/ui/button';
import { SiTiktok } from 'react-icons/si';
import { useQuery } from '@tanstack/react-query';

interface TikTokAuthButtonProps {
  size?: 'default' | 'sm' | 'lg' | 'icon';
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  className?: string;
}

export function TikTokAuthButton({ 
  size = 'default',
  variant = 'outline',
  className = ''
}: TikTokAuthButtonProps) {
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
    refetchOnReconnect: false
  });

  const handleTikTokAuth = () => {
    // Redirect to TikTok auth endpoint
    window.location.href = '/auth/tiktok';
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
      disabled={isLoading}
    >
      <SiTiktok className="h-4 w-4" />
      <span>{isLoading ? 'Loading...' : 'Connect with TikTok'}</span>
    </Button>
  );
}