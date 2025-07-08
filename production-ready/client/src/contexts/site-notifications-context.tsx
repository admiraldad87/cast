import { 
  createContext, 
  useContext, 
  useState, 
  useEffect, 
  ReactNode 
} from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Define the shape of a site notification
export interface SiteNotification {
  id: number;
  message: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  bgColor: string;
  priority: number;
  startDate: string;
  endDate: string;
  expiresIn: number;
}

interface SiteNotificationsContextType {
  notifications: SiteNotification[];
  isLoading: boolean;
  dismissNotification: (id: number) => Promise<void>;
}

const SiteNotificationsContext = createContext<SiteNotificationsContextType>({
  notifications: [],
  isLoading: false,
  dismissNotification: async () => {},
});

export const useSiteNotifications = () => useContext(SiteNotificationsContext);

export const SiteNotificationsProvider = ({ children }: { children: ReactNode }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch active notifications
  const { 
    data: notifications = [], 
    isLoading,
    error,
  } = useQuery<SiteNotification[]>({
    queryKey: ['/api/site-notifications'],
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  // Dismiss notification mutation
  const dismissMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/site-notifications/${id}/dismiss`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/site-notifications'] });
    },
    onError: (error) => {
      console.error('Failed to dismiss notification:', error);
      toast({
        title: "Error",
        description: "Failed to dismiss notification. Please try again.",
        variant: "destructive",
      });
    },
  });

  const dismissNotification = async (id: number) => {
    await dismissMutation.mutateAsync(id);
  };

  useEffect(() => {
    if (error) {
      console.error('Error fetching site notifications:', error);
    }
  }, [error]);

  return (
    <SiteNotificationsContext.Provider
      value={{
        notifications,
        isLoading,
        dismissNotification,
      }}
    >
      {children}
    </SiteNotificationsContext.Provider>
  );
};