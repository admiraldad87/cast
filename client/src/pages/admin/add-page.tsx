import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from "@/components/ui/textarea";
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function AdminAddPage() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [hasCustomCode, setHasCustomCode] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin/add-page')}`);
    return null;
  }

  const handleCreatePage = async () => {
    if (!title) {
      toast({
        title: "Error",
        description: "Please enter a page title",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch('/api/admin/pages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          title,
          description,
          hasCustomCode,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();

      toast({
        title: "Success",
        description: `Page "${title}" has been created successfully.`,
      });

      // If custom code is needed, show instructions
      if (hasCustomCode) {
        toast({
          title: "Next Steps",
          description: `Create a new file at: ${data.customCodePath}
            Follow the structure in the documentation displayed below.`,
          duration: 10000, // Show for 10 seconds
        });
      }

      // Clear the inputs
      setTitle('');
      setDescription('');
      setHasCustomCode(false);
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
            Create a new page with optional custom functionality. Pages are automatically added to the main menu.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Page Title</Label>
            <Input
              id="title"
              placeholder="Enter page title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              This will be displayed in the page header and menu
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (SEO)</Label>
            <Textarea
              id="description"
              placeholder="Enter page description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              This description will be used for SEO and meta tags
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="custom-code"
              checked={hasCustomCode}
              onCheckedChange={setHasCustomCode}
            />
            <div className="space-y-1">
              <Label htmlFor="custom-code">This page needs custom code</Label>
              <p className="text-sm text-muted-foreground">
                Enable this if you need to add custom React components or complex functionality
              </p>
            </div>
          </div>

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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Custom Code Instructions</CardTitle>
          <CardDescription>
            Follow these steps to add custom functionality to your page
          </CardDescription>
        </CardHeader>
        <CardContent className="prose dark:prose-invert">
          <h3>Steps to Add Custom Code:</h3>
          <ol className="list-decimal list-inside space-y-2">
            <li>After creating the page, a new file path will be shown in the success message</li>
            <li>Create that file with the following template:
              <pre className="p-4 mt-2 bg-muted rounded-md overflow-x-auto">
                {`import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';

// Title: Your Page Title
export default function YourPageName() {
  // Add your custom logic here
  const { data, isLoading } = useQuery({
    queryKey: ['/api/your-endpoint'],
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        {/* Add your JSX here */}
      </Card>
    </div>
  );
}`}
              </pre>
            </li>
            <li>The first line comment with "Title:" is required and will be used for the page title</li>
            <li>Add any necessary API routes in <code>server/routes/</code></li>
            <li>The page will automatically be added to the main menu</li>
            <li>You can manage page permissions in the admin dashboard</li>
          </ol>

          <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950 rounded-md">
            <h4 className="text-amber-800 dark:text-amber-200">Important Notes:</h4>
            <ul className="list-disc list-inside space-y-1 text-amber-700 dark:text-amber-300">
              <li>Always use shadcn components from @/components/ui/</li>
              <li>Use TanStack Query for data fetching</li>
              <li>Follow the existing styling patterns</li>
              <li>Test thoroughly before deployment</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}