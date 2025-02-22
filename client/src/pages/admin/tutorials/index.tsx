import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import type { Tutorial } from '../../../../shared/schema';
import { useToast } from '@/hooks/use-toast';

export default function AdminTutorialsPage() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: tutorials, isLoading, error } = useQuery<Tutorial[]>({
    queryKey: ['/api/admin/tutorials'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    toast({
      title: "Error loading tutorials",
      description: "There was a problem loading the tutorials. Please try again.",
      variant: "destructive",
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border-b pb-8">
        <div>
          <h1 className="text-4xl font-bold">Tutorial Management</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Create and manage interactive tutorials for user onboarding and feature launches
          </p>
        </div>
        <Button onClick={() => setLocation('/admin/tutorials/new')}>
          <Plus className="w-4 h-4 mr-2" />
          Create Tutorial
        </Button>
      </div>

      <div className="grid gap-6">
        {tutorials?.map((tutorial) => (
          <Card key={tutorial.id} className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold">{tutorial.title}</h3>
                <p className="text-muted-foreground mt-1">{tutorial.description}</p>
                <div className="flex items-center gap-4 mt-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    tutorial.status === 'published' ? 'bg-green-100 text-green-800' :
                    tutorial.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {tutorial.status}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Required Role: {tutorial.requiredRole}
                  </span>
                  {tutorial.isOnboarding && (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      Onboarding Tutorial
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground">
                  Reward: {tutorial.totalReward} Bass Coins
                </div>
                <Button
                  variant="outline"
                  onClick={() => setLocation(`/admin/tutorials/${tutorial.id}/edit`)}
                >
                  Edit Tutorial
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {tutorials?.length === 0 && (
          <Card className="p-6 text-center text-muted-foreground">
            No tutorials found. Create your first tutorial to get started.
          </Card>
        )}
      </div>
    </div>
  );
}