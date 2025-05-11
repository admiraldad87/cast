import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from './use-auth';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

// Lure details type (integrated with price tracking)
interface Lure {
  id: number;
  name: string;
  slug: string;
  description: string;
  categoryId: number | null;
  categoryName: string | null;
  brandId: number | null;
  brandName: string | null;
  manufacturer: string | null;
  price: string | null;
  size: string | null;
  weight: string | null;
  color: string | null;
  hookSize: string | null;
  material: string | null;
  buyUrl: string | null;
  articleUrl: string | null;
  featuredImage: string | null;
  viewCount: number;
  reviewCount: number;
  favoriteCount: number;
  averageRating: number;
  images: string[];
  // Price tracking data
  prices?: PriceData[];
  currentLowestPrice?: PriceData | null;
  lowestPriceEver?: number | null;
  highestPriceEver?: number | null;
  priceHistory?: PriceHistoryItem[];
  historyBySource?: Record<string, PriceHistoryPoint[]>;
  hasPriceData?: boolean;
}

interface PriceData {
  price: string;
  url: string;
  inStock: boolean;
  lastCheckedAt: string;
  lowestPriceEver: string | null;
  sourceId: number;
  sourceName: string;
  sourceLogo: string | null;
}

interface PriceHistoryItem {
  price: string;
  recordedAt: string;
  inStock: boolean;
  sourceId: number;
  sourceName: string;
}

interface PriceHistoryPoint {
  date: string;
  price: number;
}

interface PriceAlert {
  id: number;
  lureId: number;
  targetPrice: string;
  specificSourceId: number | null;
  emailAlert: boolean;
  smsAlert: boolean;
  pushAlert: boolean;
  anySource: boolean;
  createdAt: string;
  updatedAt: string;
  lureName: string;
  lureSlug: string;
  lureImage: string | null;
  sourceName?: string | null;
  sourceLogo?: string | null;
}

export function useLures() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isAuthenticated = !!user?.id && user.id > 0;

  // Get all lures
  const { 
    data: lures = [], 
    isLoading: isLoadingLures,
    error: luresError
  } = useQuery<{ lures: Lure[] }>({
    queryKey: ['/api/lures'],
    select: (data) => data?.lures || [],
  });

  // Get lure categories
  const { 
    data: categories = [], 
    isLoading: isLoadingCategories 
  } = useQuery({
    queryKey: ['/api/lures/categories'],
  });

  // Get lure brands
  const { 
    data: brands = [], 
    isLoading: isLoadingBrands 
  } = useQuery({
    queryKey: ['/api/lures/brands'],
  });

  // Get a specific lure by slug
  const getLureBySlug = (slug: string) => {
    return useQuery<Lure>({
      queryKey: [`/api/lures/${slug}`],
      queryFn: async () => {
        if (!slug) return null as any;
        const res = await fetch(`/api/lures/${slug}?includePrices=true`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error('Lure not found');
          }
          throw new Error('Failed to fetch lure details');
        }
        return res.json();
      },
      enabled: !!slug,
    });
  };

  // Get related lures for a specific lure
  const getRelatedLures = (lureId: number) => {
    return useQuery<Lure[]>({
      queryKey: [`/api/lures/related/${lureId}`],
      queryFn: async () => {
        if (!lureId || lureId <= 0) return [];
        const res = await fetch(`/api/lures/related/${lureId}`);
        if (!res.ok) {
          return [];
        }
        return res.json();
      },
      enabled: !!lureId && lureId > 0,
    });
  };

  // Get favorite lures for current user
  const { 
    data: favoriteLures = [], 
    isLoading: isLoadingFavorites,
    refetch: refetchFavorites
  } = useQuery<Lure[]>({
    queryKey: ['/api/lures/favorites/user'],
    enabled: isAuthenticated,
  });

  // Add a lure to favorites
  const addToFavorites = useMutation({
    mutationFn: async (lureId: number) => {
      const res = await fetch(`/api/lures/${lureId}/favorite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to add to favorites');
      }
      
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Added to favorites',
        description: 'Lure has been added to your favorites',
        variant: 'default',
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/lures/favorites/user'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to add to favorites',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // Remove a lure from favorites
  const removeFromFavorites = useMutation({
    mutationFn: async (lureId: number) => {
      const res = await fetch(`/api/lures/${lureId}/favorite`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to remove from favorites');
      }
      
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Removed from favorites',
        description: 'Lure has been removed from your favorites',
        variant: 'default',
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/lures/favorites/user'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to remove from favorites',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // Get price alerts for the current user
  const { 
    data: priceAlerts = [], 
    isLoading: isLoadingPriceAlerts,
    refetch: refetchPriceAlerts
  } = useQuery<PriceAlert[]>({
    queryKey: ['/api/lures/price-alerts'],
    enabled: isAuthenticated,
  });

  // Set a price alert for a lure
  interface PriceAlertData {
    lureId: number;
    targetPrice: number;
    specificSourceId?: number | null;
    emailAlert?: boolean;
    smsAlert?: boolean;
    pushAlert?: boolean;
    anySource?: boolean;
  }

  const setPriceAlert = useMutation({
    mutationFn: async (data: PriceAlertData) => {
      const res = await fetch(`/api/lures/${data.lureId}/price-alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to set price alert');
      }
      
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Price alert set',
        description: 'You will be notified when this lure reaches your target price',
        variant: 'default',
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/lures/price-alerts'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to set price alert',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // Delete a price alert
  const deletePriceAlert = useMutation({
    mutationFn: async (alertId: number) => {
      const res = await fetch(`/api/lures/price-alerts/${alertId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to delete price alert');
      }
      
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Price alert deleted',
        description: 'Price alert has been removed',
        variant: 'default',
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/lures/price-alerts'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to delete price alert',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // Check if a lure is in favorites
  const isLureFavorited = (lureId: number) => {
    return favoriteLures.some(lure => lure.id === lureId);
  };

  // Check if a lure has a price alert
  const hasLurePriceAlert = (lureId: number) => {
    return priceAlerts.some(alert => alert.lureId === lureId);
  };

  // Get price alert for a specific lure
  const getLurePriceAlert = (lureId: number) => {
    return priceAlerts.find(alert => alert.lureId === lureId);
  };

  return {
    // Lures data
    lures,
    categories,
    brands,
    isLoadingLures,
    isLoadingCategories,
    isLoadingBrands,
    luresError,
    
    // Single lure functions
    getLureBySlug,
    getRelatedLures,
    
    // Favorites
    favoriteLures,
    isLoadingFavorites,
    refetchFavorites,
    addToFavorites,
    removeFromFavorites,
    isLureFavorited,
    
    // Price alerts
    priceAlerts,
    isLoadingPriceAlerts,
    refetchPriceAlerts,
    setPriceAlert,
    deletePriceAlert,
    hasLurePriceAlert,
    getLurePriceAlert,
  };
}