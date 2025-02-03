import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { useCollections } from '@/hooks/use-collections';
import { Loader2, Plus } from 'lucide-react';
import type { Cast } from '@db/schema';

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

export default function CollectionModal({ isOpen, onClose, cast }: CollectionModalProps) {
  const [mode, setMode] = useState<'select' | 'create'>('select');
  const { collections, createCollection, addToCollection } = useCollections();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<NewCollectionData>({
    defaultValues: {
      name: '',
      description: '',
      coverUrl: cast.thumbnailUrl || undefined,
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
      console.error('Failed to add to collection:', error);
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
      console.error('Failed to create collection:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Save to Collection</DialogTitle>
          <DialogDescription>
            Add this cast to an existing collection or create a new one.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {mode === 'select' ? (
            <div className="grid gap-4">
              {collections?.length === 0 ? (
                <div className="text-center space-y-4 py-4">
                  <h3 className="font-semibold text-lg">Create Your First Collection! 🎉</h3>
                  <p className="text-muted-foreground">
                    Start organizing your favorite casts by creating your very first collection.
                  </p>
                  <Button onClick={() => setMode('create')} className="bg-primary hover:bg-primary/90">
                    Create Collection
                  </Button>
                </div>
              ) : (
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
                    <SelectItem 
                      key={collection.id} 
                      value={collection.id.toString()}
                    >
                      {collection.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={() => setMode('create')}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create New Collection
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCreateCollection)} className="space-y-4">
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

                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setMode('select')}
                  >
                    Back
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      'Create & Add'
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}