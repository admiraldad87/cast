import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { Loader2, Edit, Trash2, Save, X, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { queryClient } from '@/lib/queryClient';

// Interfaces for the creator type data
interface Creator {
  id: number;
  creator_channel_name: string;
  creator_type: string;
  avatarUrl?: string;
  verified: boolean;
}

const creatorTypes = ["bass", "cat", "pan", "mixed"] as const;
type CreatorType = typeof creatorTypes[number];

const CreatorTypesAdminPage: React.FC = () => {
  const { toast } = useToast();
  const { user, isLoading: userLoading } = useUser();
  const [editingCreator, setEditingCreator] = useState<Creator | null>(null);
  const [isCreatorDialogOpen, setIsCreatorDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<CreatorType | 'all'>('all');

  // Fetch all creators
  const { data: creators, isLoading } = useQuery<Creator[]>({
    queryKey: ['/api/admin/creators'],
    queryFn: async () => {
      const response = await fetch('/api/admin/creators');
      if (!response.ok) {
        throw new Error('Failed to fetch creators');
      }
      return response.json();
    }
  });

  // Mutation for updating a creator's type
  const updateCreatorMutation = useMutation({
    mutationFn: async (data: { id: number, creator_type: string }) => {
      const response = await fetch(`/api/admin/creators/${data.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ creator_type: data.creator_type })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update creator type');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creators'] });
      toast({
        title: "Success",
        description: "Creator type updated successfully",
      });
      setEditingCreator(null);
      setIsCreatorDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update creator type",
        variant: "destructive",
      });
    }
  });

  // Filter creators based on search term and active tab
  const filteredCreators = React.useMemo(() => {
    if (!creators) return [];
    
    return creators.filter((creator) => {
      const matchesSearch = creator.creator_channel_name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = activeTab === 'all' ? true : creator.creator_type === activeTab;
      return matchesSearch && matchesType;
    });
  }, [creators, searchTerm, activeTab]);

  // Stats for creator types
  const creatorTypeStats = React.useMemo(() => {
    if (!creators) return {};
    
    const stats = {
      bass: 0,
      cat: 0,
      pan: 0,
      mixed: 0,
      all: creators.length
    };
    
    creators.forEach((creator) => {
      if (stats[creator.creator_type as keyof typeof stats] !== undefined) {
        stats[creator.creator_type as keyof typeof stats]++;
      }
    });
    
    return stats;
  }, [creators]);

  // Edit creator type handler
  const handleEditCreator = (creator: Creator) => {
    setEditingCreator(creator);
    setIsCreatorDialogOpen(true);
  };

  // Save creator type changes
  const handleSaveCreator = () => {
    if (editingCreator) {
      updateCreatorMutation.mutate({
        id: editingCreator.id,
        creator_type: editingCreator.creator_type
      });
    }
  };

  if (userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !(user as any).isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
        <p>You do not have permission to access this page.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold">Creator Type Management</h1>
        <p className="text-muted-foreground">Manage creator types across the platform</p>
      </div>

      <div className="flex justify-between items-center">
        <Input
          placeholder="Search creators..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-xs"
        />
      </div>

      <Tabs defaultValue="all" value={activeTab} onValueChange={(value) => setActiveTab(value as CreatorType | 'all')}>
        <TabsList>
          <TabsTrigger value="all">
            All
            <Badge variant="outline" className="ml-2">{creatorTypeStats.all || 0}</Badge>
          </TabsTrigger>
          <TabsTrigger value="bass">
            Bass
            <Badge variant="outline" className="ml-2">{creatorTypeStats.bass || 0}</Badge>
          </TabsTrigger>
          <TabsTrigger value="cat">
            Cat
            <Badge variant="outline" className="ml-2">{creatorTypeStats.cat || 0}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pan">
            Pan
            <Badge variant="outline" className="ml-2">{creatorTypeStats.pan || 0}</Badge>
          </TabsTrigger>
          <TabsTrigger value="mixed">
            Mixed
            <Badge variant="outline" className="ml-2">{creatorTypeStats.mixed || 0}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>
                {activeTab === 'all' ? 'All Creators' : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Creators`}
              </CardTitle>
              <CardDescription>
                {activeTab === 'all' 
                  ? 'Manage all creators and their types' 
                  : `Manage creators with type: ${activeTab}`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Creator Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCreators.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-10">
                          No creators found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredCreators.map((creator) => (
                        <TableRow key={creator.id}>
                          <TableCell className="font-medium flex items-center gap-2">
                            {creator.avatarUrl && (
                              <img 
                                src={creator.avatarUrl} 
                                alt={creator.creator_channel_name} 
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            )}
                            {creator.creator_channel_name}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={creator.creator_type === 'bass' ? 'default' : 
                                     creator.creator_type === 'cat' ? 'secondary' : 
                                     creator.creator_type === 'pan' ? 'outline' : 
                                     'destructive'}
                            >
                              {creator.creator_type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {creator.verified ? (
                              <Badge variant="success">Verified</Badge>
                            ) : (
                              <Badge variant="secondary">Unverified</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleEditCreator(creator)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <div className="text-sm text-muted-foreground">
                {filteredCreators.length} creator{filteredCreators.length === 1 ? '' : 's'} shown
              </div>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Creator Dialog */}
      <Dialog open={isCreatorDialogOpen} onOpenChange={setIsCreatorDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Creator Type</DialogTitle>
            <DialogDescription>
              Update the type for creator {editingCreator?.creator_channel_name}
            </DialogDescription>
          </DialogHeader>
          
          {editingCreator && (
            <div className="grid gap-4 py-4">
              <div className="flex items-center space-x-4">
                {editingCreator.avatarUrl && (
                  <img 
                    src={editingCreator.avatarUrl} 
                    alt={editingCreator.creator_channel_name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                )}
                <div>
                  <h3 className="font-medium">{editingCreator.creator_channel_name}</h3>
                  <p className="text-sm text-muted-foreground">ID: {editingCreator.id}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="creator-type" className="text-right">
                  Creator Type
                </Label>
                <Select 
                  value={editingCreator.creator_type} 
                  onValueChange={(value) => {
                    setEditingCreator({
                      ...editingCreator,
                      creator_type: value
                    });
                  }}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select creator type" />
                  </SelectTrigger>
                  <SelectContent>
                    {creatorTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsCreatorDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveCreator}
              disabled={updateCreatorMutation.isPending}
            >
              {updateCreatorMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreatorTypesAdminPage;