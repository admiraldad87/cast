import React from 'react';
import { Button } from '@/components/ui/button';
import { Facebook } from 'lucide-react';

export function FacebookAuthButton() {
  return (
    <Button
      variant="outline"
      className="w-full bg-blue-600 text-white hover:bg-blue-700 border-blue-600 hover:border-blue-700"
      onClick={() => window.location.href = '/auth/facebook'}
    >
      <Facebook className="h-5 w-5 mr-2" />
      Continue with Facebook
    </Button>
  );
}