import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Plus, Book, ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { Tutorial } from '../../../shared/schema';

export default function TutorialsPage() {
  const { toast } = useToast();
  
  const { data: tutorials, isLoading } = useQuery<Tutorial[]>({
    queryKey: ['/api/tutorials'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border-b pb-8">
        <div>
          <h1 className="text-4xl font-bold">Tutorials</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Create and manage interactive tutorials
          </p>
        </div>
        <Link href="/tutorials/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Tutorial
          </Button>
        </Link>
      </div>

      <div className="grid gap-4">
        {tutorials?.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            <Book className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No Tutorials Yet</h3>
            <p>Create your first tutorial to get started.</p>
          </Card>
        ) : (
          tutorials?.map((tutorial) => (
            <Link key={tutorial.id} href={`/tutorials/${tutorial.id}`}>
              <Card className="p-6 hover:bg-accent transition-colors cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold">{tutorial.title}</h3>
                    <p className="text-muted-foreground mt-1">
                      {tutorial.description}
                    </p>
                    <div className="flex items-center gap-4 mt-4">
                      <span className="text-sm text-muted-foreground">
                        {tutorial.steps?.length || 0} steps
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {tutorial.status}
                      </span>
                      {tutorial.totalReward > 0 && (
                        <span className="text-sm text-green-600 dark:text-green-400">
                          {tutorial.totalReward} Bass Coins
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}