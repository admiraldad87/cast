import { useQuery } from '@tanstack/react-query';

// Define the type for the bass coins data
interface BassCoinsData {
  balance: string;
  todayEarned?: string;
  lastEarnedAt?: string;
}

import { useUser } from './use-user';

export function useBassCoins() {
  const { user } = useUser();

  // Check if we're in admin context
  const isAdminContext = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

  return useQuery({
    queryKey: ['bass-coins', user?.id],
    queryFn: async () => {
      if (!user) {
        throw new Error('User not authenticated');
      }

      const response = await fetch('/api/users/me/balance', {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch balance: ${response.status}`);
      }

      const data = await response.json();
      return data;
    },
    enabled: !!user && !isAdminContext,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}