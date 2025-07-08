import React, { useState, useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Pencil, 
  Plus, 
  Trash2, 
  MoveUp, 
  MoveDown, 
  FileQuestion,
  Layers,
  HelpCircle,
  Search,
  EyeIcon,
  EyeOffIcon,
  LucideIcon
} from 'lucide-react';
import AdminLayout from '@/components/admin/layout';

// Icons for different FAQ categories
import { 
  FiHome, 
  FiSettings, 
  FiDollarSign, 
  FiInfo, 
  FiUsers, 
  FiMap,
  FiPhone,
  FiShield,
  FiTool,
  FiActivity
} from 'react-icons/fi';

// Enhanced FAQ interface aligned with our database schema
interface FAQ {
  id: number;
  category: string;
  question: string;
  answer: string;
  order: number;
  icon?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

// Type for our form data
interface FAQFormData {
  category: string;
  question: string;
  answer: string;
  order: string | number; // Changed to string | number
  icon?: string;
  isPublished: boolean;
}

// A mapping of category names to icons
const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Getting Started': <FiHome className="h-5 w-5" />,
  'Account Settings': <FiSettings className="h-5 w-5" />,
  'Billing': <FiDollarSign className="h-5 w-5" />,
  'Technical Help': <FiTool className="h-5 w-5" />,
  'Creek Data': <FiActivity className="h-5 w-5" />,
  'Features': <FiInfo className="h-5 w-5" />,
  'Community': <FiUsers className="h-5 w-5" />,
  'Locations': <FiMap className="h-5 w-5" />,
  'Contact': <FiPhone className="h-5 w-5" />,
  'Privacy': <FiShield className="h-5 w-5" />,
};

// Available categories to select from
const CATEGORIES = [
  'Getting Started',
  'Account Settings',
  'Billing',
  'Technical Help',
  'Creek Data',
  'Features',
  'Community',
  'Locations',
  'Contact',
  'Privacy',
];

export default function FAQManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FAQ | null>(null);
  const [selectedTab, setSelectedTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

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

  // Initialize form values
  const initialFormValues: FAQFormData = {
    category: CATEGORIES[0],
    question: '',
    answer: '',
    order: '0', // Changed to string
    icon: '',
    isPublished: true
  };

  const [formValues, setFormValues] = useState<FAQFormData>(initialFormValues);

  // Reset form when editing item changes
  useEffect(() => {
    if (editingItem) {
      setFormValues({
        category: editingItem.category,
        question: editingItem.question,
        answer: editingItem.answer,
        order: editingItem.order, //Keep as number for editing
        icon: editingItem.icon,
        isPublished: editingItem.isPublished
      });
    } else {
      setFormValues(initialFormValues);
    }
  }, [editingItem]);

  // Handle form field changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormValues(prev => ({ ...prev, [name]: value }));
  };

  // Handle select field changes
  const handleSelectChange = (name: string, value: string) => {
    setFormValues(prev => ({ ...prev, [name]: value }));
  };

  // Handle toggle changes
  const handleToggleChange = (name: string, checked: boolean) => {
    setFormValues(prev => ({ ...prev, [name]: checked }));
  };

  // Add FAQ mutation
  const addFAQ = useMutation({
    mutationFn: async (newFAQ: FAQFormData) => {
      const faqData = {
        ...newFAQ,
        order: Number(newFAQ.order) || 0
      };
      const response = await fetch('/api/admin/faqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(faqData),
      });
      if (!response.ok) {
        throw new Error('Failed to create FAQ');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
      toast({ description: 'FAQ added successfully' });
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ 
        description: `Failed to add FAQ: ${error.message}`, 
        variant: 'destructive' 
      });
    }
  });

  // Update FAQ mutation
  const updateFAQ = useMutation({
    mutationFn: async (data: FAQFormData & { id: number }) => {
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
    onError: (error: any) => {
      toast({ 
        description: `Failed to update FAQ: ${error.message}`, 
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
      setDeleteAlertOpen(false);
      setItemToDelete(null);
    },
    onError: (error: any) => {
      toast({ 
        description: `Failed to delete FAQ: ${error.message}`, 
        variant: 'destructive' 
      });
      setDeleteAlertOpen(false);
    }
  });

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingItem) {
      updateFAQ.mutate({ ...formValues, id: editingItem.id });
    } else {
      addFAQ.mutate(formValues);
    }
  };

  // Handle delete confirmation
  const handleDeleteClick = (id: number) => {
    setItemToDelete(id);
    setDeleteAlertOpen(true);
  };

  // Placeholder for importing initial FAQs -  REPLACE WITH ACTUAL IMPLEMENTATION
  const addInitialFAQs = async () => {
    try {
      const response = await fetch('/api/admin/faqs/import', { method: 'POST' }); //replace with your endpoint
      if (!response.ok) {
        throw new Error('Failed to import FAQs');
      }
      const data = await response.json();
      toast({ description: `Imported ${data.count} FAQs`});
      queryClient.invalidateQueries({ queryKey: ['faqs'] });
    } catch (error: any) {
      toast({ description: `Failed to import FAQs: ${error.message}`, variant: 'destructive' });
    }
  };


  // Filter and group FAQs
  const filteredFAQs = useMemo(() => {
    if (!faqs) return [];

    return faqs.filter(faq => {
      // Filter by search query
      const matchesSearch = 
        searchQuery === '' || 
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.category.toLowerCase().includes(searchQuery.toLowerCase());

      // Filter by selected tab
      const matchesTab = 
        selectedTab === 'all' || 
        (selectedTab === 'published' && faq.isPublished) ||
        (selectedTab === 'draft' && !faq.isPublished) ||
        selectedTab === faq.category;

      return matchesSearch && matchesTab;
    });
  }, [faqs, searchQuery, selectedTab]);

  // Group FAQs by category
  const groupedFAQs = useMemo(() => {
    return filteredFAQs.reduce((acc, faq) => {
      if (!acc[faq.category]) {
        acc[faq.category] = [];
      }
      acc[faq.category].push(faq);
      return acc;
    }, {} as Record<string, FAQ[]>);
  }, [filteredFAQs]);

  // Get all unique categories from FAQs
  const uniqueCategories = useMemo(() => {
    if (!faqs) return [];
    const categories = new Set(faqs.map(faq => faq.category));
    return Array.from(categories);
  }, [faqs]);

  // Stats for the dashboard
  const stats = useMemo(() => {
    if (!faqs) return { total: 0, published: 0, draft: 0, categories: 0 };

    return {
      total: faqs.length,
      published: faqs.filter(faq => faq.isPublished).length,
      draft: faqs.filter(faq => !faq.isPublished).length,
      categories: uniqueCategories.length
    };
  }, [faqs, uniqueCategories]);

  return (
    <AdminLayout>
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileQuestion className="w-8 h-8 text-primary" />
              FAQ Management
            </h1>
            <p className="text-muted-foreground">Manage frequently asked questions and their categories</p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => {
                setEditingItem(null);
                setIsDialogOpen(true);
              }}
              size="lg"
              className="shrink-0"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add New FAQ
            </Button>
            <Button variant="outline" onClick={addInitialFAQs}>
              Import Initial FAQs
            </Button>
          </div>
        </div>

        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Total FAQs</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Published</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">{stats.published}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Drafts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-amber-600">{stats.draft}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{stats.categories}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Tabs */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-grow md:max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input 
              placeholder="Search FAQs..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Tabs 
            value={selectedTab} 
            onValueChange={setSelectedTab}
            className="w-full md:w-auto flex-grow"
          >
            <TabsList className="w-full grid grid-cols-2 md:grid-cols-4 h-auto">
              <TabsTrigger value="all" className="py-2">All</TabsTrigger>
              <TabsTrigger value="published" className="py-2">Published</TabsTrigger>
              <TabsTrigger value="draft" className="py-2">Drafts</TabsTrigger>
              <TabsTrigger value="categories" className="py-2 hidden md:block">Categories</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto animate-pulse" />
              <p className="mt-2">Loading FAQs...</p>
            </div>
          </div>
        ) : filteredFAQs.length === 0 ? (
          <div className="flex justify-center items-center h-64 border rounded-lg bg-muted/20">
            <div className="text-center p-6">
              <FileQuestion className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No FAQs Found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery 
                  ? `No results match "${searchQuery}".` 
                  : "There are no FAQs in this category."}
              </p>
              <div className="flex gap-2">
                <Button onClick={() => {
                  setEditingItem(null);
                  setIsDialogOpen(true);
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add New FAQ
                </Button>
                <Button variant="outline" onClick={addInitialFAQs}>
                  Import Initial FAQs
                </Button>
              </div>
            </div>
          </div>
        ) : selectedTab === 'categories' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {uniqueCategories.map(category => {
              const count = faqs?.filter(faq => faq.category === category).length || 0;
              return (
                <Card key={category} className="cursor-pointer hover:bg-muted/30 transition-colors" 
                  onClick={() => setSelectedTab(category)}>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2">
                      {CATEGORY_ICONS[category] || <Layers className="h-5 w-5" />}
                      {category}
                    </CardTitle>
                    <CardDescription>{count} FAQ items</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Click to view all FAQs in this category
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedFAQs).map(([category, items]) => (
              <div key={category} className="border rounded-lg p-4 overflow-hidden">
                <div className="flex items-center gap-2 mb-4">
                  {CATEGORY_ICONS[category] || <Layers className="h-5 w-5" />}
                  <h2 className="text-xl font-semibold">{category}</h2>
                  <Badge className="ml-2">{items.length}</Badge>
                </div>
                <div className="space-y-4">
                  {items.map((faq) => (
                    <div key={faq.id} className={`border rounded-lg p-4 bg-card transition-colors ${!faq.isPublished ? 'border-dashed border-amber-300' : ''}`}>
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg">{faq.question}</h3>
                            {!faq.isPublished && (
                              <Badge variant="outline" className="text-amber-600 border-amber-300">Draft</Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground mt-2 whitespace-pre-line">{faq.answer}</p>
                          <div className="flex items-center mt-3 text-xs text-muted-foreground">
                            <span>Order: {faq.order}</span>
                            <span className="mx-2">•</span>
                            <span>Updated: {new Date(faq.updatedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingItem(faq);
                              setIsDialogOpen(true);
                            }}
                          >
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteClick(faq.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </Button>
                          <div className="flex gap-1 mt-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Move Up"
                            >
                              <MoveUp className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Move Down"
                            >
                              <MoveDown className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title={faq.isPublished ? "Hide from public" : "Make visible"}
                              onClick={() => {
                                updateFAQ.mutate({ 
                                  ...faq, 
                                  isPublished: !faq.isPublished 
                                });
                              }}
                            >
                              {faq.isPublished ? 
                                <EyeOffIcon className="w-4 h-4" /> : 
                                <EyeIcon className="w-4 h-4" />
                              }
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add/Edit FAQ Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileQuestion className="w-5 h-5" />
                {editingItem ? 'Edit FAQ' : 'Add New FAQ'}
              </DialogTitle>
              <DialogDescription>
                {editingItem 
                  ? 'Update this FAQ entry with the form below.' 
                  : 'Create a new FAQ entry by filling in the form below.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 mt-2">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select 
                      value={formValues.category} 
                      onValueChange={(value) => handleSelectChange('category', value)}
                    >
                      <SelectTrigger id="category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(category => (
                          <SelectItem key={category} value={category}>
                            <div className="flex items-center gap-2">
                              {CATEGORY_ICONS[category] || <Layers className="h-4 w-4" />}
                              {category}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="order">Order</Label>
                    <Input
                      id="order"
                      name="order"
                      type="number"
                      value={formValues.order}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="question">Question</Label>
                  <Input
                    id="question"
                    name="question"
                    value={formValues.question}
                    onChange={handleInputChange}
                    required
                    placeholder="What should users ask?"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="answer">Answer</Label>
                  <Textarea
                    id="answer"
                    name="answer"
                    value={formValues.answer}
                    onChange={handleInputChange}
                    required
                    placeholder="Provide a clear and concise answer"
                    rows={6}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isPublished"
                    checked={formValues.isPublished}
                    onCheckedChange={(checked) => handleToggleChange('isPublished', checked)}
                  />
                  <Label htmlFor="isPublished">
                    {formValues.isPublished ? 'Published' : 'Draft'}
                  </Label>
                  {!formValues.isPublished && (
                    <Badge variant="outline" className="ml-2 text-amber-600 border-amber-300">
                      Only visible to admins
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingItem ? 'Update' : 'Add'} FAQ
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete confirmation dialog */}
        <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the FAQ
                and remove it from the server.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => itemToDelete && deleteFAQ.mutate(itemToDelete)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}