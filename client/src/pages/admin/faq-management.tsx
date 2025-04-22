
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Pencil, Plus, Trash2, MoveVertical } from 'lucide-react';
import AdminLayout from '@/components/admin/layout';

interface FAQ {
  id: number;
  category: string;
  question: string;
  answer: string;
  order: number;
}

export default function FAQManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FAQ | null>(null);

  // Fetch FAQs
  const { data: faqs, isLoading } = useQuery<FAQ[]>({
    queryKey: ['faqs'],
    queryFn: async () => {
      const response = await fetch('/api/admin/faqs');
      if (!response.ok) {
        throw new Error('Failed to fetch FAQs');
      }
      return response.json();
    }
  });

  // Add FAQ mutation
  const addFAQ = useMutation({
    mutationFn: async (data: Omit<FAQ, 'id'>) => {
      const response = await fetch('/api/admin/faqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Failed to add FAQ');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ added successfully' });
      setIsDialogOpen(false);
    },
    onError: () => {
      toast({ 
        description: 'Failed to add FAQ', 
        variant: 'destructive' 
      });
    }
  });

  // Update FAQ mutation
  const updateFAQ = useMutation({
    mutationFn: async (data: FAQ) => {
      const response = await fetch(`/api/admin/faqs/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Failed to update FAQ');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ updated successfully' });
      setIsDialogOpen(false);
    },
    onError: () => {
      toast({ 
        description: 'Failed to update FAQ', 
        variant: 'destructive' 
      });
    }
  });

  // Delete FAQ mutation
  const deleteFAQ = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/faqs/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete FAQ');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ deleted successfully' });
    },
    onError: () => {
      toast({ 
        description: 'Failed to delete FAQ', 
        variant: 'destructive' 
      });
    }
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      category: formData.get('category') as string,
      question: formData.get('question') as string,
      answer: formData.get('answer') as string,
      order: editingItem?.order || 0,
    };

    if (editingItem) {
      updateFAQ.mutate({ ...data, id: editingItem.id });
    } else {
      addFAQ.mutate(data);
    }
  };

  // Group FAQs by category
  const groupedFAQs = faqs?.reduce((acc, faq) => {
    if (!acc[faq.category]) {
      acc[faq.category] = [];
    }
    acc[faq.category].push(faq);
    return acc;
  }, {} as Record<string, FAQ[]>) || {};

  return (
    <AdminLayout>
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">FAQ Management</h1>
          <Button onClick={() => {
            setEditingItem(null);
            setIsDialogOpen(true);
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Add FAQ
          </Button>
        </div>

        {isLoading ? (
          <div>Loading FAQs...</div>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedFAQs).map(([category, items]) => (
              <div key={category} className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-4">{category}</h2>
                <div className="space-y-4">
                  {items.map((faq) => (
                    <div key={faq.id} className="border rounded p-4 bg-card">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold">{faq.question}</h3>
                          <p className="text-muted-foreground mt-1">{faq.answer}</p>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => {
                              setEditingItem(faq);
                              setIsDialogOpen(true);
                            }}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => deleteFAQ.mutate(faq.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="icon">
                            <MoveVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingItem ? 'Edit FAQ' : 'Add New FAQ'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Category</label>
                <Input
                  name="category"
                  defaultValue={editingItem?.category}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">Question</label>
                <Input
                  name="question"
                  defaultValue={editingItem?.question}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">Answer</label>
                <Textarea
                  name="answer"
                  defaultValue={editingItem?.answer}
                  required
                  rows={4}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingItem ? 'Update' : 'Add'} FAQ
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
