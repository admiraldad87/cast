import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import MaintenancePage from '../pages/maintenance';
import { useUser } from '@/hooks/use-user';

interface MaintenanceCheckProps {
  children: React.ReactNode;
}

export default function MaintenanceCheck({ children }: MaintenanceCheckProps) {
  const [isInMaintenance, setIsInMaintenance] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [location] = useLocation();
  const { user } = useUser();

  useEffect(() => {
    async function checkMaintenanceStatus() {
      try {
        // Check if the current path is /login or /admin - bypass maintenance mode
        const isLoginPage = location === '/login';
        const isAdminPage = location.startsWith('/admin');
        console.log('Current location:', location, 'isLoginPage:', isLoginPage, 'isAdminPage:', isAdminPage);
        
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
          
          // Allow access if:
          // 1. User is admin, or
          // 2. The page is login page, or
          // 3. The page is an admin page (and admin check will happen in that page)
          const isAdmin = user && user.isAdmin;
          console.log('User admin status:', isAdmin);
          
          if (data && data.maintenanceMode && !isLoginPage && !isAdminPage && !isAdmin) {
            setIsInMaintenance(true);
            setMessage(data.maintenanceMessage || "Site is currently undergoing maintenance. Please check back soon.");
          } else {
            setIsInMaintenance(false);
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
  }, [location, user]); // Re-check when location or user changes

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