import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import axios from 'axios';

export interface FeaturedCast {
  id: number;
  castId: number;
  position: number;
  cast: {
    id: number;
    title: string;
    url: string;
    thumbnailUrl: string | null;
    description: string | null;
    createdAt: string;
    creator: {
      id: number;
      creator_channel_name: string;
      avatarUrl: string | null;
    } | null;
    category: {
      id: number;
      name: string;
    } | null;
    owner: {
      id: number;
      username: string;
      avatarUrl: string | null;
    } | null;
  };
}

export function useFeaturedCasts() {
  return useQuery({
    queryKey: ['/api/featured-casts'],
    queryFn: async () => {
      const response = await axios.get<FeaturedCast[]>('/api/featured-casts');
      return response.data;
    }
  });
}

// Admin interface for managing featured casts
export interface CastWithFeaturedFlag {
  id: number;
  title: string;
  url: string;
  thumbnailUrl: string | null;
  description: string | null;
  createdAt: string;
  isFeatured: boolean;
  creator: {
    id: number;
    creator_channel_name: string;
    avatarUrl: string | null;
  } | null;
  category: {
    id: number;
    name: string;
  } | null;
  owner: {
    id: number;
    username: string;
    avatarUrl: string | null;
  } | null;
}

export interface CastsWithPagination {
  casts: CastWithFeaturedFlag[];
  pagination: {
    total: number;
    page: number;
    perPage: number;
    totalPages: number;
  };
}

export function useAdminFeaturedCasts() {
  return useQuery({
    queryKey: ['/api/admin/featured-casts'],
    queryFn: async () => {
      const response = await axios.get<FeaturedCast[]>('/api/admin/featured-casts');
      return response.data;
    }
  });
}

export function useAllCastsForFeaturing(
  page: number = 1,
  perPage: number = 50,
  search: string = '',
  categoryId?: number
) {
  return useQuery({
    queryKey: ['/api/admin/featured-casts/all-casts', page, perPage, search, categoryId],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('perPage', perPage.toString());
      
      if (search) {
        params.append('search', search);
      }
      
      if (categoryId) {
        params.append('categoryId', categoryId.toString());
      }
      
      const response = await axios.get<CastsWithPagination>(
        `/api/admin/featured-casts/all-casts?${params.toString()}`
      );
      return response.data;
    }
  });
}

export function useUpdateFeaturedCasts() {
  return async (featuredCasts: { castId: number }[]) => {
    const response = await axios.post('/api/admin/featured-casts', {
      featuredCasts
    });
    return response.data;
  };
}

// Featured Cast Promotion Settings
export interface PromotionSettings {
  id: number;
  hours24Price: number;
  hours48Price: number;
  hours72Price: number;
  isActive: boolean;
  maxFeaturedCasts: number;
  maxUserFeaturedCasts: number;
  createdAt: string;
  updatedAt: string;
  updatedBy: number;
}

export interface AdminPromotionSettings extends PromotionSettings {
  currentPaidCount: number;
}

// Hook for public promotion settings
export function usePromotionSettings() {
  return useQuery({
    queryKey: ['/api/featured-casts/promotion-settings'],
    queryFn: async () => {
      const response = await axios.get<PromotionSettings>('/api/featured-casts/promotion-settings');
      return response.data;
    },
    // Might not be available if not active
    retry: false
  });
}

// Hook for admin promotion settings
export function useAdminPromotionSettings() {
  return useQuery({
    queryKey: ['/api/admin/featured-casts/promotion-settings'],
    queryFn: async () => {
      const response = await axios.get<AdminPromotionSettings>('/api/admin/featured-casts/promotion-settings');
      return response.data;
    }
  });
}

// Hook for updating promotion settings
export function useUpdatePromotionSettings() {
  return useMutation({
    mutationFn: async (settings: Partial<PromotionSettings>) => {
      const response = await axios.put('/api/admin/featured-casts/promotion-settings', settings);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/admin/featured-casts/promotion-settings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/featured-casts/promotion-settings'] });
    }
  });
}

// Hook for promoting a cast with Bass Coins
export interface PromoteCastParams {
  castId: number;
  hours: 24 | 48 | 72;
}

export interface PromoteCastResponse {
  success: boolean;
  message: string;
  featuredCast: {
    id: number;
    castId: number;
    position: number;
    isPaid: boolean;
    paidAmount: number;
    featuredHours: number;
    expiresAt: string;
    createdAt: string;
  };
}

export function usePromoteCast() {
  return useMutation({
    mutationFn: async (params: PromoteCastParams) => {
      const response = await axios.post<PromoteCastResponse>('/api/featured-casts/promote', params);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/featured-casts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/bass-coins'] }); // Balance will change
    }
  });
}