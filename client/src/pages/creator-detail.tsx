import { useState } from "react";
import { useParams, useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const CreatorDetailPage = () => {
  const { id } = useParams();
  const navigate = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current user data to check authentication
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  });

  // Fetch creator details
  const {
    data: creator,
    isLoading: creatorLoading,
    error: creatorError,
  } = useQuery({
    queryKey: [`/api/creators/${id}`],
    enabled: !!id,
  });

  // Fetch creator casts
  const { data: creatorCasts, isLoading: castsLoading } = useQuery({
    queryKey: [`/api/creators/${id}/casts`],
    enabled: !!id,
  });

  // Fetch following status
  const { data: followingData } = useQuery({
    queryKey: ["/api/creators/following"],
    enabled: !!user && user.id !== -1,
  });

  const isFollowing = followingData?.some(
    (f) => f.creatorId === parseInt(id as string) && f.isFollowing,
  );

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch(`/api/creators/${creatorId}/follow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to follow creator");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });

      toast({
        description: "You're now following this creator",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        description:
          error instanceof Error ? error.message : "Failed to follow creator",
      });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch(`/api/creators/${creatorId}/unfollow`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to unfollow creator");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });

      toast({
        description: "You've unfollowed this creator",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        description:
          error instanceof Error ? error.message : "Failed to unfollow creator",
      });
    },
  });

  const handleFollowClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // If user is not logged in, redirect to login page
    if (!user || user.id === -1) {
      navigate("/login");
      return;
    }

    const creatorId = parseInt(id as string);

    if (isFollowing) {
      unfollowMutation.mutate(creatorId);
    } else {
      followMutation.mutate(creatorId);
    }
  };

  if (creatorLoading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center min-h-[300px]">
          <p>Loading creator details...</p>
        </div>
      </div>
    );
  }

  if (creatorError || !creator) {
    return (
      <div className="container py-8">
        <div className="bg-destructive/10 p-4 rounded-md text-destructive">
          <p>Creator not found or error loading creator details.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Creator Profile Card */}
        <div className="w-full md:w-1/3">
          <div className="bg-card rounded-lg shadow p-6">
            <div className="flex flex-col items-center">
              {creator.avatarUrl ? (
                <img
                  src={creator.avatarUrl}
                  alt={creator.creator_channel_name}
                  className="w-24 h-24 rounded-full object-cover mb-4"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <span className="text-2xl">👤</span>
                </div>
              )}
              <h1 className="text-2xl font-bold">
                {creator.creator_channel_name}
              </h1>
              <p className="text-muted-foreground mt-2 text-center">
                {creator.creator_channel_description}
              </p>

              {/* Followers count */}
              <div className="mt-3 text-sm text-muted-foreground">
                {creator.followers}{" "}
                {creator.followers === 1 ? "Follower" : "Followers"}
              </div>

              {/* Follow button */}
              <Button
                onClick={handleFollowClick}
                className="mt-4 w-full"
                variant={isFollowing ? "outline" : "default"}
                disabled={
                  followMutation.isPending || unfollowMutation.isPending
                }
              >
                {followMutation.isPending
                  ? "Following..."
                  : unfollowMutation.isPending
                    ? "Unfollowing..."
                    : isFollowing
                      ? "Unfollow Creator"
                      : "Follow Creator"}
              </Button>

              {/* Social links */}
              <div className="flex gap-4 mt-6">
                {creator.creator_channel_youtube && (
                  <a
                    href={creator.creator_channel_youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red-600 hover:text-red-700"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                )}
                {creator.creator_channel_tiktok && (
                  <a
                    href={creator.creator_channel_tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-black hover:text-gray-800"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M19.321 5.562a5.122 5.122 0 0 1-3.414-1.267 5.111 5.111 0 0 1-1.655-3.285h-3.466v13.329c0 1.556-1.261 2.816-2.816 2.816a2.817 2.817 0 0 1-2.817-2.816 2.817 2.817 0 0 1 2.817-2.816c.193 0 .381.019.562.052v-3.496a6.293 6.293 0 0 0-.562-.025A6.313 6.313 0 0 0 2 14.357a6.313 6.313 0 0 0 6.307 6.307 6.313 6.313 0 0 0 6.307-6.307V9.07c1.396.998 3.088 1.578 4.707 1.578v-3.496c0-1.33 0-1.59 0-1.59Z" />
                    </svg>
                  </a>
                )}
                {creator.creator_channel_instagram && (
                  <a
                    href={creator.creator_channel_instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-pink-600 hover:text-pink-700"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                    </svg>
                  </a>
                )}
                {creator.creator_channel_facebook && (
                  <a
                    href={creator.creator_channel_facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </a>
                )}
                {creator.creator_channel_x && (
                  <a
                    href={creator.creator_channel_x}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-800 hover:text-gray-900"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Creator's Casts */}
        <div className="w-full md:w-2/3">
          <h2 className="text-xl font-bold mb-4">Recent Casts</h2>

          {castsLoading ? (
            <div className="flex items-center justify-center min-h-[200px]">
              <p>Loading casts...</p>
            </div>
          ) : creatorCasts && creatorCasts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {creatorCasts.map((cast) => (
                <div
                  key={cast.id}
                  className="bg-card rounded-lg shadow overflow-hidden"
                >
                  <a href={`/cast/${cast.id}`}>
                    {cast.thumbnailUrl && (
                      <img
                        src={cast.thumbnailUrl}
                        alt={cast.title}
                        className="w-full h-48 object-cover"
                      />
                    )}
                    <div className="p-4">
                      <h3 className="font-bold">{cast.title}</h3>
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {cast.description}
                      </p>
                    </div>
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-muted/40 p-4 rounded-md">
              <p>No casts found for this creator.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreatorDetailPage;
