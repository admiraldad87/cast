
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import Editor from '@monaco-editor/react';

export default function AdminPages() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPage, setSelectedPage] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [code, setCode] = useState('');

  const { data: pages } = useQuery({
    queryKey: ['admin-pages'],
    queryFn: async () => {
      const response = await fetch('/api/admin/pages');
      return response.json();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (pageId) => {
      const response = await fetch(`/api/admin/pages/${pageId}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete page');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-pages']);
      toast({ title: 'Success', description: 'Page deleted successfully' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await fetch(`/api/admin/pages/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to update page');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-pages']);
      toast({ title: 'Success', description: 'Page updated successfully' });
    }
  });

  const updateCodeMutation = useMutation({
    mutationFn: async ({ pageId, code }) => {
      const response = await fetch(`/api/admin/pages/${pageId}/code`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      if (!response.ok) throw new Error('Failed to update code');
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Code updated successfully' });
    }
  });

  const handleDelete = (pageId) => {
    if (window.confirm('Are you sure you want to delete this page?')) {
      deleteMutation.mutate(pageId);
    }
  };

  const handleEdit = (page) => {
    setSelectedPage(page);
    setEditMode(true);
  };

  const handleCodeEdit = async (pageId) => {
    const response = await fetch(`/api/admin/pages/${pageId}/code`);
    const data = await response.json();
    setCode(data.code);
    setSelectedPage({ ...selectedPage, id: pageId });
  };

  const handleSaveCode = () => {
    updateCodeMutation.mutate({ 
      pageId: selectedPage.id, 
      code 
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Page Manager</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {pages?.map((page) => (
              <Card key={page.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <h3 className="font-medium">{page.title}</h3>
                    <p className="text-sm text-muted-foreground">{page.description}</p>
                  </div>
                  <div className="space-x-2">
                    <Button onClick={() => handleCodeEdit(page.id)}>Edit Code</Button>
                    <Button onClick={() => handleEdit(page)}>Edit</Button>
                    <Button variant="destructive" onClick={() => handleDelete(page.id)}>Delete</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {editMode && selectedPage && (
        <Dialog open={editMode} onOpenChange={setEditMode}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Page</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label>Title</label>
                <Input
                  value={selectedPage.title}
                  onChange={(e) => setSelectedPage({ ...selectedPage, title: e.target.value })}
                />
              </div>
              <div>
                <label>Description</label>
                <Textarea
                  value={selectedPage.description}
                  onChange={(e) => setSelectedPage({ ...selectedPage, description: e.target.value })}
                />
              </div>
              <Button onClick={() => updateMutation.mutate({ 
                id: selectedPage.id, 
                data: { title: selectedPage.title, description: selectedPage.description }
              })}>
                Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {code && (
        <Dialog open={!!code} onOpenChange={() => setCode('')}>
          <DialogContent className="max-w-[800px] h-[600px]">
            <DialogHeader>
              <DialogTitle>Edit Code</DialogTitle>
            </DialogHeader>
            <div className="h-[450px]">
              <Editor
                height="100%"
                defaultLanguage="typescript"
                value={code}
                onChange={(value) => setCode(value)}
              />
            </div>
            <Button onClick={handleSaveCode}>Save Code</Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
