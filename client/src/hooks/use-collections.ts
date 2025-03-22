import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Collection, CollectionItem, User } from '@db/schema';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useState } from 'react';

export function useCollection(id: number) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useUser();

  return useQuery<Collection & { 
    items: (CollectionItem & { 
      cast: any // Need to include cast and creator details
    })[],
    user: User,
    isOwner: boolean,
    isFollowing: boolean
  }>({
    queryKey: [`/api/collections/${id}`],
    queryFn: async () => {
      const res = await fetch(`/api/collections/${id}`, {
        credentials: 'include'
      });
      
      if (!res.ok) {
        // Handle common error cases with better error messages
        if (res.status === 401) {
          throw new Error('Please sign in to view this collection');
        } else if (res.status === 403) {
          throw new Error('This is a private collection you don\'t have access to');
        } else if (res.status === 404) {
          throw new Error('Collection not found');
        }
        throw new Error('Failed to fetch collection');
      }
      
      const data = await res.json();
      return data;
    }
  });
}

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
      const params = new URLSearchParams();
      if (filter === 'all') params.set('all', 'true');
      if (filter === 'following') params.set('following', 'true');

      const res = await fetch(`/api/collections?${params}`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to fetch collections');
      const data = await res.json();
      return data.map((collection: any) => ({
        ...collection,
        isMyCollection: collection.userId === user?.id
      }));
    }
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
        title: '🎉 Following Collection',
        description: 'You will now see updates from this collection',
        variant: 'default',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '❌ Error Following Collection',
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