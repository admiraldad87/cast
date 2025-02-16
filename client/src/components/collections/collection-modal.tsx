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
import { Plus, Loader2, Trash } from "lucide-react"; // Added Trash icon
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
    deleteCollection, // Added deleteCollection function
  } = useCollections();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"view" | "create">("view");
  const [open, setOpen] = useState(false); //State for alert dialog
  const [deletingCollectionId, setDeletingCollectionId] = useState<number | null>(null); //State for the ID of the collection to delete

  const safeCast = cast || { thumbnailUrl: "" };

  const form = useForm<NewCollectionData>({
    defaultValues: {
      name: "",
      description: "",
      coverUrl: safeCast.thumbnailUrl || undefined,
    },
  });

  async function handleRemoveFromCollection(collectionId: string) {
    try {
      setIsSubmitting(true);
      await removeFromCollection({
        collectionId: parseInt(collectionId),
        castId: cast.id,
      });
      onClose();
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
        await deleteCollection(deletingCollectionId);
        setOpen(false);
        // You might want to refresh the collections list here.
      } catch (error) {
        console.error("Failed to delete collection:", error);
        // Handle error appropriately, e.g., show a message to the user
      } finally {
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
              <div className="grid gap-4">
                {hasCollections ? (
                  <Select onValueChange={handleAddToCollection}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Add To Your Existing Collection" />
                    </SelectTrigger>
                    <SelectContent>
                      {collections.map((collection) => (
                        <SelectItem
                          key={collection.id}
                          value={collection.id.toString()}
                        >
                          {collection.name}
                          <Button variant={"ghost"} onClick={()=> {setOpen(true); setDeletingCollectionId(collection.id)}} className="ml-2">
                            <Trash/>
                          </Button>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
                <Button
                  variant="outline"
                  onClick={() => setMode("create")}
                  className="w-full bg-[#FF6B00] text-white hover:bg-[#FF6B00]/90"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Collection
                </Button>
              </div>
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
                      {collections.map((collection) => (
                        <SelectItem
                          key={collection.id}
                          value={collection.id.toString()}
                        >
                          {collection.name}
                          <Button variant={"ghost"} onClick={()=> {setOpen(true); setDeletingCollectionId(collection.id)}} className="ml-2">
                            <Trash/>
                          </Button>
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

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Collection?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this collection? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}