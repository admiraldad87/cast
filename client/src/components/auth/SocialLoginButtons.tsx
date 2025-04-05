import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TikTokAuthButton } from './TikTokAuthButton';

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
  const buttons = (
    <div className="flex flex-col gap-3">
      <TikTokAuthButton />
      {/* Add more social login buttons here as they are implemented */}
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