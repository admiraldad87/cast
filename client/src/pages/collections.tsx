import { useCollections } from "@/hooks/use-collections";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState } from "react";
import { Trash } from 'lucide-react';
import { useUser } from "@/hooks/use-user";
import { usePermission } from "@/hooks/use-permission";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export default function Collections() {
  const { collections, isLoading, deleteCollection, followCollection, unfollowCollection } = useCollections();
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const { user } = useUser();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [collectionToDelete, setCollectionToDelete] = useState<number | null>(null);
  const canFollowCollections = usePermission('follow_collection');
  const { toast } = useToast();

  console.log('Collections page:', { canFollowCollections, user });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  const filteredCollections = collections?.filter((collection) =>
    filter === "all" ? true : collection.isMyCollection
  );

  const handleDeleteClick = (collectionId: number) => {
    setCollectionToDelete(collectionId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (collectionToDelete) {
      await deleteCollection(collectionToDelete);
      setDeleteDialogOpen(false);
      setCollectionToDelete(null);
    }
  };

  const handleFollowToggle = async (collection: any) => {
    try {
      if (collection.isFollowing) {
        await unfollowCollection(collection.id);
      } else {
        await followCollection(collection.id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  return (
    <>
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Collections</h1>
          {user && (
            <ToggleGroup
              type="single"
              value={filter}
              onValueChange={(value) => setFilter(value as "all" | "mine")}
            >
              <ToggleGroupItem value="all">All Collections</ToggleGroupItem>
              <ToggleGroupItem value="mine">My Collections</ToggleGroupItem>
            </ToggleGroup>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCollections?.map((collection) => (
            <div key={collection.id} className="border rounded-lg p-4 relative">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-semibold">{collection.name}</h2>
                <div className="flex gap-2">
                  {/* Only show follow button if:
                      1. Not the user's own collection
                      2. User has follow_collection permission */}
                  {!collection.isMyCollection && user && canFollowCollections && (
                    <Button
                      variant={collection.isFollowing ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleFollowToggle(collection)}
                    >
                      {collection.isFollowing ? 'Unfollow' : 'Follow'}
                    </Button>
                  )}
                  {collection.isMyCollection && (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDeleteClick(collection.id)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-gray-600 mb-4">{collection.description}</p>
              <div className="text-sm text-gray-500">
                <span>{collection.items?.length || 0} items</span>
                {collection.user && (
                  <span className="ml-2">by {collection.user.username}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Collection</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this collection? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}