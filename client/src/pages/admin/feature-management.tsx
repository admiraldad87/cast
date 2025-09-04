import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  StickyNote, 
  Settings,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Filter,
  Search,
  Sparkles,
  CheckCircle,
  Clock,
  AlertTriangle,
  Ban
} from 'lucide-react';

// Types
interface FeatureCategory {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  position: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  features?: Feature[];
  featureCount?: number;
}

interface Feature {
  id: number;
  categoryId: number;
  name: string;
  description?: string;
  status: 'active' | 'inactive' | 'beta' | 'deprecated';
  priority: 'low' | 'medium' | 'high' | 'critical';
  version?: string;
  implementationNotes?: string;
  adminNotes?: string;
  userFacing: boolean;
  requiresAuth: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
  categoryName?: string;
  categoryIcon?: string;
}

// Status and priority configs
const statusConfig = {
  active: { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle, label: 'Active' },
  beta: { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: Sparkles, label: 'Beta' },
  inactive: { color: 'bg-gray-100 text-gray-800 border-gray-200', icon: Clock, label: 'Inactive' },
  deprecated: { color: 'bg-red-100 text-red-800 border-red-200', icon: Ban, label: 'Deprecated' }
};

const priorityConfig = {
  low: { color: 'bg-blue-50 text-blue-600 border-blue-200', label: 'Low' },
  medium: { color: 'bg-yellow-50 text-yellow-600 border-yellow-200', label: 'Medium' },
  high: { color: 'bg-orange-50 text-orange-600 border-orange-200', label: 'High' },
  critical: { color: 'bg-red-50 text-red-600 border-red-200', label: 'Critical' }
};

const FeatureManagement: React.FC = () => {
  const [categories, setCategories] = useState<FeatureCategory[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<FeatureCategory | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<FeatureCategory | null>(null);
  const [editingFeature, setEditingFeature] = useState<Feature | null>(null);
  
  const { toast } = useToast();

  // Load data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [categoriesResponse, featuresResponse] = await Promise.all([
        fetch('/api/admin/features/categories'),
        fetch('/api/admin/features/features')
      ]);

      if (categoriesResponse.ok && featuresResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        const featuresData = await featuresResponse.json();
        setCategories(categoriesData);
        setFeatures(featuresData);
        
        // Expand first few categories by default
        setExpandedCategories(new Set(categoriesData.slice(0, 3).map((c: FeatureCategory) => c.id)));
      } else {
        throw new Error('Failed to load data');
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load feature data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter features
  const filteredFeatures = features.filter(feature => {
    const matchesSearch = feature.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         feature.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         feature.categoryName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || feature.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || feature.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Toggle category expansion
  const toggleCategory = (categoryId: number) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  // Create/Update category
  const saveCategory = async (categoryData: Partial<FeatureCategory>) => {
    try {
      const url = editingCategory 
        ? `/api/admin/features/categories/${editingCategory.id}`
        : '/api/admin/features/categories';
      const method = editingCategory ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryData),
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Category ${editingCategory ? 'updated' : 'created'} successfully`,
        });
        setShowCategoryModal(false);
        setEditingCategory(null);
        loadData();
      } else {
        throw new Error('Failed to save category');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${editingCategory ? 'update' : 'create'} category`,
        variant: 'destructive',
      });
    }
  };

  // Create/Update feature
  const saveFeature = async (featureData: Partial<Feature>) => {
    try {
      const url = editingFeature 
        ? `/api/admin/features/features/${editingFeature.id}`
        : '/api/admin/features/features';
      const method = editingFeature ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(featureData),
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Feature ${editingFeature ? 'updated' : 'created'} successfully`,
        });
        setShowFeatureModal(false);
        setEditingFeature(null);
        loadData();
      } else {
        throw new Error('Failed to save feature');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${editingFeature ? 'update' : 'create'} feature`,
        variant: 'destructive',
      });
    }
  };

  // Delete category
  const deleteCategory = async (categoryId: number) => {
    try {
      const response = await fetch(`/api/admin/features/categories/${categoryId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Category deleted successfully',
        });
        loadData();
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete category');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete category',
        variant: 'destructive',
      });
    }
  };

  // Delete feature
  const deleteFeature = async (featureId: number) => {
    try {
      const response = await fetch(`/api/admin/features/features/${featureId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Feature deleted successfully',
        });
        loadData();
      } else {
        throw new Error('Failed to delete feature');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete feature',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Feature Management</h1>
          <p className="text-gray-600">Manage platform features and categories</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => {
              setEditingCategory(null);
              setShowCategoryModal(true);
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Category
          </Button>
          <Button 
            onClick={() => {
              setEditingFeature(null);
              setShowFeatureModal(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Feature
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{categories.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Features</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{features.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Features</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {features.filter(f => f.status === 'active').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Beta Features</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {features.filter(f => f.status === 'beta').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-64">
              <Label htmlFor="search">Search Features</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search by name, description, or category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="statusFilter">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="beta">Beta</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="deprecated">Deprecated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="priorityFilter">Priority</Label>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Features by Category */}
      <Tabs defaultValue="categories" className="space-y-4">
        <TabsList>
          <TabsTrigger value="categories">By Categories</TabsTrigger>
          <TabsTrigger value="features">All Features</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4">
          {categories.map(category => {
            const categoryFeatures = filteredFeatures.filter(f => f.categoryId === category.id);
            const isExpanded = expandedCategories.has(category.id);

            return (
              <Card key={category.id} className="overflow-hidden">
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => toggleCategory(category.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{category.icon || '📁'}</span>
                        <div>
                          <CardTitle className="text-lg">{category.name}</CardTitle>
                          <CardDescription>{category.description}</CardDescription>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {categoryFeatures.length} features
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCategory(category);
                            setShowCategoryModal(true);
                          }}
                        >
                          <Edit3 className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Category</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{category.name}"? This action cannot be undone.
                                {categoryFeatures.length > 0 && (
                                  <span className="text-red-600 font-medium">
                                    {' '}This category has {categoryFeatures.length} features and cannot be deleted.
                                  </span>
                                )}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => deleteCategory(category.id)}
                                disabled={categoryFeatures.length > 0}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      {categoryFeatures.length === 0 ? (
                        <div className="text-gray-500 text-center py-8">
                          No features in this category match your filters
                        </div>
                      ) : (
                        categoryFeatures.map(feature => {
                          const StatusIcon = statusConfig[feature.status].icon;
                          
                          return (
                            <div 
                              key={feature.id}
                              className="flex items-center justify-between p-3 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                            >
                              <div className="flex-1">
                                <div className="flex items-center gap-3">
                                  <StatusIcon className="w-4 h-4" />
                                  <div>
                                    <h4 className="font-medium text-gray-900">{feature.name}</h4>
                                    <p className="text-sm text-gray-600">{feature.description}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge className={`${statusConfig[feature.status].color} text-xs`}>
                                        {statusConfig[feature.status].label}
                                      </Badge>
                                      <Badge className={`${priorityConfig[feature.priority].color} text-xs`}>
                                        {priorityConfig[feature.priority].label}
                                      </Badge>
                                      {feature.version && (
                                        <Badge variant="outline" className="text-xs">
                                          v{feature.version}
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {(feature.adminNotes || feature.implementationNotes) && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedFeature(feature);
                                      setShowNotesModal(true);
                                    }}
                                  >
                                    <StickyNote className="w-4 h-4" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingFeature(feature);
                                    setShowFeatureModal(true);
                                  }}
                                >
                                  <Edit3 className="w-4 h-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Feature</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete "{feature.name}"? This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction 
                                        onClick={() => deleteFeature(feature.id)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="features">
          <Card>
            <CardHeader>
              <CardTitle>All Features</CardTitle>
              <CardDescription>Complete list of platform features</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {filteredFeatures.map(feature => {
                  const StatusIcon = statusConfig[feature.status].icon;
                  
                  return (
                    <div 
                      key={feature.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:shadow-sm transition-shadow"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <StatusIcon className="w-4 h-4" />
                          <div>
                            <h4 className="font-medium text-gray-900">{feature.name}</h4>
                            <p className="text-sm text-gray-600">{feature.description}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs">
                                {feature.categoryName}
                              </Badge>
                              <Badge className={`${statusConfig[feature.status].color} text-xs`}>
                                {statusConfig[feature.status].label}
                              </Badge>
                              <Badge className={`${priorityConfig[feature.priority].color} text-xs`}>
                                {priorityConfig[feature.priority].label}
                              </Badge>
                              {feature.version && (
                                <Badge variant="outline" className="text-xs">
                                  v{feature.version}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {(feature.adminNotes || feature.implementationNotes) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedFeature(feature);
                              setShowNotesModal(true);
                            }}
                          >
                            <StickyNote className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingFeature(feature);
                            setShowFeatureModal(true);
                          }}
                        >
                          <Edit3 className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Feature</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{feature.name}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => deleteFeature(feature.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Features by Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(statusConfig).map(([status, config]) => {
                    const count = features.filter(f => f.status === status).length;
                    const percentage = features.length > 0 ? (count / features.length) * 100 : 0;
                    
                    return (
                      <div key={status} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <config.icon className="w-4 h-4" />
                          <span className="text-sm font-medium">{config.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600 w-8 text-right">{count}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Features by Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(priorityConfig).map(([priority, config]) => {
                    const count = features.filter(f => f.priority === priority).length;
                    const percentage = features.length > 0 ? (count / features.length) * 100 : 0;
                    
                    return (
                      <div key={priority} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded ${config.color.replace('bg-', 'bg-').replace('text-', '').replace('border-', '')}`} />
                          <span className="text-sm font-medium">{config.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-orange-600 h-2 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600 w-8 text-right">{count}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Category Modal */}
      <CategoryModal
        isOpen={showCategoryModal}
        onClose={() => {
          setShowCategoryModal(false);
          setEditingCategory(null);
        }}
        category={editingCategory}
        onSave={saveCategory}
      />

      {/* Feature Modal */}
      <FeatureModal
        isOpen={showFeatureModal}
        onClose={() => {
          setShowFeatureModal(false);
          setEditingFeature(null);
        }}
        feature={editingFeature}
        categories={categories}
        onSave={saveFeature}
      />

      {/* Notes Modal */}
      <NotesModal
        isOpen={showNotesModal}
        onClose={() => {
          setShowNotesModal(false);
          setSelectedFeature(null);
        }}
        feature={selectedFeature}
        onSave={(notes) => {
          if (selectedFeature) {
            saveFeature({ ...selectedFeature, adminNotes: notes });
          }
        }}
      />
    </div>
  );
};

// Category Modal Component
const CategoryModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  category: FeatureCategory | null;
  onSave: (data: Partial<FeatureCategory>) => void;
}> = ({ isOpen, onClose, category, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: '',
    color: '',
    position: 0,
    isActive: true
  });

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        description: category.description || '',
        icon: category.icon || '',
        color: category.color || '',
        position: category.position,
        isActive: category.isActive
      });
    } else {
      setFormData({
        name: '',
        description: '',
        icon: '',
        color: '',
        position: 0,
        isActive: true
      });
    }
  }, [category]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit Category' : 'Create Category'}</DialogTitle>
          <DialogDescription>
            {category ? 'Update category information' : 'Create a new feature category'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Category Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="icon">Icon Emoji</Label>
              <Input
                id="icon"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                placeholder="🎣"
              />
            </div>
            <div>
              <Label htmlFor="position">Position</Label>
              <Input
                id="position"
                type="number"
                min="0"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
            />
            <Label htmlFor="isActive">Active</Label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {category ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Feature Modal Component
const FeatureModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  feature: Feature | null;
  categories: FeatureCategory[];
  onSave: (data: Partial<Feature>) => void;
}> = ({ isOpen, onClose, feature, categories, onSave }) => {
  const [formData, setFormData] = useState({
    categoryId: 0,
    name: '',
    description: '',
    status: 'active' as const,
    priority: 'medium' as const,
    version: '',
    implementationNotes: '',
    adminNotes: '',
    userFacing: true,
    requiresAuth: false,
    position: 0
  });

  useEffect(() => {
    if (feature) {
      setFormData({
        categoryId: feature.categoryId,
        name: feature.name,
        description: feature.description || '',
        status: feature.status,
        priority: feature.priority,
        version: feature.version || '',
        implementationNotes: feature.implementationNotes || '',
        adminNotes: feature.adminNotes || '',
        userFacing: feature.userFacing,
        requiresAuth: feature.requiresAuth,
        position: feature.position
      });
    } else {
      setFormData({
        categoryId: categories[0]?.id || 0,
        name: '',
        description: '',
        status: 'active',
        priority: 'medium',
        version: '',
        implementationNotes: '',
        adminNotes: '',
        userFacing: true,
        requiresAuth: false,
        position: 0
      });
    }
  }, [feature, categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{feature ? 'Edit Feature' : 'Create Feature'}</DialogTitle>
          <DialogDescription>
            {feature ? 'Update feature information' : 'Create a new platform feature'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Feature Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="categoryId">Category *</Label>
              <Select 
                value={formData.categoryId.toString()} 
                onValueChange={(value) => setFormData({ ...formData, categoryId: parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.icon} {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="status">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value: any) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="beta">Beta</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="deprecated">Deprecated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select 
                value={formData.priority} 
                onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="version">Version</Label>
              <Input
                id="version"
                value={formData.version}
                onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                placeholder="1.0"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="implementationNotes">Implementation Notes</Label>
            <Textarea
              id="implementationNotes"
              value={formData.implementationNotes}
              onChange={(e) => setFormData({ ...formData, implementationNotes: e.target.value })}
              placeholder="Technical notes about implementation..."
            />
          </div>

          <div>
            <Label htmlFor="adminNotes">Admin Notes</Label>
            <Textarea
              id="adminNotes"
              value={formData.adminNotes}
              onChange={(e) => setFormData({ ...formData, adminNotes: e.target.value })}
              placeholder="Admin-only notes..."
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="userFacing"
                checked={formData.userFacing}
                onCheckedChange={(checked) => setFormData({ ...formData, userFacing: checked })}
              />
              <Label htmlFor="userFacing">User Facing</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="requiresAuth"
                checked={formData.requiresAuth}
                onCheckedChange={(checked) => setFormData({ ...formData, requiresAuth: checked })}
              />
              <Label htmlFor="requiresAuth">Requires Auth</Label>
            </div>
            <div>
              <Label htmlFor="position">Position</Label>
              <Input
                id="position"
                type="number"
                min="0"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {feature ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Notes Modal Component
const NotesModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  feature: Feature | null;
  onSave: (notes: string) => void;
}> = ({ isOpen, onClose, feature, onSave }) => {
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (feature) {
      setNotes(feature.adminNotes || '');
    }
  }, [feature]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(notes);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Feature Notes</DialogTitle>
          <DialogDescription>
            Add or edit notes for "{feature?.name}"
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {feature?.implementationNotes && (
            <div>
              <Label>Implementation Notes (Read-only)</Label>
              <div className="p-3 bg-gray-50 rounded-md text-sm">
                {feature.implementationNotes}
              </div>
            </div>
          )}
          <div>
            <Label htmlFor="notes">Admin Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add your admin notes here..."
              rows={6}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Save Notes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FeatureManagement;