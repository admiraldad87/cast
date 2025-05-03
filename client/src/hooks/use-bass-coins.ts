import { useQuery } from '@tanstack/react-query';

// Define the type for the bass coins data
interface BassCoinsData {
  balance: string;
  todayEarned?: string;
  lastEarnedAt?: string;
}

export function useBassCoins() {
  return useQuery<BassCoinsData>({
    queryKey: ['/api/user/bass-coins'],
  });
}