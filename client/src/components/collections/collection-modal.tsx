
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { useCollections } from "@/hooks/use-collections";
import { Loader2, Plus, Sparkles } from "lucide-react";
import type { Cast } from "@db/schema";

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
  const { collections, addToCollection, createCollection } = useCollections();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<'view' | 'create'>('view');

  const safeCast = cast || { thumbnailUrl: "" };

  const form = useForm<NewCollectionData>({
    defaultValues: {
      name: "",
      description: "",
      coverUrl: safeCast.thumbnailUrl || undefined,
    },
  });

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

  const hasCollections = collections && collections.length > 0;

  return (
    <Dialog 
      open={isOpen} 
      onOpenChange={(open) => {
        if (!open) {
          setMode('view');
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? "Create New Collection" : "Save to Collection"}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create' 
              ? "Create a new collection to organize your casts."
              : "Add this cast to an existing collection or create a new one."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {mode === 'create' ? (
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
                        <Input
                          {...field}
                          placeholder="My Awesome Collection"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="What's this collection about?"
                        />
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
                    onClick={() => setMode('view')}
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
  );
}
