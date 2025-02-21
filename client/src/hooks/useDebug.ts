
import { useEffect } from 'react';
import { debugTracker } from '@/lib/debug';

export function useDebug(componentName: string) {
  useEffect(() => {
    debugTracker.enable();
  }, []);

  return {
    debug: (info: { data?: any; sql?: string; error?: Error }) => {
      debugTracker.log({
        ...info,
        component: componentName,
      });
    },
    getSuggestion: (error: string) => debugTracker.getPossibleFix(error),
  };
}
