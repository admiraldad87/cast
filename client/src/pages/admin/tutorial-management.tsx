import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OnboardingTutorial } from '@/components/tutorial/onboarding-tutorial';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';

export default function TutorialManagement() {
  const [showTutorial, setShowTutorial] = useState(false);
  const [selectedTutorialId, setSelectedTutorialId] = useState(1); // Default to onboarding tutorial
  const queryClient = useQueryClient();

  // Fetch tutorials list
  const { data: tutorials, isLoading: loadingTutorials } = useQuery({
    queryKey: ['/api/tutorials/list'],
    queryFn: async () => {
      const response = await fetch('/api/tutorials/list');
      if (!response.ok) {
        throw new Error('Failed to fetch tutorials');
      }
      return response.json();
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Reset tutorial progress mutation
  const resetTutorialMutation = useMutation({
    mutationFn: async (tutorialId: number) => {
      return apiRequest(`/api/tutorials/reset`, {
        method: 'POST',
        data: { tutorialId }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status'] });
      toast({
        title: 'Tutorial progress reset',
        description: 'You can now view the tutorial again',
      });
      // Show the tutorial after reset
      setShowTutorial(true);
    },
    onError: (error) => {
      console.error('Error resetting tutorial progress:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset tutorial progress',
        variant: 'destructive',
      });
    }
  });

  const handleResetAndView = (tutorialId: number) => {
    setSelectedTutorialId(tutorialId);
    resetTutorialMutation.mutate(tutorialId);
  };

  const handleViewTutorial = (tutorialId: number) => {
    setSelectedTutorialId(tutorialId);
    setShowTutorial(true);
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Tutorial Management</h1>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Test Onboarding Tutorial</CardTitle>
          <CardDescription>
            Preview and test the onboarding experience for new users
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex gap-4">
              <Button 
                onClick={() => handleViewTutorial(1)} 
                variant="outline"
              >
                View Tutorial
              </Button>
              <Button 
                onClick={() => handleResetAndView(1)}
                disabled={resetTutorialMutation.isPending}
              >
                {resetTutorialMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Resetting...
                  </>
                ) : (
                  'Reset & View Tutorial'
                )}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              "View Tutorial" shows the tutorial without resetting your progress. <br />
              "Reset & View Tutorial" clears your progress and shows the tutorial as if you're a new user.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Display available tutorials */}
      <Card>
        <CardHeader>
          <CardTitle>Available Tutorials</CardTitle>
          <CardDescription>
            List of all tutorials in the system
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingTutorials ? (
            <div className="flex justify-center p-4">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <div className="grid gap-4">
              {tutorials?.length > 0 ? (
                tutorials.map((tutorial: any) => (
                  <div 
                    key={tutorial.id} 
                    className="p-4 border rounded-lg flex justify-between items-center"
                  >
                    <div>
                      <h3 className="font-medium">{tutorial.title}</h3>
                      <p className="text-sm text-muted-foreground">{tutorial.description}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleViewTutorial(tutorial.id)}
                    >
                      View
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  No tutorials found in the system
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Render the tutorial modal */}
      {showTutorial && (
        <OnboardingTutorial
          open={showTutorial}
          onOpenChange={setShowTutorial}
          autoStart={true}
          tutorialId={selectedTutorialId}
        />
      )}
    </div>
  );
}