import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useCollections } from "@/hooks/use-collections";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Plus, Loader2 } from "lucide-react"; 
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";


interface CollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  cast: Cast & {
    creator?: {
      name?: string;
      avatarUrl?: string;
    };
  };
}

type NewCollectionData = {
  name: string;
  description?: string;
  coverUrl?: string;
};

export default function CollectionModal({
  isOpen,
  onClose,
  cast,
}: CollectionModalProps) {
  const {
    collections,
    addToCollection,
    createCollection,
    removeFromCollection,
    deleteCollection, 
  } = useCollections();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"view" | "create">("view");
  const [open, setOpen] = useState(false); 
  const [deletingCollectionId, setDeletingCollectionId] = useState<number | null>(null); 

  const safeCast = cast || { thumbnailUrl: "" };

  const form = useForm<NewCollectionData>({
    defaultValues: {
      name: "",
      description: "",
      coverUrl: safeCast.thumbnailUrl || undefined,
    },
  });

  async function handleRemoveFromCollection(collectionId: number) {
    try {
      setIsSubmitting(true);
      const result = await removeFromCollection.mutateAsync({
        collectionId,
        castId: cast.id,
      });
      console.log("Successfully removed from collection:", result);
    } catch (error) {
      console.error("Failed to remove from collection:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddToCollection(collectionId: string) {
    try {
      setIsSubmitting(true);
      await addToCollection({
        collectionId: parseInt(collectionId),
        castId: cast.id,
      });
      onClose();
    } catch (error) {
      console.error("Failed to add to collection:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCreateCollection(data: NewCollectionData) {
    try {
      setIsSubmitting(true);
      const newCollection = await createCollection(data);
      await addToCollection({
        collectionId: newCollection.id,
        castId: cast.id,
      });
      onClose();
    } catch (error) {
      console.error("Failed to create collection:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleDelete = async () => {
    if (deletingCollectionId) {
      try {
        setIsSubmitting(true);
        await deleteCollection(deletingCollectionId);
        setOpen(false);
        onClose();
      } catch (error) {
        console.error("Failed to delete collection:", error);
      } finally {
        setIsSubmitting(false);
        setDeletingCollectionId(null);
      }
    }
  };


  const hasCollections = collections && collections.length > 0;

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            setMode("view");
            onClose();
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "Create New Collection" : "Manage Collection"}
            </DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Create a new collection to organize your casts."
                : "Manage your existing collections."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {mode === "view" ? (
              <>
                {/* Show collections that already contain this cast */}
                {collections && collections.some(collection => 
                  collection.items?.some(item => item.castId === cast.id)
                ) && (
                  <div className="grid grid-cols-4 items-start gap-4 mb-4">
                    <Label className="text-right mt-2">
                      In collections
                    </Label>
                    <div className="col-span-3 space-y-2">
                      {collections
                        .filter(collection => 
                          collection.items?.some(item => item.castId === cast.id)
                        )
                        .map(collection => (
                          <div key={collection.id} className="flex justify-between items-center p-2 border rounded">
                            <span>{collection.name}</span>
                            <Button 
                              variant="destructive" 
                              size="sm" 
                              onClick={() => handleRemoveFromCollection(collection.id)}
                              disabled={isSubmitting}
                            >
                              Remove
                            </Button>
                          </div>
                        ))}
                          <div key={collection.id} className="flex items-center justify-between p-2 border rounded-md">
                            <span>{collection.name}</span>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleRemoveFromCollection(collection.id)}
                              disabled={isSubmitting}
                            >
                              Remove
                            </Button>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="collection" className="text-right">
                    Add to
                  </Label>
                  <div className="col-span-3">
                    <Select onValueChange={handleAddToCollection}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Add To Your Existing Collection" />
                      </SelectTrigger>
                      <SelectContent>
                        {collections?.map((collection) => (
                          <SelectItem
                            key={collection.id}
                            value={collection.id.toString()}
                          >
                            {collection.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setMode("create")}
                  className="w-full bg-[#FF6B00] text-white hover:bg-[#FF6B00]/90"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Collection
                </Button>
              </>
            ) : mode === "create" ? (
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(handleCreateCollection)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Collection Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="My Awesome Collection" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => setMode("view")}
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Collection"
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            ) : (
              <div className="grid gap-4">
                {hasCollections && (
                  <Select onValueChange={handleAddToCollection}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a collection" />
                    </SelectTrigger>
                    <SelectContent>
                      {collections?.map((collection) => (
                        <SelectItem
                          key={collection.id}
                          value={collection.id.toString()}
                        >
                          {collection.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Button
                  variant="outline"
                  onClick={() => setMode("create")}
                  className="w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Collection
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-red-500">⚠️</span> Delete Collection?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this collection? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse sm:flex-row gap-2 justify-end">
            <Button 
              variant="outline" 
              onClick={() => setOpen(false)}
              className="sm:mt-0 mt-2"
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              className="sm:ml-2"
            >
              Delete Collection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}