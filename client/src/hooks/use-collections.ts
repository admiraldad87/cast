import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Collection, CollectionItem, User } from '@db/schema';
import { useToast } from '@/hooks/use-toast';
import { useUser, ExtendedUser } from '@/hooks/use-user';
import { useState } from 'react';

export function useCollections() {
  const [filter, setFilter] = useState<"all" | "mine" | "following">("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: collections, isLoading } = useQuery<(Collection & { 
    items: CollectionItem[],
    user: User,
    isMyCollection: boolean,
    isFollowing: boolean
  })[]>({
    queryKey: ['/api/collections', filter],
    queryFn: async () => {
      // Check if user is guest - don't fetch collections for guests
      if ((user as ExtendedUser)?.role === 'guest' || !user) {
        return [];
      }
      
      const params = new URLSearchParams();
      if (filter === 'all') params.set('all', 'true');
      if (filter === 'following') params.set('following', 'true');

      try {
        const res = await fetch(`/api/collections?${params}`, {
          credentials: 'include'
        });
        
        if (!res.ok) {
          if (res.status === 401) {
            return []; // Return empty array for unauthorized users
          }
          throw new Error('Failed to fetch collections');
        }
        
        const data = await res.json();
        return data.map((collection: any) => ({
          ...collection,
          isMyCollection: collection.userId === user?.id
        }));
      } catch (error) {
        console.error("Collection fetch error:", error);
        return []; // Return empty array on error
      }
    },
    enabled: (user as ExtendedUser)?.role !== 'guest' && !!user // Don't run the query for guests
  });

  const createCollection = useMutation({
    mutationFn: async (data: Partial<Collection>) => {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      if (data.isFirstCollectionBonus) {
        toast({
          title: '🎉 Congratulations!',
          description: 'You created your first collection and earned 500 Bass Coins!',
        });
      } else {
        toast({
          title: 'Success',
          description: 'Collection created successfully',
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const followCollection = useMutation({
    mutationFn: async (collectionId: number) => {
      const res = await fetch(`/api/collections/${collectionId}/follows`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      toast({
        title: 'Success',
        description: 'Followed collection successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const unfollowCollection = useMutation({
    mutationFn: async (collectionId: number) => {
      const res = await fetch(`/api/collections/${collectionId}/follows`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      toast({
        title: '👋 Unfollowed Collection',
        description: 'You will no longer see updates from this collection',
        variant: 'default',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '❌ Error Unfollowing Collection',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const addToCollection = useMutation({
    mutationFn: async ({ collectionId, castId }: { collectionId: number, castId: number }) => {
      const res = await fetch(`/api/collections/${collectionId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ castId }),
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      toast({
        title: 'Success',
        description: 'Added to collection',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const removeFromCollection = useMutation({
    mutationFn: async ({ collectionId, castId }: { collectionId: number, castId: number }) => {
      const res = await fetch(`/api/collections/${collectionId}/items/${castId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      toast({
        title: 'Success',
        description: 'Removed from collection',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const isCastInCollection = (castId: number): boolean => {
    if (!collections) return false;
    return collections.some(collection => 
      collection.items?.some(item => item.castId === castId)
    );
  };

  const deleteCollection = useMutation({
    mutationFn: async (collectionId: number) => {
      const res = await fetch(`/api/collections/${collectionId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      toast({
        title: 'Success',
        description: 'Collection deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    collections,
    isLoading,
    filter,
    setFilter,
    createCollection: createCollection.mutateAsync,
    followCollection: followCollection.mutateAsync,
    unfollowCollection: unfollowCollection.mutateAsync,
    addToCollection: addToCollection.mutateAsync,
    removeFromCollection: removeFromCollection.mutateAsync,
    deleteCollection: deleteCollection.mutateAsync,
    isCastInCollection,
  };
}