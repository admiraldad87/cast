import { useQuery } from '@tanstack/react-query';

interface BassCoinsResponse {
  balance: string;
}

export function useBassCoins() {
  return useQuery<BassCoinsResponse>({
    queryKey: ['/api/user/bass-coins'],
    retry: false,
    // User may not be logged in, handle 401 without throwing error
    refetchOnWindowFocus: false,
  });
}