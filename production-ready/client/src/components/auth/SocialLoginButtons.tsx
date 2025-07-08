import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TikTokAuthButton } from './TikTokAuthButton';
import { GoogleAuthButton } from './GoogleAuthButton';
import { FacebookAuthButton } from './FacebookAuthButton';
import { useQuery } from '@tanstack/react-query';

interface SocialLoginButtonsProps {
  title?: string;
  description?: string;
  className?: string;
  showCard?: boolean;
}

export function SocialLoginButtons({
  title = 'Social Login',
  description = 'Connect your social media accounts',
  className = '',
  showCard = true
}: SocialLoginButtonsProps) {
  // Check if auth services are configured
  const { data: authStatus } = useQuery<{
    services: {
      google?: { configured: boolean, enabled: boolean };
      facebook?: { configured: boolean, enabled: boolean };
      tiktok?: { configured: boolean, enabled: boolean };
    }
  }>({
    queryKey: ['/api/auth/status'],
    refetchOnWindowFocus: false
  });

  const googleConfigured = authStatus?.services?.google?.configured || false;
  const facebookConfigured = authStatus?.services?.facebook?.configured || false;
  const tiktokConfigured = authStatus?.services?.tiktok?.configured || false;

  const buttons = (
    <div className="flex flex-col gap-3">
      {/* For now, disable Google login as it has production issues */}
      {/* {googleConfigured && <GoogleAuthButton />} */}
      {facebookConfigured && <FacebookAuthButton />}
      {tiktokConfigured && <TikTokAuthButton />}
    </div>
  );

  if (!showCard) {
    return buttons;
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {buttons}
      </CardContent>
    </Card>
  );
}