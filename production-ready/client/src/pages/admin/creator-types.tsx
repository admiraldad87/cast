import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertCircle, CheckCircle, Filter, RefreshCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import MainLayout from "@/components/layout/main-layout";
import LoadingSpinner from "@/components/ui/loading-spinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import AdminHeader from "@/components/admin/admin-header";

// Define creator type colors for badges
const typeColors = {
  bass: "bg-blue-100 text-blue-800 border-blue-300",
  cat: "bg-green-100 text-green-800 border-green-300",
  pan: "bg-amber-100 text-amber-800 border-amber-300",
  mixed: "bg-purple-100 text-purple-800 border-purple-300",
};

// Define creator type descriptions for tooltips
const typeDescriptions = {
  bass: "Bass fishing content creators",
  cat: "Catfish content creators",
  pan: "Panfish content creators", 
  mixed: "Mixed or general fishing content creators",
};

interface Creator {
  id: number;
  creator_channel_name: string;
  creator_type: string;
  avatarUrl?: string;
  verified: boolean;
}

// Convert creator_type to display name
const getTypeDisplayName = (type: string) => {
  switch (type) {
    case "bass": return "Bass";
    case "cat": return "Catfish";
    case "pan": return "Panfish";
    case "mixed": return "Mixed/General";
    default: return type;
  }
};

// Creator Type Manager Component
export default function CreatorTypeManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedType, setSelectedType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCreators, setSelectedCreators] = useState<number[]>([]);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [bulkType, setBulkType] = useState<string>("mixed");
  
  // Fetch creator types
  const { data: typeData, isLoading: typesLoading } = useQuery({
    queryKey: ["/api/admin/creator-types"],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
  
  // Fetch creators by type
  const { data: creatorsData, isLoading: creatorsLoading, refetch } = useQuery({
    queryKey: ["/api/admin/creator-types", selectedType],
    queryFn: () => apiRequest("GET", `/api/admin/creator-types/${selectedType}`).then(r => r.json()),
  });
  
  // Fetch creator stats
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/admin/creator-types-stats"],
    staleTime: 60 * 1000, // Cache for 1 minute
  });
  
  // Mutation to update a creator's type
  const updateCreatorTypeMutation = useMutation({
    mutationFn: async ({ creatorId, type }: { creatorId: number; type: string }) => {
      const response = await apiRequest(
        "PATCH", 
        `/api/admin/creators/${creatorId}/type`,
        { creator_type: type }
      );
      return response.json();
    },
    onSuccess: () => {
      // Invalidate queries to refetch data
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-types"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-types-stats"] });
      toast({
        title: "Creator type updated",
        description: "The creator's type has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update creator type",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Mutation for bulk updates
  const bulkUpdateMutation = useMutation({
    mutationFn: async (updates: { id: number; creator_type: string }[]) => {
      const response = await apiRequest(
        "POST",
        "/api/admin/creators/bulk-update-types",
        { updates }
      );
      return response.json();
    },
    onSuccess: (data) => {
      // Invalidate queries to refetch data
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-types"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-types-stats"] });
      toast({
        title: "Bulk update completed",
        description: `Successfully updated ${data.results.successful} creators. ${data.results.failed > 0 ? `Failed: ${data.results.failed}` : ''}`,
      });
      setSelectedCreators([]);
      setIsBulkDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Bulk update failed",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Handle changing a creator's type
  const handleTypeChange = (creatorId: number, newType: string) => {
    updateCreatorTypeMutation.mutate({ creatorId, type: newType });
  };
  
  // Handle bulk update
  const handleBulkUpdate = () => {
    if (!selectedCreators.length) {
      toast({
        title: "No creators selected",
        description: "Please select at least one creator to update.",
        variant: "destructive",
      });
      return;
    }
    
    const updates = selectedCreators.map(id => ({
      id,
      creator_type: bulkType
    }));
    
    bulkUpdateMutation.mutate(updates);
  };
  
  // Handle select all checkbox
  const handleSelectAll = (isChecked: boolean) => {
    if (isChecked && creatorsData?.creators) {
      setSelectedCreators(creatorsData.creators.map((c: Creator) => c.id));
    } else {
      setSelectedCreators([]);
    }
  };
  
  // Filter creators based on search query
  const filteredCreators = creatorsData?.creators?.filter((creator: Creator) => 
    creator.creator_channel_name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Count of selected creators for each type
  const getSelectedTypeCount = (type: string) => {
    if (!creatorsData?.creators) return 0;
    return creatorsData.creators
      .filter((c: Creator) => selectedCreators.includes(c.id) && c.creator_type === type)
      .length;
  };
  
  return (
    <MainLayout>
      <div className="container mx-auto py-6">
        <AdminHeader 
          title="Creator Type Management" 
          description="Manage and categorize creator accounts by their primary content type."
        />
        
        <div className="grid gap-6 mt-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Bass Fishing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? <LoadingSpinner size="sm" /> : statsData?.counts?.bass || 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {typeDescriptions.bass}
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Catfish</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? <LoadingSpinner size="sm" /> : statsData?.counts?.cat || 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {typeDescriptions.cat}
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Panfish</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? <LoadingSpinner size="sm" /> : statsData?.counts?.pan || 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {typeDescriptions.pan}
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Mixed/General</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? <LoadingSpinner size="sm" /> : statsData?.counts?.mixed || 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {typeDescriptions.mixed}
                </p>
              </CardContent>
            </Card>
          </div>
          
          {/* Main Content Tabs */}
          <Tabs defaultValue="all" onValueChange={(value) => setSelectedType(value)}>
            <div className="flex justify-between items-center mb-4">
              <TabsList>
                <TabsTrigger value="all">All Creators</TabsTrigger>
                <TabsTrigger value="bass">Bass</TabsTrigger>
                <TabsTrigger value="cat">Catfish</TabsTrigger>
                <TabsTrigger value="pan">Panfish</TabsTrigger>
                <TabsTrigger value="mixed">Mixed</TabsTrigger>
              </TabsList>
              
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => refetch()}
                  disabled={creatorsLoading}
                >
                  <RefreshCcw className="h-4 w-4 mr-1" />
                  Refresh
                </Button>
                
                <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      size="sm" 
                      disabled={selectedCreators.length === 0}
                    >
                      Bulk Update ({selectedCreators.length})
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Bulk Update Creator Types</DialogTitle>
                      <DialogDescription>
                        Update the type for {selectedCreators.length} selected creators.
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="py-4">
                      <div className="mb-4">
                        <Label htmlFor="bulk-type">New Creator Type</Label>
                        <Select
                          value={bulkType}
                          onValueChange={setBulkType}
                        >
                          <SelectTrigger id="bulk-type">
                            <SelectValue placeholder="Select a creator type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bass">Bass Fishing</SelectItem>
                            <SelectItem value="cat">Catfish</SelectItem>
                            <SelectItem value="pan">Panfish</SelectItem>
                            <SelectItem value="mixed">Mixed/General</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 mb-4">
                        <div className="border rounded p-2 text-center">
                          <div className="text-sm font-semibold">Bass</div>
                          <div>{getSelectedTypeCount("bass")}</div>
                        </div>
                        <div className="border rounded p-2 text-center">
                          <div className="text-sm font-semibold">Catfish</div>
                          <div>{getSelectedTypeCount("cat")}</div>
                        </div>
                        <div className="border rounded p-2 text-center">
                          <div className="text-sm font-semibold">Panfish</div>
                          <div>{getSelectedTypeCount("pan")}</div>
                        </div>
                        <div className="border rounded p-2 text-center">
                          <div className="text-sm font-semibold">Mixed</div>
                          <div>{getSelectedTypeCount("mixed")}</div>
                        </div>
                      </div>
                    </div>
                    
                    <DialogFooter>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsBulkDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleBulkUpdate}
                        disabled={bulkUpdateMutation.isPending}
                      >
                        {bulkUpdateMutation.isPending ? (
                          <>
                            <LoadingSpinner size="sm" className="mr-1" />
                            Updating...
                          </>
                        ) : (
                          "Update Creators"
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            
            {/* Search and Filter */}
            <div className="flex items-center mb-4">
              <div className="relative flex-1">
                <Input
                  placeholder="Search creators..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>
            
            {/* Creators Table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox 
                          checked={filteredCreators?.length > 0 && 
                                  selectedCreators.length === filteredCreators?.length}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Creator</TableHead>
                      <TableHead>Current Type</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {creatorsLoading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                          <LoadingSpinner />
                        </TableCell>
                      </TableRow>
                    ) : filteredCreators?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                          <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                          <p className="text-muted-foreground">No creators found</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredCreators?.map((creator: Creator) => (
                        <TableRow key={creator.id}>
                          <TableCell>
                            <Checkbox 
                              checked={selectedCreators.includes(creator.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedCreators([...selectedCreators, creator.id]);
                                } else {
                                  setSelectedCreators(selectedCreators.filter(id => id !== creator.id));
                                }
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              {creator.avatarUrl ? (
                                <img 
                                  src={creator.avatarUrl} 
                                  alt={creator.creator_channel_name}
                                  className="w-8 h-8 rounded-full mr-2"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mr-2">
                                  {creator.creator_channel_name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-medium">
                                  {creator.creator_channel_name}
                                </div>
                                {creator.verified && (
                                  <Badge variant="outline" className="bg-green-50 text-green-700 text-xs">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Verified
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={typeColors[creator.creator_type as keyof typeof typeColors]}>
                              {getTypeDisplayName(creator.creator_type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={creator.creator_type}
                              onValueChange={(value) => handleTypeChange(creator.id, value)}
                              disabled={updateCreatorTypeMutation.isPending}
                            >
                              <SelectTrigger className="w-32 ml-auto">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="bass">Bass Fishing</SelectItem>
                                <SelectItem value="cat">Catfish</SelectItem>
                                <SelectItem value="pan">Panfish</SelectItem>
                                <SelectItem value="mixed">Mixed/General</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
              <CardFooter className="border-t p-4 flex justify-between">
                <div className="text-sm text-muted-foreground">
                  {selectedCreators.length} of {filteredCreators?.length || 0} selected
                </div>
                {selectedCreators.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCreators([])}
                  >
                    Clear Selection
                  </Button>
                )}
              </CardFooter>
            </Card>
          </Tabs>
        </div>
      </div>
    </MainLayout>
  );
}