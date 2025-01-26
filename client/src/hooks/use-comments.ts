import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Comment } from '@db/schema';

export function useComments(castId: number) {
  const queryClient = useQueryClient();

  const { data: comments, isLoading } = useQuery<Comment[]>({
    queryKey: [`/api/casts/${castId}/comments`],
    enabled: !!castId,
  });

  const addComment = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/casts/${castId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
        credentials: 'include',
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/casts/${castId}/comments`] });
    },
  });

  return {
    comments,
    isLoading,
    addComment: addComment.mutateAsync,
  };
}
