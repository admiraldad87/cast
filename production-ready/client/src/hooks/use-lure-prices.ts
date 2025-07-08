import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { 
  Lure, 
  LureSource, 
  LurePrice, 
  LurePriceHistory, 
  UserPriceAlert 
} from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

interface PriceData {
  lure: Lure;
  prices: (LurePrice & { 
    sourceName: string;
    sourceLogo: string | null;
  })[];
  currentLowestPrice: (LurePrice & { 
    sourceName: string;
    sourceLogo: string | null;
  }) | null;
  lowestPriceEver: number | null;
  highestPriceEver: number | null;
  priceHistory: (LurePriceHistory & { 
    sourceName: string;
  })[];
  historyBySource: Record<string, Array<{ date: string, price: number }>>;
}

interface AlertData {
  id: number;
  targetPrice: number;
  isActive: boolean;
  createdAt: string;
  lastTriggeredAt: string | null;
  lureId: number;
  lureName: string;
  lureImage: string | null;
  emailAlert: boolean;
  smsAlert: boolean;
  pushAlert: boolean;
  anySource: boolean;
  specificSourceId: number | null;
  sourceName: string | null;
  currentBestPrice: number | null;
  sourceCount: number;
  priceReached: boolean;
}

interface CreateAlertData {
  lureId: number;
  targetPrice: number;
  emailAlert?: boolean;
  smsAlert?: boolean;
  pushAlert?: boolean;
  anySource?: boolean;
  specificSourceId?: number;
}

interface UpdateAlertData {
  targetPrice?: number;
  isActive?: boolean;
  emailAlert?: boolean;
  smsAlert?: boolean;
  pushAlert?: boolean;
  anySource?: boolean;
  specificSourceId?: number;
}

export function useLurePrices() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get all active sources
  const { data: sources, isLoading: sourcesLoading } = useQuery<LureSource[]>({
    queryKey: ['/api/lure-prices/sources'],
  });

  // Get price data for a specific lure
  const getLurePrices = (lureId: number) => {
    return useQuery<PriceData>({
      queryKey: [`/api/lure-prices/lures/${lureId}/prices`],
      enabled: !!lureId,
    });
  };

  // Get user price alerts
  const { data: alerts, isLoading: alertsLoading, refetch: refetchAlerts } = useQuery<AlertData[]>({
    queryKey: ['/api/lure-prices/alerts'],
  });

  // Create a price alert
  const createAlert = useMutation({
    mutationFn: async (data: CreateAlertData) => {
      const response = await apiRequest('POST', '/api/lure-prices/alerts', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lure-prices/alerts'] });
      toast({
        title: 'Price Alert Created',
        description: 'You will be notified when this lure reaches your target price.',
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Create Alert',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Update a price alert
  const updateAlert = useMutation({
    mutationFn: async ({ id, ...data }: UpdateAlertData & { id: number }) => {
      const response = await apiRequest('PUT', `/api/lure-prices/alerts/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lure-prices/alerts'] });
      toast({
        title: 'Price Alert Updated',
        description: 'Your price alert settings have been updated.',
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Update Alert',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete a price alert
  const deleteAlert = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/lure-prices/alerts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lure-prices/alerts'] });
      toast({
        title: 'Price Alert Deleted',
        description: 'Your price alert has been removed.',
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Delete Alert',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    sources,
    sourcesLoading,
    getLurePrices,
    alerts,
    alertsLoading,
    refetchAlerts,
    createAlert: createAlert.mutateAsync,
    updateAlert: updateAlert.mutateAsync,
    deleteAlert: deleteAlert.mutateAsync,
  };
}