import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

// Review form schema with validation
const reviewSchema = z.object({
  rating: z.number().min(1, 'Please select a rating').max(5),
  title: z.string().optional(),
  review: z.string().min(10, 'Review must be at least 10 characters').max(1000, 'Review cannot exceed 1000 characters'),
  pros: z.string().optional(),
  cons: z.string().optional(),
  creekId: z.number().optional(),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

interface LureReviewFormProps {
  lureId: number;
  onSuccess: () => void;
}

export function LureReviewForm({ lureId, onSuccess }: LureReviewFormProps) {
  const { toast } = useToast();
  const [selectedRating, setSelectedRating] = useState<number>(0);
  
  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 0,
      title: '',
      review: '',
      pros: '',
      cons: '',
    },
  });

  const handleRatingClick = (rating: number) => {
    setSelectedRating(rating);
    form.setValue('rating', rating);
  };

  const onSubmit = async (data: ReviewFormValues) => {
    try {
      const response = await fetch(`/api/lures/${lureId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast({
          title: 'Review Submitted',
          description: 'Thank you for your review!',
        });
        onSuccess();
      } else {
        const errorData = await response.json();
        toast({
          title: 'Failed to Submit Review',
          description: errorData.error || 'An error occurred while submitting your review.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while submitting your review.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="bg-muted/30 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-4">Write Your Review</h3>
          
          <FormField
            control={form.control}
            name="rating"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rating</FormLabel>
                <FormControl>
                  <div className="flex gap-1 text-2xl">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <span
                        key={rating}
                        onClick={() => handleRatingClick(rating)}
                        className={`cursor-pointer transition-colors ${
                          rating <= selectedRating ? 'text-amber-500' : 'text-muted-foreground'
                        }`}
                      >
                        {rating <= selectedRating ? '★' : '☆'}
                      </span>
                    ))}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Review Title (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="Summarize your experience" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="review"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Your Review</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Share your experience with this lure" 
                    className="min-h-[100px]"
                    {...field} 
                  />
                </FormControl>
                <FormDescription>
                  Minimum 10 characters
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="pros"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pros (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="What did you like about it?" 
                      className="min-h-[80px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="cons"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cons (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="What could be improved?" 
                      className="min-h-[80px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" type="button" onClick={onSuccess}>
              Cancel
            </Button>
            <Button type="submit">
              Submit Review
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}