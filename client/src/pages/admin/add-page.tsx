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
          description: `Create a new file at: ${data.customCodePath}\n
            Follow the structure in the documentation displayed below.`,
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
            Create a new page with optional custom functionality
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
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description (SEO)</Label>
            <Textarea
              id="description"
              placeholder="Enter page description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="custom-code"
              checked={hasCustomCode}
              onCheckedChange={setHasCustomCode}
            />
            <Label htmlFor="custom-code">This page needs custom code</Label>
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
          <ol>
            <li>Create a new file in <code>client/src/pages/</code> with the slugified page name</li>
            <li>Use the following template:
              <pre>{`import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';

export default function YourPageName() {
  // Add your custom logic here
  return (
    <div className="space-y-4">
      <h1>Your Page Title</h1>
      {/* Add your JSX here */}
    </div>
  );
}`}</pre>
            </li>
            <li>Add any necessary API routes in <code>server/routes/</code></li>
            <li>Update permissions if needed in the admin dashboard</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
