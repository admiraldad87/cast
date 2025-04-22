
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Pencil, Plus, Trash2, MoveVertical } from 'lucide-react';
import AdminLayout from '@/components/admin/layout';

interface FAQItem {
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
  const [editingItem, setEditingItem] = useState<FAQItem | null>(null);

  const { data: faqs } = useQuery({
    queryKey: ['faqs'],
    queryFn: async () => {
      const response = await fetch('/api/admin/faqs');
      if (!response.ok) {
        throw new Error('Failed to fetch FAQs');
      }
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    }
  });

  const addFAQMutation = useMutation({
    mutationFn: async (newFAQ: Omit<FAQItem, 'id'>) => {
      const response = await fetch('/api/admin/faqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFAQ),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ added successfully' });
      setIsDialogOpen(false);
    },
  });

  const updateFAQMutation = useMutation({
    mutationFn: async (faq: FAQItem) => {
      const response = await fetch(`/api/admin/faqs/${faq.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(faq),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ updated successfully' });
      setIsDialogOpen(false);
    },
  });

  const deleteFAQMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/faqs/${id}`, {
        method: 'DELETE',
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ deleted successfully' });
    },
  });

  return (
    <AdminLayout>
      <div className="container py-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">FAQ Management</h2>
          <Button onClick={() => {
            setEditingItem(null);
            setIsDialogOpen(true);
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Add FAQ
          </Button>
        </div>

        <div className="space-y-6">
          {faqs?.map((faq: FAQItem) => (
            <div key={faq.id} className="border p-4 rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{faq.question}</h3>
                  <p className="text-muted-foreground mt-1">{faq.answer}</p>
                  <p className="text-sm text-muted-foreground mt-2">Category: {faq.category}</p>
                </div>
                <div className="flex gap-2">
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
                    onClick={() => deleteFAQMutation.mutate(faq.id)}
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

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingItem ? 'Edit FAQ' : 'Add New FAQ'}</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const data = {
                  category: formData.get('category') as string,
                  question: formData.get('question') as string,
                  answer: formData.get('answer') as string,
                  order: editingItem?.order || 0,
                };

                if (editingItem) {
                  updateFAQMutation.mutate({ ...data, id: editingItem.id });
                } else {
                  addFAQMutation.mutate(data);
                }
              }}
              className="space-y-4"
            >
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
