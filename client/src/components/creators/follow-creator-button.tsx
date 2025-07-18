import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { UserPlus, UserCheck } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";

interface FollowCreatorButtonProps {
  creatorId: number;
  creatorName?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "outline" | "ghost";
}

export default function FollowCreatorButton({ 
  creatorId, 
  creatorName, 
  className,
  size = "sm",
  variant = "default"
}: FollowCreatorButtonProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isFollowing, setIsFollowing] = useState(false);

  // Check if user is guest or invalid
  const isGuest = !user || user.id === -1 || user.role === 'guest';

  // Fetch following status
  const { data: followingData } = useQuery<any[]>({
    queryKey: ["/api/creators/following"],
    enabled: !isGuest,
  });

  // Update local following state when data changes
  useEffect(() => {
    if (followingData) {
      const following = followingData.some(
        (f: any) => f.creatorId === creatorId && f.isFollowing
      );
      setIsFollowing(following);
    }
  }, [followingData, creatorId]);

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const token = localStorage.getItem("token");
      
      const response = await fetch(`/api/creators/${creatorId}/follow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to follow creator");
      }

      return response.json();
    },
    onSuccess: () => {
      setIsFollowing(true);
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      toast({
        title: "Success",
        description: `You are now following ${creatorName || 'this creator'}!`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to follow creator",
        variant: "destructive",
      });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const token = localStorage.getItem("token");
      
      const response = await fetch(`/api/creators/${creatorId}/unfollow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to unfollow creator");
      }

      return response.json();
    },
    onSuccess: () => {
      setIsFollowing(false);
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      toast({
        title: "Success",
        description: `You have unfollowed ${creatorName || 'this creator'}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to unfollow creator",
        variant: "destructive",
      });
    },
  });

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isGuest) {
      window.location.href = '/login';
      return;
    }

    if (isFollowing) {
      unfollowMutation.mutate(creatorId);
    } else {
      followMutation.mutate(creatorId);
    }
  };

  if (isGuest) {
    return (
      <Button
        variant={variant}
        size={size}
        onClick={handleClick}
        className={className}
      >
        <UserPlus className="h-4 w-4 mr-1" />
        Follow
      </Button>
    );
  }

  return (
    <Button
      variant={isFollowing ? "outline" : variant}
      size={size}
      onClick={handleClick}
      disabled={followMutation.isPending || unfollowMutation.isPending}
      className={className}
    >
      {followMutation.isPending ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-1"></div>
          Following...
        </>
      ) : unfollowMutation.isPending ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-1"></div>
          Unfollowing...
        </>
      ) : isFollowing ? (
        <>
          <UserCheck className="h-4 w-4 mr-1" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="h-4 w-4 mr-1" />
          Follow
        </>
      )}
    </Button>
  );
}