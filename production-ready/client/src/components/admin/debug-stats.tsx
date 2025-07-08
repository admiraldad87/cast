
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';

export const DebugStats = () => {
  const [stats, setStats] = useState({
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    colorDepth: window.screen.colorDepth,
    pixelRatio: window.devicePixelRatio,
    onlineStatus: navigator.onLine,
  });

  useEffect(() => {
    const handleResize = () => {
      setStats(prev => ({
        ...prev,
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight,
      }));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <Card className="p-4 mt-8">
      <h3 className="text-lg font-semibold mb-4">Debug Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <p><span className="font-medium">Screen Resolution:</span> {stats.screenWidth}x{stats.screenHeight}px</p>
          <p><span className="font-medium">Pixel Ratio:</span> {stats.pixelRatio}</p>
          <p><span className="font-medium">Color Depth:</span> {stats.colorDepth}</p>
          <p><span className="font-medium">Online Status:</span> {stats.onlineStatus ? 'Online' : 'Offline'}</p>
        </div>
        <div>
          <p><span className="font-medium">Platform:</span> {stats.platform}</p>
          <p><span className="font-medium">Language:</span> {stats.language}</p>
          <p><span className="font-medium">User Agent:</span> <span className="break-all">{stats.userAgent}</span></p>
        </div>
      </div>
    </Card>
  );
};
