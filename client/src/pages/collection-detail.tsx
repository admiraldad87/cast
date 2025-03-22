import { useParams, useLocation } from "wouter";
import { useCollection } from "@/hooks/use-collections";
import { useUser } from "@/hooks/use-user";
import { 
  Globe, 
  EyeOff, 
  BookmarkPlus, 
  BookmarkMinus, 
  ArrowLeft, 
  Eye, 
  Loader2,
  Share 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import CastCard from "@/components/casts/cast-card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user } = useUser();
  const { toast } = useToast();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const collectionId = parseInt(id);
  
  // Fetch collection details
  const { data: collection, isLoading, error } = useCollection(collectionId);

  const generatePlaceholderColor = (name: string) => {
    const colors = [
      "bg-blue-100", "bg-green-100", "bg-yellow-100", 
      "bg-purple-100", "bg-pink-100", "bg-indigo-100"
    ];
    const index = name?.charCodeAt(0) % colors.length || 0;
    return colors[index];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6 text-center">
        <div className="bg-red-50 p-6 rounded-lg mt-8 max-w-2xl mx-auto">
          <h2 className="text-red-600 text-xl font-semibold mb-4">Error</h2>
          <p className="text-gray-700 mb-4">{(error as Error).message}</p>
          <Button onClick={() => navigate("/collections")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Collections
          </Button>
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="container mx-auto p-6 text-center">
        <div className="bg-amber-50 p-6 rounded-lg mt-8 max-w-2xl mx-auto">
          <h2 className="text-amber-600 text-xl font-semibold mb-4">Collection Not Found</h2>
          <p className="text-gray-700 mb-4">The collection you're looking for doesn't exist or you don't have permission to view it.</p>
          <Button onClick={() => navigate("/collections")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Collections
          </Button>
        </div>
      </div>
    );
  }

  const placeholderColor = generatePlaceholderColor(collection.name);
  const isPublic = collection.isPublic !== false;

  return (
    <div className="container mx-auto p-6">
      <div className="mb-4">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => navigate("/collections")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Collections
        </Button>
      </div>

      <div className="bg-card rounded-lg p-6 shadow-sm mb-8">
        <div className="flex items-start gap-6">
          <div className={`h-24 w-24 rounded-lg overflow-hidden ${placeholderColor} flex-shrink-0`}>
            {collection.coverUrl ? (
              <img 
                src={collection.coverUrl} 
                alt={collection.name} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-3xl font-bold">
                {collection.name[0]?.toUpperCase() || "C"}
              </div>
            )}
          </div>

          <div className="flex-grow">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold">{collection.name}</h1>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="text-muted-foreground">
                          {isPublic ? (
                            <Globe className="h-5 w-5" />
                          ) : (
                            <EyeOff className="h-5 w-5" />
                          )}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        {isPublic ? "Public collection" : "Private collection"}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {collection.user && (
                  <div className="flex items-center mt-1 mb-3 gap-2">
                    <span className="text-sm text-muted-foreground">by</span>
                    <div className="flex items-center gap-1">
                      <Avatar className="h-5 w-5">
                        <AvatarImage src={collection.user.avatarUrl || ""} />
                        <AvatarFallback>
                          {collection.user.username?.[0]?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{collection.user.username}</span>
                    </div>
                  </div>
                )}

                <p className="text-muted-foreground max-w-2xl">
                  {collection.description || "No description provided"}
                </p>
              </div>

              <div className="flex space-x-2">
                {!collection.isOwner && isPublic && (
                  <Button
                    variant={collection.isFollowing ? "default" : "outline"}
                    size="sm"
                    onClick={() => setConfirmDialogOpen(true)}
                    className={collection.isFollowing ? 
                      "bg-primary text-primary-foreground hover:bg-primary/90" : 
                      "border-primary text-primary hover:bg-primary/10"
                    }
                  >
                    {collection.isFollowing ? (
                      <><BookmarkMinus className="h-4 w-4 mr-1" /> Unfollow</>
                    ) : (
                      <><BookmarkPlus className="h-4 w-4 mr-1" /> Follow</>
                    )}
                  </Button>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    toast({
                      title: "Link Copied",
                      description: "Collection link copied to clipboard",
                    });
                  }}
                >
                  <Share className="h-4 w-4 mr-1" /> Share
                </Button>
              </div>
            </div>

            <div className="mt-4">
              <Badge variant="outline" className="bg-muted/50">
                {collection.items?.length || 0} {collection.items?.length === 1 ? "cast" : "casts"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {collection.items && collection.items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collection.items.map((item) => (
            <CastCard 
              key={item.id} 
              cast={item.cast} 
              className="h-full"
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-card rounded-lg border border-border">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Eye className="h-12 w-12 opacity-20" />
            <h3 className="text-lg font-semibold">This collection is empty</h3>
            <p>There are no casts in this collection yet.</p>
          </div>
        </div>
      )}

      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {collection?.isFollowing ? "Unfollow Collection" : "Follow Collection"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {collection?.isFollowing 
                ? "Are you sure you want to unfollow this collection? You will no longer receive updates."
                : "Follow this collection to see updates in your following feed."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!user) {
                  window.location.href = "/login";
                  return;
                }
                
                try {
                  const response = await fetch(`/api/collections/${collectionId}/follows`, {
                    method: collection?.isFollowing ? 'DELETE' : 'POST',
                    credentials: 'include',
                  });
                  
                  if (!response.ok) {
                    throw new Error(`Failed to ${collection?.isFollowing ? 'unfollow' : 'follow'}`);
                  }
                  
                  // Invalidate the cache for this specific collection
                  const queryClient = window._queryClient;
                  if (queryClient) {
                    queryClient.invalidateQueries({ queryKey: [`/api/collections/${collectionId}`] });
                    queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
                  }
                  
                  toast({
                    title: collection?.isFollowing ? 'Unfollowed' : 'Following',
                    description: collection?.isFollowing 
                      ? 'You have unfollowed this collection' 
                      : 'You are now following this collection',
                  });
                } catch (error) {
                  console.error("Error:", error);
                  toast({
                    title: 'Error',
                    description: `Failed to ${collection?.isFollowing ? 'unfollow' : 'follow'} collection`,
                    variant: 'destructive',
                  });
                }
              }}
            >
              {collection?.isFollowing ? "Unfollow" : "Follow"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}