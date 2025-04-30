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
import { AlertTriangle, BadgePlus, BarChart, Box, CheckCircle, Filter, Heart, Medal, Pencil, RefreshCcw, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import LoadingSpinner from "@/components/ui/loading-spinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import AdminHeader from "@/components/admin/admin-header";

// Define level colors for badges
const levelColors = {
  1: "bg-gray-100 text-gray-800 border-gray-300",
  2: "bg-blue-100 text-blue-800 border-blue-300",
  3: "bg-green-100 text-green-800 border-green-300",
  4: "bg-purple-100 text-purple-800 border-purple-300",
  5: "bg-amber-100 text-amber-800 border-amber-300",
};

// Define level descriptions
const levelDescriptions = {
  1: "Newcomer - Just starting out on OurCasts",
  2: "Regular - Active and consistent creators",
  3: "Established - Recognized creators with proven track record",
  4: "Featured - High-profile creators highlighted on the platform",
  5: "Partner - Elite creators with exclusive benefits",
};

interface CreatorLevel {
  id: number;
  level_number: number;
  name: string;
  required_casts: number;
  required_likes: number;
  required_followers: number;
  required_quality_score: number | null;
  perks: {
    features: string[];
    [key: string]: any;
  };
  badge_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface Creator {
  id: number;
  creator_channel_name: string;
  level_id: number | null;
  avatarUrl?: string;
  verified: boolean;
}

// CreatorLevelManager Component
export default function CreatorLevelManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCreators, setSelectedCreators] = useState<number[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  
  // Form state for creating/editing levels
  const [currentLevel, setCurrentLevel] = useState<Partial<CreatorLevel>>({
    level_number: 1,
    name: "",
    required_casts: 0,
    required_likes: 0,
    required_followers: 0,
    required_quality_score: 0,
    perks: { features: [] },
    badge_url: "",
    active: true
  });
  
  const [bulkLevelId, setBulkLevelId] = useState<number | null>(null);
  
  // Fetch all creator levels
  const { data: levelsResponse, isLoading: levelsLoading, refetch: refetchLevels } = useQuery({
    queryKey: ["/api/admin/creator-levels"],
    staleTime: 30 * 1000, // Cache for 30 seconds
  });
  
  // Ensure levelsData is always an array
  const levelsData = Array.isArray(levelsResponse) ? levelsResponse : [];
  
  // Fetch creators by level
  const { data: creatorsData, isLoading: creatorsLoading, refetch: refetchCreators } = useQuery({
    queryKey: ["/api/admin/creator-levels", selectedLevel, "creators"],
    queryFn: async () => {
      if (selectedLevel === "all") {
        const response = await fetch("/api/admin/creators");
        return response.json();
      } else if (selectedLevel === "none") {
        const response = await fetch("/api/admin/creators/no-level");
        return response.json();
      } else {
        const response = await fetch(`/api/admin/creator-levels/${selectedLevel}/creators`);
        return response.json();
      }
    },
    enabled: !!selectedLevel,
  });
  
  // Mutation to create a new level
  const createLevelMutation = useMutation({
    mutationFn: async (levelData: Partial<CreatorLevel>) => {
      const response = await fetch("/api/admin/creator-levels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(levelData)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-levels"] });
      toast({
        title: "Level created",
        description: "The creator level has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Failed to create level",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Mutation to update a level
  const updateLevelMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<CreatorLevel> }) => {
      const response = await fetch(`/api/admin/creator-levels/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-levels"] });
      toast({
        title: "Level updated",
        description: "The creator level has been updated successfully.",
      });
      setIsEditDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Failed to update level",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Mutation to delete a level
  const deleteLevelMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`/api/admin/creator-levels/${id}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-levels"] });
      toast({
        title: "Level deleted",
        description: "The creator level has been deleted successfully.",
      });
      setIsDeleteDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Failed to delete level",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Mutation to assign level to creator(s)
  const assignLevelMutation = useMutation({
    mutationFn: async ({ creatorId, levelId }: { creatorId: number, levelId: number }) => {
      const response = await fetch("/api/admin/creator-levels/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId,
          levelId
        })
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-levels"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creators"] });
      toast({
        title: "Level assigned",
        description: "The creator level has been assigned successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to assign level",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Mutation for bulk level assignment
  const bulkAssignLevelMutation = useMutation({
    mutationFn: async ({ creatorIds, levelId }: { creatorIds: number[], levelId: number }) => {
      const promises = creatorIds.map(creatorId => 
        fetch("/api/admin/creator-levels/assign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId, levelId })
        })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-levels"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creators"] });
      toast({
        title: "Bulk assignment completed",
        description: `Successfully assigned level to ${selectedCreators.length} creators.`,
      });
      setSelectedCreators([]);
      setIsBulkDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Bulk assignment failed",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Mutation to remove level from creator
  const removeLevelMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch("/api/admin/creator-levels/unassign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId
        })
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creator-levels"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creators"] });
      toast({
        title: "Level removed",
        description: "The creator level has been removed successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to remove level",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Handle form input changes
  const handleInputChange = (field: keyof CreatorLevel, value: any) => {
    setCurrentLevel(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  // Handle perks input changes
  const handlePerksChange = (features: string[]) => {
    setCurrentLevel(prev => ({
      ...prev,
      perks: {
        ...prev.perks,
        features
      }
    }));
  };
  
  // Reset form
  const resetForm = () => {
    setCurrentLevel({
      level_number: 1,
      name: "",
      required_casts: 0,
      required_likes: 0,
      required_followers: 0,
      required_quality_score: 0,
      perks: { features: [] },
      badge_url: "",
      active: true
    });
  };
  
  // Handle create level form submission
  const handleCreateLevel = () => {
    createLevelMutation.mutate(currentLevel);
  };
  
  // Handle edit level form submission
  const handleUpdateLevel = () => {
    if (!currentLevel.id) return;
    updateLevelMutation.mutate({
      id: currentLevel.id,
      data: {
        name: currentLevel.name,
        required_casts: currentLevel.required_casts,
        required_likes: currentLevel.required_likes,
        required_followers: currentLevel.required_followers,
        required_quality_score: currentLevel.required_quality_score,
        perks: currentLevel.perks,
        badge_url: currentLevel.badge_url,
        active: currentLevel.active
      }
    });
  };
  
  // Handle delete level confirmation
  const handleDeleteLevel = () => {
    if (!currentLevel.id) return;
    deleteLevelMutation.mutate(currentLevel.id);
  };
  
  // Open edit dialog with level data
  const openEditDialog = (level: CreatorLevel) => {
    setCurrentLevel(level);
    setIsEditDialogOpen(true);
  };
  
  // Open delete dialog with level data
  const openDeleteDialog = (level: CreatorLevel) => {
    setCurrentLevel(level);
    setIsDeleteDialogOpen(true);
  };
  
  // Handle bulk level assignment
  const handleBulkAssign = () => {
    if (!bulkLevelId || selectedCreators.length === 0) {
      toast({
        title: "Invalid selection",
        description: "Please select both a level and at least one creator.",
        variant: "destructive",
      });
      return;
    }
    
    bulkAssignLevelMutation.mutate({
      creatorIds: selectedCreators,
      levelId: bulkLevelId
    });
  };
  
  // Handle changing a creator's level
  const handleLevelChange = (creatorId: number, levelId: number | null) => {
    if (levelId === null) {
      removeLevelMutation.mutate(creatorId);
    } else {
      assignLevelMutation.mutate({ creatorId, levelId });
    }
  };
  
  // Handle select all checkbox
  const handleSelectAll = (isChecked: boolean) => {
    if (isChecked && filteredCreators?.length) {
      setSelectedCreators(filteredCreators.map((c: Creator) => c.id));
    } else {
      setSelectedCreators([]);
    }
  };
  
  // Filter creators based on search query - handle the case where creatorsData is an object with a creators property
  const creators = creatorsData?.creators || creatorsData || [];
  const filteredCreators = Array.isArray(creators) ? creators.filter((creator: Creator) => 
    creator.creator_channel_name?.toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];
  
  return (
    <>
      <div className="container px-2 sm:px-4 md:px-6 mx-auto py-2 sm:py-4 overflow-x-hidden">
        <AdminHeader 
          title="Creator Level Management" 
          description="Manage creator levels and assign them to creators based on performance metrics."
          icon={<Medal className="h-5 w-5 sm:h-6 sm:w-6 mr-1.5 sm:mr-2 text-primary" />}
        />
        
        <div className="grid gap-3 sm:gap-6 mt-3 sm:mt-6">
          {/* Levels Cards - Mobile-first responsive grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5 px-2 sm:px-0 w-full overflow-visible">
            {levelsLoading ? (
              <Card className="col-span-5 h-32 flex items-center justify-center">
                <LoadingSpinner />
              </Card>
            ) : levelsData?.map((level: CreatorLevel) => (
              <Card 
                key={level.id} 
                className={`relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-xl max-w-full ${
                  level.active 
                    ? "bg-gradient-to-br from-background/80 to-background/95 backdrop-blur-md border-border/40" 
                    : "opacity-50"
                }`}
                style={{
                  borderRadius: '1rem',
                  boxShadow: level.active ? '0 10px 30px rgba(0, 0, 0, 0.08)' : 'none',
                  width: '100%',
                  minWidth: '170px',
                  maxWidth: '260px',
                  margin: '0 auto'
                }}
              >
                {/* Glass shine effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent opacity-20 pointer-events-none" />
                
                {/* Top indicator line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                
                <CardHeader className="relative pb-2 z-10 px-3 sm:px-6">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xs sm:text-sm md:text-base font-semibold tracking-tight truncate max-w-[60%]">{level.name}</CardTitle>
                    <Badge 
                      className={`${levelColors[level.level_number as keyof typeof levelColors] || "bg-gray-100"} px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs transition-all duration-200 hover:scale-105 shadow-sm ml-1`}
                      style={{ borderRadius: '0.5rem' }}
                    >
                      Lvl {level.level_number}
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent className="relative z-10 px-2 sm:px-4 py-1 sm:py-2">
                  <div className="space-y-1.5 text-[10px] sm:text-xs">
                    <div className="flex items-center justify-between bg-primary/5 dark:bg-primary/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-1.5 group transition-colors hover:bg-primary/10">
                      <div className="flex items-center">
                        <div className="p-0.5 sm:p-1 rounded-full bg-primary/10 dark:bg-primary/20 text-primary mr-1 sm:mr-2">
                          <Box className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        </div>
                        <span>Casts</span>
                      </div>
                      <span className="font-semibold text-primary">{level.required_casts}+</span>
                    </div>
                    
                    <div className="flex items-center justify-between bg-rose-500/5 dark:bg-rose-500/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-1.5 group transition-colors hover:bg-rose-500/10">
                      <div className="flex items-center">
                        <div className="p-0.5 sm:p-1 rounded-full bg-rose-500/10 dark:bg-rose-500/20 text-rose-500 mr-1 sm:mr-2">
                          <Heart className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        </div>
                        <span>Likes</span>
                      </div>
                      <span className="font-semibold text-rose-500">{level.required_likes}+</span>
                    </div>
                    
                    <div className="flex items-center justify-between bg-blue-500/5 dark:bg-blue-500/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-1.5 group transition-colors hover:bg-blue-500/10">
                      <div className="flex items-center">
                        <div className="p-0.5 sm:p-1 rounded-full bg-blue-500/10 dark:bg-blue-500/20 text-blue-500 mr-1 sm:mr-2">
                          <Users className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        </div>
                        <span>Followers</span>
                      </div>
                      <span className="font-semibold text-blue-500">{level.required_followers}+</span>
                    </div>
                    
                    <div className="flex items-center justify-between bg-amber-500/5 dark:bg-amber-500/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-1.5 group transition-colors hover:bg-amber-500/10">
                      <div className="flex items-center">
                        <div className="p-0.5 sm:p-1 rounded-full bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 mr-1 sm:mr-2">
                          <BarChart className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        </div>
                        <span>Quality</span>
                      </div>
                      <span className="font-semibold text-amber-500">{level.required_quality_score || "N/A"}</span>
                    </div>
                  </div>
                </CardContent>
                
                <CardFooter className="relative z-10 flex justify-end gap-1 sm:gap-2 px-2 sm:px-4 pt-1.5 pb-2 bg-gradient-to-t from-muted/20 via-muted/10 to-transparent">
                  <Button 
                    variant="secondary" 
                    size="sm"
                    onClick={() => openEditDialog(level)}
                    className="rounded-full h-6 sm:h-7 px-1.5 sm:px-3 bg-primary/10 hover:bg-primary/20 text-primary hover:text-primary transition-colors text-[10px] sm:text-xs"
                  >
                    <Pencil className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
                    <span>Edit</span>
                  </Button>
                  
                  <Button 
                    variant="secondary"
                    size="sm"
                    onClick={() => openDeleteDialog(level)}
                    className="rounded-full w-6 h-6 sm:w-7 sm:h-7 p-0 bg-destructive/10 hover:bg-destructive/20 text-destructive hover:text-destructive transition-colors"
                  >
                    <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  </Button>
                </CardFooter>
                
                {/* Bottom glow effect */}
                <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-background to-transparent opacity-50 pointer-events-none" />
              </Card>
            ))}
          </div>
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
            <Button 
              onClick={() => setIsCreateDialogOpen(true)} 
              className="w-full sm:w-auto group bg-gradient-to-r from-primary to-primary/80 hover:shadow-lg hover:shadow-primary/20 transition-all duration-300"
              style={{ borderRadius: '0.8rem' }}
            >
              <span className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-20 transition-opacity duration-300 rounded-xl"></span>
              <BadgePlus className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform duration-200" />
              Create New Level
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => {
                refetchLevels();
                refetchCreators();
              }}
              className="w-full sm:w-auto group relative overflow-hidden backdrop-blur-sm hover:border-primary/50 transition-all duration-300"
              style={{ borderRadius: '0.8rem' }}
            >
              <span className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></span>
              <RefreshCcw className="h-4 w-4 mr-2 group-hover:rotate-180 transition-transform duration-500" />
              Refresh Data
            </Button>
          </div>
          
          {/* Main Content Tabs */}
          <Tabs defaultValue="all" onValueChange={(value) => setSelectedLevel(value)}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <div className="w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
                <TabsList className="inline-flex w-auto min-w-full">
                  <TabsTrigger value="all">All Creators</TabsTrigger>
                  {levelsData?.map((level: CreatorLevel) => (
                    <TabsTrigger key={level.id} value={level.id.toString()}>
                      {level.name}
                    </TabsTrigger>
                  ))}
                  <TabsTrigger value="none">Unassigned</TabsTrigger>
                </TabsList>
              </div>
              
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      size="sm"
                      className="w-full sm:w-auto group relative overflow-hidden transition-all duration-300 rounded-lg bg-gradient-to-tr from-blue-600 to-blue-500 hover:shadow-lg hover:shadow-blue-500/20"
                      disabled={selectedCreators.length === 0}
                    >
                      <span className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-20 transition-opacity duration-300 rounded-lg"></span>
                      <Users className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform duration-200" />
                      Bulk Assign ({selectedCreators.length})
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Bulk Assign Creator Levels</DialogTitle>
                      <DialogDescription>
                        Assign a level to {selectedCreators.length} selected creators.
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="py-4">
                      <div className="mb-4">
                        <Label htmlFor="bulk-level">Select Level</Label>
                        <Select
                          value={bulkLevelId?.toString() || ""}
                          onValueChange={(value) => setBulkLevelId(parseInt(value))}
                        >
                          <SelectTrigger id="bulk-level">
                            <SelectValue placeholder="Select a level" />
                          </SelectTrigger>
                          <SelectContent>
                            {levelsData?.map((level: CreatorLevel) => (
                              <SelectItem key={level.id} value={level.id.toString()}>
                                Level {level.level_number}: {level.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
                        onClick={handleBulkAssign}
                        disabled={bulkAssignLevelMutation.isPending}
                      >
                        {bulkAssignLevelMutation.isPending ? (
                          <>
                            <LoadingSpinner size="sm" className="mr-1" />
                            Assigning...
                          </>
                        ) : (
                          "Assign Level"
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            
            {/* Search and Filter */}
            <div className="flex items-center mb-4">
              <div className="relative flex-1 group">
                <Input
                  placeholder="Search creators..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-10 rounded-xl border-border/50 backdrop-blur-sm bg-background/70 
                   transition-all duration-300 focus:border-primary/50 focus:shadow-lg focus:shadow-primary/10"
                />
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2 transition-all duration-300 
                  group-focus-within:text-primary text-muted-foreground">
                  <Filter className="h-4 w-4" />
                </div>
                {searchQuery && (
                  <div 
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 cursor-pointer
                     hover:text-primary text-muted-foreground transition-all duration-200 p-1 rounded-full hover:bg-primary/10"
                    onClick={() => setSearchQuery("")}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                  </div>
                )}
                
                {/* Floating search hint */}
                <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 translate-y-full 
                  opacity-0 group-focus-within:opacity-70 transition-all duration-300 pointer-events-none">
                  <div className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md">
                    Type to search by name
                  </div>
                </div>
              </div>
            </div>
            
            {/* Creators Table - Responsive */}
            <Card>
              <CardContent className="p-0 overflow-auto">
                <div className="min-w-[800px] md:min-w-0">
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
                        <TableHead className="hidden sm:table-cell">Current Level</TableHead>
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
                          No creators found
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
                                  setSelectedCreators(prev => [...prev, creator.id]);
                                } else {
                                  setSelectedCreators(prev => prev.filter(id => id !== creator.id));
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
                                  className="h-8 w-8 rounded-full mr-2"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded-full bg-muted mr-2 flex items-center justify-center">
                                  {creator.creator_channel_name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-medium">
                                  {creator.creator_channel_name}
                                  {creator.verified && (
                                    <CheckCircle className="h-4 w-4 text-primary inline ml-1" />
                                  )}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            {creator.level_id ? (
                              levelsData?.find((level: CreatorLevel) => level.id === creator.level_id) ? (
                                <Badge className={levelColors[
                                  levelsData.find((level: CreatorLevel) => level.id === creator.level_id)?.level_number as keyof typeof levelColors
                                ] || ""}>
                                  {levelsData.find((level: CreatorLevel) => level.id === creator.level_id)?.name}
                                </Badge>
                              ) : 'Unknown'
                            ) : (
                              <Badge variant="outline">Unassigned</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={creator.level_id?.toString() || "null"}
                              onValueChange={(value) => {
                                handleLevelChange(
                                  creator.id, 
                                  value === "null" ? null : (value ? parseInt(value) : null)
                                );
                              }}
                            >
                              <SelectTrigger className="w-[160px] sm:w-[180px] ml-auto">
                                <SelectValue placeholder="Select a level" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="null">None</SelectItem>
                                {levelsData?.map((level: CreatorLevel) => (
                                  <SelectItem key={level.id} value={level.id.toString()}>
                                    Level {level.level_number}: {level.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </Tabs>
        </div>
      </div>
      
      {/* Create Level Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create New Creator Level</DialogTitle>
            <DialogDescription>
              Define requirements and perks for a new creator level.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="level_number">Level Number *</Label>
                <Input 
                  id="level_number" 
                  type="number" 
                  min="1"
                  value={currentLevel.level_number || ''}
                  onChange={(e) => handleInputChange('level_number', parseInt(e.target.value))}
                  required
                />
                <p className="text-xs text-muted-foreground">Unique identifier for this level (1-5)</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="name">Level Name *</Label>
                <Input 
                  id="name" 
                  value={currentLevel.name || ''}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">Display name for this level</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="required_casts">Required Casts *</Label>
                <Input 
                  id="required_casts" 
                  type="number" 
                  min="0"
                  value={currentLevel.required_casts || ''}
                  onChange={(e) => handleInputChange('required_casts', parseInt(e.target.value))}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="required_likes">Required Likes *</Label>
                <Input 
                  id="required_likes" 
                  type="number" 
                  min="0"
                  value={currentLevel.required_likes || ''}
                  onChange={(e) => handleInputChange('required_likes', parseInt(e.target.value))}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="required_followers">Required Followers *</Label>
                <Input 
                  id="required_followers" 
                  type="number" 
                  min="0"
                  value={currentLevel.required_followers || ''}
                  onChange={(e) => handleInputChange('required_followers', parseInt(e.target.value))}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="required_quality_score">Required Quality Score</Label>
                <Input 
                  id="required_quality_score" 
                  type="number" 
                  min="0"
                  max="100"
                  value={currentLevel.required_quality_score || ''}
                  onChange={(e) => handleInputChange('required_quality_score', parseInt(e.target.value))}
                />
                <p className="text-xs text-muted-foreground">Quality score from 0-100 (optional)</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="perks">Features/Perks</Label>
              <Textarea 
                id="perks"
                placeholder="Enter perks, one per line (e.g., 'basic_creator_profile', 'cast_upload', 'analytics')"
                value={(currentLevel.perks?.features || []).join('\n')}
                onChange={(e) => handlePerksChange(
                  e.target.value.split('\n').filter(line => line.trim() !== '')
                )}
              />
              <p className="text-xs text-muted-foreground">List of features available to creators at this level</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="badge_url">Badge URL</Label>
              <Input 
                id="badge_url" 
                value={currentLevel.badge_url || ''}
                onChange={(e) => handleInputChange('badge_url', e.target.value)}
              />
              <p className="text-xs text-muted-foreground">URL to badge image for this level (optional)</p>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="active" 
                checked={currentLevel.active}
                onCheckedChange={(checked) => handleInputChange('active', !!checked)}
              />
              <Label htmlFor="active">Active</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsCreateDialogOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateLevel}
              disabled={createLevelMutation.isPending}
            >
              {createLevelMutation.isPending ? (
                <>
                  <LoadingSpinner size="sm" className="mr-1" />
                  Creating...
                </>
              ) : (
                "Create Level"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Edit Level Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Creator Level</DialogTitle>
            <DialogDescription>
              Update requirements and perks for this creator level.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Level Number</Label>
                <Input 
                  value={currentLevel.level_number || ''}
                  disabled
                />
                <p className="text-xs text-muted-foreground">Level numbers cannot be changed</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-name">Level Name *</Label>
                <Input 
                  id="edit-name" 
                  value={currentLevel.name || ''}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-required_casts">Required Casts *</Label>
                <Input 
                  id="edit-required_casts" 
                  type="number" 
                  min="0"
                  value={currentLevel.required_casts || ''}
                  onChange={(e) => handleInputChange('required_casts', parseInt(e.target.value))}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-required_likes">Required Likes *</Label>
                <Input 
                  id="edit-required_likes" 
                  type="number" 
                  min="0"
                  value={currentLevel.required_likes || ''}
                  onChange={(e) => handleInputChange('required_likes', parseInt(e.target.value))}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-required_followers">Required Followers *</Label>
                <Input 
                  id="edit-required_followers" 
                  type="number" 
                  min="0"
                  value={currentLevel.required_followers || ''}
                  onChange={(e) => handleInputChange('required_followers', parseInt(e.target.value))}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-required_quality_score">Required Quality Score</Label>
                <Input 
                  id="edit-required_quality_score" 
                  type="number" 
                  min="0"
                  max="100"
                  value={currentLevel.required_quality_score || ''}
                  onChange={(e) => handleInputChange('required_quality_score', parseInt(e.target.value))}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-perks">Features/Perks</Label>
              <Textarea 
                id="edit-perks"
                placeholder="Enter perks, one per line (e.g., 'basic_creator_profile', 'cast_upload', 'analytics')"
                value={(currentLevel.perks?.features || []).join('\n')}
                onChange={(e) => handlePerksChange(
                  e.target.value.split('\n').filter(line => line.trim() !== '')
                )}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-badge_url">Badge URL</Label>
              <Input 
                id="edit-badge_url" 
                value={currentLevel.badge_url || ''}
                onChange={(e) => handleInputChange('badge_url', e.target.value)}
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="edit-active" 
                checked={currentLevel.active}
                onCheckedChange={(checked) => handleInputChange('active', !!checked)}
              />
              <Label htmlFor="edit-active">Active</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsEditDialogOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateLevel}
              disabled={updateLevelMutation.isPending}
            >
              {updateLevelMutation.isPending ? (
                <>
                  <LoadingSpinner size="sm" className="mr-1" />
                  Updating...
                </>
              ) : (
                "Update Level"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Level Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the "{currentLevel.name}" level?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <div className="flex items-center p-3 border rounded-md bg-amber-50">
              <AlertTriangle className="h-5 w-5 text-amber-500 mr-2" />
              <p className="text-sm text-amber-800">
                You cannot delete a level if it is assigned to any creators.
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsDeleteDialogOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDeleteLevel}
              disabled={deleteLevelMutation.isPending}
            >
              {deleteLevelMutation.isPending ? (
                <>
                  <LoadingSpinner size="sm" className="mr-1" />
                  Deleting...
                </>
              ) : (
                "Delete Level"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}