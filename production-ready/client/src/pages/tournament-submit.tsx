import { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { 
  ArrowLeft,
  Camera,
  MapPin,
  Fish,
  Scale,
  Clock,
  Upload,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

const catchSubmissionSchema = z.object({
  species: z.string().min(1, 'Species is required'),
  length: z.coerce.number().min(0.1, 'Length must be at least 0.1 inches'),
  weight: z.coerce.number().min(0.01, 'Weight must be at least 0.01 lbs'),
  location: z.string().min(1, 'Location is required'),
  lureUsed: z.string().optional(),
  notes: z.string().optional(),
  photoUrl: z.string().optional(),
});

type CatchSubmissionFormValues = z.infer<typeof catchSubmissionSchema>;

interface Tournament {
  id: number;
  name: string;
  status: string;
  startDate: string;
  endDate: string;
}

interface CatchSubmission {
  id: number;
  species: string;
  length: number;
  weight: number;
  location: string;
  submittedAt: string;
  status: string;
}

export default function TournamentSubmitPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const tournamentId = id ? parseInt(id) : null;

  // Fetch tournament data
  const { data: tournament, isLoading: tournamentLoading } = useQuery<Tournament>({
    queryKey: ['/api/tournaments', tournamentId],
    enabled: !!tournamentId,
  });

  // Fetch user's previous submissions
  const { data: submissions = [], isLoading: submissionsLoading } = useQuery<CatchSubmission[]>({
    queryKey: ['/api/tournaments', tournamentId, 'my-submissions'],
    enabled: !!tournamentId,
  });

  // Form setup
  const form = useForm<CatchSubmissionFormValues>({
    resolver: zodResolver(catchSubmissionSchema),
    defaultValues: {
      species: '',
      length: 0,
      weight: 0,
      location: '',
      lureUsed: '',
      notes: '',
      photoUrl: '',
    },
  });

  // Submit catch mutation
  const submitCatchMutation = useMutation({
    mutationFn: async (data: CatchSubmissionFormValues) => {
      return await apiRequest(`/api/tournaments/${tournamentId}/submit-catch`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Catch Submitted Successfully!",
        description: "Your catch has been recorded and is pending verification.",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments', tournamentId] });
      setIsSubmitting(false);
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Unable to submit catch. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    },
  });

  const onSubmit = (data: CatchSubmissionFormValues) => {
    setIsSubmitting(true);
    submitCatchMutation.mutate(data);
  };

  if (tournamentLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="space-y-6">
          <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-8">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">Tournament Not Found</p>
            <p className="text-gray-500 mb-4">The tournament you're looking for doesn't exist or may have been removed.</p>
            <Button onClick={() => setLocation('/tournaments')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tournaments
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (tournament.status !== 'in-progress') {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-8">
            <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">Tournament Not Active</p>
            <p className="text-gray-500 mb-4">
              This tournament is not currently accepting catch submissions.
            </p>
            <Button onClick={() => setLocation(`/tournament/${tournamentId}`)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tournament
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" onClick={() => setLocation(`/tournament/${tournamentId}`)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tournament
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Submit Catch</h1>
          <p className="text-gray-500">{tournament.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Submission Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Fish className="h-5 w-5" />
                Record Your Catch
              </CardTitle>
              <CardDescription>
                Fill out the details of your catch. All fields marked with * are required.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="species"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fish Species *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select species" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="largemouth-bass">Largemouth Bass</SelectItem>
                              <SelectItem value="smallmouth-bass">Smallmouth Bass</SelectItem>
                              <SelectItem value="spotted-bass">Spotted Bass</SelectItem>
                              <SelectItem value="striped-bass">Striped Bass</SelectItem>
                              <SelectItem value="white-bass">White Bass</SelectItem>
                              <SelectItem value="northern-pike">Northern Pike</SelectItem>
                              <SelectItem value="muskie">Muskie</SelectItem>
                              <SelectItem value="walleye">Walleye</SelectItem>
                              <SelectItem value="crappie">Crappie</SelectItem>
                              <SelectItem value="bluegill">Bluegill</SelectItem>
                              <SelectItem value="catfish">Catfish</SelectItem>
                              <SelectItem value="trout">Trout</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            Location *
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., North shore, near bridge" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="length"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Scale className="h-4 w-4" />
                            Length (inches) *
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.1" 
                              placeholder="0.0" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Scale className="h-4 w-4" />
                            Weight (lbs) *
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="lureUsed"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lure/Bait Used</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Spinnerbait, Texas rig worm" {...field} />
                        </FormControl>
                        <FormDescription>
                          Optional: What lure or bait did you use to catch this fish?
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="photoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Camera className="h-4 w-4" />
                          Photo URL
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="https://..." {...field} />
                        </FormControl>
                        <FormDescription>
                          Optional: Link to a photo of your catch for verification
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Any additional details about your catch..."
                            rows={3}
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Optional: Weather conditions, time of day, technique used, etc.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    size="lg" 
                    className="w-full"
                    disabled={isSubmitting || submitCatchMutation.isPending}
                  >
                    {isSubmitting ? (
                      <>
                        <Upload className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Fish className="h-4 w-4 mr-2" />
                        Submit Catch
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        {/* Previous Submissions */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Your Submissions
              </CardTitle>
              <CardDescription>
                Catches you've submitted for this tournament
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submissionsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              ) : submissions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Fish className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No submissions yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {submissions.map((submission) => (
                    <div key={submission.id} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-sm">{submission.species}</h4>
                        <span className={`text-xs px-2 py-1 rounded ${
                          submission.status === 'approved' ? 'bg-green-100 text-green-700' :
                          submission.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {submission.status}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 space-y-1">
                        <p>Length: {submission.length}"</p>
                        <p>Weight: {submission.weight} lbs</p>
                        <p>Location: {submission.location}</p>
                        <p>Submitted: {new Date(submission.submittedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}