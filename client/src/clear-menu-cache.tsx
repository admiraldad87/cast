import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

export default function ClearMenuCache() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Invalidate all menu caches
    queryClient.invalidateQueries({ queryKey: ['/api/menu'] });
    
    // Show success toast
    toast({
      title: "Menu Cache Cleared",
      description: "The menu cache has been successfully cleared. You should now see the correct icons."
    });
  }, [queryClient]);

  return null; // This component doesn't render anything
}