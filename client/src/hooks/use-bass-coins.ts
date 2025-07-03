import { useQuery } from '@tanstack/react-query';

// Define the type for the bass coins data
interface BassCoinsData {
  balance: string;
  todayEarned?: string;
  lastEarnedAt?: string;
}

import { useUser } from './use-user';

export function useBassCoins() {
  const { isLoggedIn, user } = useUser();
  const isTrulyLoggedIn = isLoggedIn && user && user.id !== -1;
  
  return useQuery<BassCoinsData>({
    queryKey: ['/api/user/bass-coins'],
    enabled: isTrulyLoggedIn,
  });
}