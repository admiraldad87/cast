import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCasts } from '@/hooks/use-casts';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { X, Loader2 } from 'lucide-react';
import type { Cast, Category } from '@db/schema';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function CastForm() {
  const { createCast } = useCasts();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  const form = useForm<Partial<Cast>>({
    defaultValues: {
      title: '',
      url: '',
      description: '',
      categoryId: undefined,
      tags: [],
      thumbnailUrl: '',
    },
  });

  const handleThumbnailChange = (url: string) => {
    setThumbnailPreview(url);
    form.setValue('thumbnailUrl', url);
  };

  async function onSubmit(data: Partial<Cast>) {
    try {
      setIsLoading(true);
      await createCast({
        ...data,
        tags,
      });
      toast({
        title: 'Success! 🎣',
        description: 'Your cast has been shared with the community.',
      });
      form.reset();
      setTags([]);
      setThumbnailPreview('');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to share your cast. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.currentTarget.value) {
      e.preventDefault();
      const newTag = e.currentTarget.value.trim().toLowerCase();
      if (newTag && !tags.includes(newTag) && tags.length < 5) {
        setTags([...tags, newTag]);
        e.currentTarget.value = '';
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Give your cast a catchy title..." 
                  {...field} 
                  className="text-lg"
                />
              </FormControl>
              <FormDescription>
                Make it descriptive and engaging
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Video URL</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Paste your YouTube, TikTok, or other video URL..." 
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Share your fishing video from YouTube, TikTok, or other platforms
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="thumbnailUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Thumbnail URL</FormLabel>
              <FormControl>
                <div className="space-y-2">
                  <Input 
                    placeholder="Add a thumbnail image URL..." 
                    onChange={(e) => handleThumbnailChange(e.target.value)}
                    value={field.value || ''}
                  />
                  {thumbnailPreview && (
                    <div className="relative w-40 h-24 rounded-md overflow-hidden">
                      <img 
                        src={thumbnailPreview} 
                        alt="Thumbnail preview" 
                        className="object-cover w-full h-full"
                        onError={() => setThumbnailPreview('')}
                      />
                    </div>
                  )}
                </div>
              </FormControl>
              <FormDescription>
                Add an eye-catching thumbnail for your cast
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value?.toString()}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select fishing category">
                      {field.value && categories?.find(c => c.id.toString() === field.value) && (
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage 
                              src={categories.find(c => c.id.toString() === field.value)?.imageUrl} 
                              alt="Category icon" 
                            />
                            <AvatarFallback>🎣</AvatarFallback>
                          </Avatar>
                          <span>{categories.find(c => c.id.toString() === field.value)?.name}</span>
                        </div>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories?.map((category) => (
                    <SelectItem 
                      key={category.id} 
                      value={category.id.toString()}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={category.imageUrl} alt={category.name} />
                          <AvatarFallback>🎣</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span>{category.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {category.description}
                          </span>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                Choose the most relevant category for your content
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormItem>
          <FormLabel>Tags</FormLabel>
          <FormControl>
            <div className="space-y-2">
              <Input
                placeholder="Add up to 5 tags (press Enter after each tag)..."
                onKeyDown={handleTagInput}
                disabled={tags.length >= 5}
              />
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm flex items-center gap-2 animate-in fade-in"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-destructive focus:outline-none"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </FormControl>
          <FormDescription>
            Add relevant tags to help others discover your content
          </FormDescription>
        </FormItem>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Describe your fishing experience, techniques used, location details..." 
                  className="min-h-[120px]"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Share the details that make your cast unique and helpful
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button 
          type="submit" 
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sharing your cast...
            </>
          ) : (
            'Share Cast'
          )}
        </Button>
      </form>
    </Form>
  );
}