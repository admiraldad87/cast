import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/queryClient';
import MaintenancePage from '../pages/maintenance';

interface MaintenanceCheckProps {
  children: React.ReactNode;
}

export default function MaintenanceCheck({ children }: MaintenanceCheckProps) {
  const [isInMaintenance, setIsInMaintenance] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function checkMaintenanceStatus() {
      try {
        // Check if the current path is /login - if so, bypass maintenance mode
        const isLoginPage = window.location.pathname === '/login';
        
        console.log('Checking maintenance status...');
        const response = await fetch('/api/site-settings', {
          headers: {
            'Accept': 'application/json'
          }
        });
        
        console.log('Response received:', response.status);
        
        if (!response.ok) {
          console.log('Maintenance check API response not OK:', response.status);
          setIsLoading(false);
          return;
        }
        
        try {
          const data = await response.json();
          console.log('Maintenance status data:', data);
          
          if (data && data.maintenanceMode && !isLoginPage) {
            setIsInMaintenance(true);
            setMessage(data.maintenanceMessage || "Site is currently undergoing maintenance. Please check back soon.");
          }
        } catch (jsonError) {
          console.error('Error parsing JSON:', jsonError);
        }
      } catch (error) {
        console.error('Failed to check maintenance status:', error);
      } finally {
        setIsLoading(false);
      }
    }

    checkMaintenanceStatus();
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }

  if (isInMaintenance) {
    return <MaintenancePage message={message} />;
  }

  return <>{children}</>;
}