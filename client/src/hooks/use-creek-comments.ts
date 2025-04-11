import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreekComment } from '@/../../db/schema';
import { useToast } from './use-toast';

export function useCreekComments(creekId?: number) {
  return useQuery({
    queryKey: ['/api/creek-comments', creekId],
    queryFn: async () => {
      const response = await fetch(`/api/creek-comments${creekId ? `?creekId=${creekId}` : ''}`);
      if (!response.ok) throw new Error('Failed to fetch creek comments');
      return response.json();
    },
    enabled: !!creekId, // Only run the query if we have a creekId
  });
}

export function useAddComment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ creekId, userId, content }: { creekId: number; userId: number; content: string }) => {
      const response = await fetch('/api/creek-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creekId, userId, content }),
      });
      if (!response.ok) throw new Error('Failed to add comment');
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/creek-comments', variables.creekId] });
      toast({
        title: 'Comment added',
        description: 'Your comment has been added successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to add comment. Please try again.',
        variant: 'destructive',
      });
    },
  });
}

export function useUpdateComment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ commentId, content, creekId }: { commentId: number; content: string; creekId: number }) => {
      const response = await fetch(`/api/creek-comments/${commentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) throw new Error('Failed to update comment');
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/creek-comments', variables.creekId] });
      toast({
        title: 'Comment updated',
        description: 'Your comment has been updated successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update comment. Please try again.',
        variant: 'destructive',
      });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ commentId, creekId }: { commentId: number; creekId: number }) => {
      const response = await fetch(`/api/creek-comments/${commentId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete comment');
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/creek-comments', variables.creekId] });
      toast({
        title: 'Comment deleted',
        description: 'Your comment has been deleted successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete comment. Please try again.',
        variant: 'destructive',
      });
    },
  });
}