
import React from 'react';
import { Fish } from 'lucide-react';

export function UnderConstruction() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
      <div className="animate-bounce mb-8">
        <Fish className="w-16 h-16 text-primary" />
      </div>
      <h1 className="text-3xl font-bold mb-4">Our Team of Goldfish is Hard at Work!</h1>
      <p className="text-muted-foreground max-w-md mb-8">
        This feature is currently under construction. Our dedicated team of goldfish developers 
        is working diligently to bring you an amazing experience soon!
      </p>
      <div className="flex gap-4 text-primary">
        <Fish className="w-8 h-8 animate-pulse" />
        <Fish className="w-8 h-8 animate-pulse delay-100" />
        <Fish className="w-8 h-8 animate-pulse delay-200" />
      </div>
    </div>
  );
}
