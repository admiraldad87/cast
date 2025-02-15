import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import AdminLayout from '@/components/admin/layout';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminAddPage() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();
  const [pageName, setPageName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin/add-page')}`);
    return null;
  }

  const handleCreatePage = async () => {
    if (!pageName) {
      toast({
        title: "Error",
        description: "Please enter a page name",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch('/api/admin/create-page', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pageName }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      toast({
        title: "Success",
        description: `Page "${pageName}" has been created successfully.`,
      });

      // Clear the input
      setPageName('');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add New Page</CardTitle>
          <CardDescription>
            Create a new page with boilerplate code and API route
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Input
              placeholder="Enter page name..."
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              className="max-w-sm"
            />
            <Button onClick={handleCreatePage} disabled={isCreating}>
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Page"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
