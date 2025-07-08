import { useCollections } from "@/hooks/use-collections";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState } from "react";
import { PlusCircle } from 'lucide-react';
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
import CollectionCard from "@/components/collections/collection-card";
import CreateCollectionModal from "@/components/collections/create-collection-modal";

export default function Collections() {
  const { collections, isLoading, deleteCollection } = useCollections();
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const { user } = useUser();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [collectionToDelete, setCollectionToDelete] = useState<number | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const canFollowCollections = usePermission('follow_collection');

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

  return (
    <>
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <h1 className="text-2xl font-bold mr-4">Collections</h1>
            {user && (
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
                onClick={() => setCreateModalOpen(true)}
              >
                <PlusCircle className="h-4 w-4" />
                New Collection
              </Button>
            )}
          </div>
          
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
            <CollectionCard
              key={collection.id}
              collection={collection}
              canFollow={!!user && canFollowCollections && !collection.isMyCollection}
              isOwner={!!collection.isMyCollection}
              onDeleteClick={handleDeleteClick}
              className="h-full"
            />
          ))}
        </div>
      </div>

      {/* Delete confirmation dialog */}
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

      {/* Create collection modal */}
      <CreateCollectionModal 
        isOpen={createModalOpen} 
        onClose={() => setCreateModalOpen(false)} 
      />
    </>
  );
}