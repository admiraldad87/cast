import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser } from '@/hooks/use-user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { 
  MapPin, 
  Calendar, 
  Fish, 
  Heart, 
  MessageCircle, 
  Timer,
  Route,
  TrendingUp,
  Eye,
  Clock,
  Ruler,
  Target,
  Camera,
  Edit,
  Share,
  MoreHorizontal,
  MoreVertical,
  Plus,
  Upload,
  Image,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Settings,
  Ban,
  CheckCircle,
  Trash2
} from 'lucide-react';
import { format } from 'date-fns';
import TripMap from '@/components/TripMap';
import { apiRequest } from '@/lib/queryClient';

interface Trip {
  id: number;
  title: string;
  description: string;
  startDateTime: string;
  endDateTime?: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  isPublic: boolean;
  difficulty?: 'easy' | 'moderate' | 'hard' | 'expert';
  tags: string[];
  equipment: string[];
  photoUrls: string[];
  notes?: string;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  userId: number;
  user?: {
    username: string;
    avatarUrl?: string;
  };
}

interface TripWaypoint {
  id: number;
  tripId: number;
  latitude: number;
  longitude: number;
  order: number;
  name?: string;
  description?: string;
  type: 'start' | 'waypoint' | 'fishing_spot' | 'end';
  timestamp?: string;
  elevation?: number;
}

interface TripCatch {
  id: number;
  tripId: number;
  species: string;
  weight?: number;
  length?: number;
  description?: string;
  caughtAt: string;
  latitude?: number;
  longitude?: number;
  photoUrls: string[];
  lureUsed?: string;
  baitUsed?: string;
  weatherConditions?: string;
  waterConditions?: string;
  isReleased?: boolean;
}

interface TripStatistics {
  tripId: number;
  totalDistance?: number;
  totalDuration?: number;
  averageSpeed?: number;
  elevationGain?: number;
  elevationLoss?: number;
  uniqueSpeciesCaught: number;
  totalCatches: number;
  averageCatchWeight?: number;
  maxCatchWeight?: number;
  averageTemperature?: number;
  weather?: string;
}

interface TripComment {
  id: number;
  tripId: number;
  userId: number;
  content: string;
  createdAt: string;
  user: {
    username: string;
    avatarUrl?: string;
  };
}

interface TripDetails {
  trip: Trip;
  waypoints: TripWaypoint[];
  catches: TripCatch[];
  statistics?: TripStatistics;
  comments: TripComment[];
}

const FISH_SPECIES = [
  { value: 'largemouth-bass', label: 'Largemouth Bass' },
  { value: 'smallmouth-bass', label: 'Smallmouth Bass' },
  { value: 'spotted-bass', label: 'Spotted Bass' },
  { value: 'striped-bass', label: 'Striped Bass' },
  { value: 'white-bass', label: 'White Bass' },
  { value: 'northern-pike', label: 'Northern Pike' },
  { value: 'muskie', label: 'Muskie' },
  { value: 'walleye', label: 'Walleye' },
  { value: 'crappie', label: 'Crappie' },
  { value: 'bluegill', label: 'Bluegill' },
  { value: 'catfish', label: 'Catfish' },
  { value: 'trout', label: 'Trout' },
];

// Species that typically use lures (bass species)
const LURE_SPECIES = ['largemouth-bass', 'smallmouth-bass', 'spotted-bass', 'striped-bass', 'white-bass', 'northern-pike', 'muskie'];

// Species that typically use bait (catfish)
const BAIT_SPECIES = ['catfish'];

const catchFormSchema = z.object({
  species: z.string().min(1, "Species is required"),
  weight: z.string().optional().transform(val => val && val.trim() !== '' ? parseFloat(val) : undefined),
  length: z.string().optional().transform(val => val && val.trim() !== '' ? parseFloat(val) : undefined),
  description: z.string().optional(),
  lureUsed: z.string().optional(),
  baitUsed: z.string().optional(),
  isReleased: z.boolean().default(true),
  photoUrls: z.array(z.string()).default([]),
});

const editTripFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.enum(['planned', 'active', 'completed', 'cancelled']),
  isPublic: z.boolean(),
  difficulty: z.enum(['easy', 'moderate', 'hard', 'expert']).optional(),
  tags: z.array(z.string()).default([]),
  equipment: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

const statusColors = {
  planned: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-800',
  cancelled: 'bg-red-100 text-red-800'
};

const difficultyColors = {
  easy: 'bg-green-100 text-green-800',
  moderate: 'bg-yellow-100 text-yellow-800',
  hard: 'bg-orange-100 text-orange-800',
  expert: 'bg-red-100 text-red-800'
};

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [location] = useLocation();
  const { user, isLoggedIn } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditingRoute, setIsEditingRoute] = useState(false);
  const [isAddCatchOpen, setIsAddCatchOpen] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxImages, setLightboxImages] = useState<{ url: string; caption?: string }[]>([]);
  const [editingCatchId, setEditingCatchId] = useState<number | null>(null);
  const [editingCatchPhotos, setEditingCatchPhotos] = useState<string[]>([]);
  const [isEditTripOpen, setIsEditTripOpen] = useState(false);

  // Add catch form
  const catchForm = useForm<z.infer<typeof catchFormSchema>>({
    resolver: zodResolver(catchFormSchema),
    defaultValues: {
      species: '',
      weight: '',
      length: '',
      description: '',
      lureUsed: '',
      baitUsed: '',
      isReleased: true,
      photoUrls: [],
    },
  });

  // Watch species selection to show/hide conditional fields
  const watchedSpecies = catchForm.watch('species');

  // Edit trip form
  const editTripForm = useForm<z.infer<typeof editTripFormSchema>>({
    resolver: zodResolver(editTripFormSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'planned',
      isPublic: true,
      difficulty: undefined,
      tags: [],
      equipment: [],
      notes: ''
    }
  });

  // Lightbox functionality
  const openLightbox = (images: { url: string; caption?: string }[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
    setLightboxImages([]);
    setLightboxIndex(0);
  };

  const nextImage = () => {
    setLightboxIndex((prev) => (prev + 1) % lightboxImages.length);
  };

  const prevImage = () => {
    setLightboxIndex((prev) => (prev - 1 + lightboxImages.length) % lightboxImages.length);
  };

  // Get all trip images for gallery
  const getAllTripImages = () => {
    const images: { url: string; caption?: string }[] = [];
    
    // Add trip photos (only if they exist)
    if (trip?.photoUrls?.length) {
      trip.photoUrls.forEach((url, index) => {
        images.push({ url, caption: `Trip Photo ${index + 1}` });
      });
    }
    
    // Add catch photos (only if they exist)
    catches?.forEach((catch_, catchIndex) => {
      if (catch_.photoUrls?.length) {
        catch_.photoUrls.forEach((url, index) => {
          images.push({ 
            url, 
            caption: `${catch_.species} - ${format(new Date(catch_.caughtAt), 'PPp')}` 
          });
        });
      }
    });
    
    return images;
  };

  // Photo upload handler
  const handlePhotoUpload = async (files: FileList) => {
    const uploadPromises = Array.from(files).map(async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/objects/upload-file', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      
      if (!response.ok) throw new Error('Upload failed');
      return response.json();
    });
    
    try {
      const results = await Promise.all(uploadPromises);
      const photoUrls = results.map(result => result.url);
      const newPhotos = [...uploadedPhotos, ...photoUrls];
      setUploadedPhotos(newPhotos);
      catchForm.setValue('photoUrls', newPhotos);
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'Failed to upload photos. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = uploadedPhotos.filter((_, i) => i !== index);
    setUploadedPhotos(newPhotos);
    catchForm.setValue('photoUrls', newPhotos);
  };

  // Edit catch photos functions
  const startEditingPhotos = (catch_: any) => {
    const photos = catch_.photoUrls?.length ? catch_.photoUrls : [];
    setEditingCatchId(catch_.id);
    setEditingCatchPhotos([...photos]);
  };

  const cancelEditingPhotos = () => {
    setEditingCatchId(null);
    setEditingCatchPhotos([]);
  };

  const addPhotoToEditingCatch = async (files: FileList) => {
    const uploadPromises = Array.from(files).map(async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/objects/upload-file', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      
      if (!response.ok) throw new Error('Upload failed');
      return response.json();
    });
    
    try {
      const results = await Promise.all(uploadPromises);
      const newPhotoUrls = results.map(result => result.url);
      setEditingCatchPhotos(prev => [...prev, ...newPhotoUrls]);
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'Failed to upload photos. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const removePhotoFromEditingCatch = (index: number) => {
    setEditingCatchPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const saveEditingPhotos = () => {
    if (editingCatchId) {
      updateCatchPhotosMutation.mutate({
        catchId: editingCatchId,
        photoUrls: editingCatchPhotos
      });
    }
  };

  // Update catch photos mutation
  const updateCatchPhotosMutation = useMutation({
    mutationFn: async ({ catchId, photoUrls }: { catchId: number; photoUrls: string[] }) => {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/trips/${id}/catches/${catchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ photoUrls }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update catch photos');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trips', id, 'catches'] });
      setEditingCatchId(null);
      setEditingCatchPhotos([]);
      toast({
        title: 'Success',
        description: 'Catch photos updated successfully!',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update catch photos. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Create catch mutation
  const createCatchMutation = useMutation({
    mutationFn: async (data: z.infer<typeof catchFormSchema>) => {
      const token = localStorage.getItem('auth_token');
      
      // Transform frontend field names to backend field names and convert species slug to label
      const speciesLabel = FISH_SPECIES.find(s => s.value === data.species)?.label || data.species;
      const payload = {
        species: speciesLabel,
        weight: data.weight ? parseFloat(data.weight) : undefined,
        length: data.length ? parseFloat(data.length) : undefined,
        description: data.description,
        lureUsed: data.lureUsed,
        baitUsed: data.baitUsed,
        isReleased: data.isReleased,
        photoUrls: data.photoUrls || []
      };
      
      const response = await fetch(`/api/trips/${id}/catches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to create catch');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${id}/catches`] });
      setIsAddCatchOpen(false);
      catchForm.reset();
      toast({
        title: 'Success!',
        description: 'Catch added successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add catch.',
        variant: 'destructive',
      });
    },
  });

  const handleAddCatch = (data: z.infer<typeof catchFormSchema>) => {
    createCatchMutation.mutate(data);
  };

  // Handle edit trip
  const handleEditTrip = () => {
    if (trip) {
      editTripForm.reset({
        title: trip.title,
        description: trip.description || '',
        status: trip.status,
        isPublic: trip.isPublic,
        difficulty: trip.difficulty,
        tags: trip.tags || [],
        equipment: trip.equipment || [],
        notes: trip.notes || ''
      });
      setIsEditTripOpen(true);
    }
  };

  const handleEditTripSubmit = (data: z.infer<typeof editTripFormSchema>) => {
    updateTripMutation.mutate(data);
  };

  const handleCancelTrip = () => {
    if (window.confirm('Are you sure you want to cancel this trip?')) {
      cancelTripMutation.mutate();
    }
  };

  const handleCompleteTrip = () => {
    completeTripMutation.mutate();
  };

  // Waypoint management mutations
  const createWaypointMutation = useMutation({
    mutationFn: async ({ lat, lng, name, description, type }: { 
      lat: number; 
      lng: number; 
      name?: string; 
      description?: string; 
      type: 'start' | 'waypoint' | 'catch' | 'rest' | 'end';
    }) => {
      const token = localStorage.getItem('auth_token');
      const waypointCount = tripData?.waypoints.length || 0;
      
      const response = await fetch(`/api/trips/${id}/waypoints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          order: waypointCount + 1,
          name,
          notes: description,
          type: type === 'waypoint' ? 'waypoint' : (type === 'catch' ? 'catch' : type),
          timestamp: new Date().toISOString(),
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create waypoint');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      toast({
        title: 'Waypoint added!',
        description: 'Your waypoint has been saved to your route.',
      });
    },
    onError: () => {
      toast({
        title: 'Error adding waypoint',
        description: 'Please try again.',
        variant: 'destructive',
      });
    },
  });

  const deleteWaypointMutation = useMutation({
    mutationFn: async (waypointId: number) => {
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/trips/${id}/waypoints/${waypointId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete waypoint');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      toast({
        title: 'Waypoint deleted!',
        description: 'The waypoint has been removed from your route.',
      });
    },
    onError: () => {
      toast({
        title: 'Error deleting waypoint',
        description: 'Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Handle URL parameters for direct tab navigation and editing
  useEffect(() => {
    const urlParams = new URLSearchParams(location.split('?')[1] || '');
    const tabParam = urlParams.get('tab');
    const editParam = urlParams.get('edit');
    
    if (tabParam) {
      setActiveTab(tabParam);
    }
    
    if (editParam === 'true' && tabParam === 'route') {
      setIsEditingRoute(true);
      toast({
        title: 'Ready to plan your route!',
        description: 'Click on the map to add waypoints and plan your fishing adventure.',
      });
    }
  }, [location, toast]);

  const { data: tripData, isLoading, error } = useQuery({
    queryKey: ['trip', id],
    queryFn: async (): Promise<TripDetails> => {
      const response = await fetch(`/api/trips/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Trip not found');
        }
        if (response.status === 403) {
          throw new Error('Access denied');
        }
        throw new Error('Failed to fetch trip');
      }
      return response.json();
    },
  });

  const likeMutation = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/trips/${id}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to toggle like');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to like trip. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Trip update mutation
  const updateTripMutation = useMutation({
    mutationFn: async (data: z.infer<typeof editTripFormSchema>) => {
      return await apiRequest('PUT', `/api/trips/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      setIsEditTripOpen(false);
      toast({
        title: "Trip updated successfully",
        description: "Your trip has been updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update trip",
        variant: "destructive",
      });
    },
  });

  // Trip cancel mutation
  const cancelTripMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('PUT', `/api/trips/${id}`, { status: 'cancelled' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      toast({
        title: "Trip cancelled",
        description: "Your trip has been cancelled.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel trip",
        variant: "destructive",
      });
    },
  });

  // Trip complete mutation
  const completeTripMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('PUT', `/api/trips/${id}`, { status: 'completed' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      toast({
        title: "Trip completed",
        description: "Your trip has been marked as completed!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete trip",
        variant: "destructive",
      });
    },
  });

  const formatDuration = (minutes?: number) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatDistance = (miles?: number) => {
    if (!miles) return 'N/A';
    return `${miles.toFixed(1)} miles`;
  };

  const formatWeight = (weight?: number) => {
    if (!weight) return 'N/A';
    return `${weight} lbs`;
  };

  const formatLength = (length?: number) => {
    if (!length) return 'N/A';
    return `${length}"`;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
            <div className="space-y-4">
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-4">Trip Not Found</h2>
            <p className="text-muted-foreground mb-4">
              {error.message || 'The trip you\'re looking for doesn\'t exist or you don\'t have access to it.'}
            </p>
            <Button onClick={() => window.history.back()}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!tripData) return null;

  const { trip, waypoints, catches, statistics, comments } = tripData;
  const isOwner = user?.id === trip.userId || user?.id === String(trip.userId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative p-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-4xl lg:text-5xl font-bold tracking-tight">{trip.title}</h1>
                  <Badge 
                    className="bg-white/20 text-white border-white/30 text-sm font-medium"
                  >
                    {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                  </Badge>
                  {trip.difficulty && (
                    <Badge className="bg-white/20 text-white border-white/30 text-sm font-medium">
                      {trip.difficulty.charAt(0).toUpperCase() + trip.difficulty.slice(1)}
                    </Badge>
                  )}
                </div>
                
                <div className="flex flex-wrap items-center gap-6 text-blue-100">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    <span className="font-medium">{format(new Date(trip.startDateTime), 'PPP p')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    <span className="font-medium">{trip.viewCount} views</span>
                  </div>
                </div>
                
                {trip.description && (
                  <p className="text-lg text-blue-50 leading-relaxed max-w-2xl">{trip.description}</p>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
            {isLoggedIn && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => likeMutation.mutate()}
                disabled={likeMutation.isPending}
                className="flex items-center gap-2 bg-white/90 text-gray-900 border-white/20 hover:bg-white hover:text-gray-900"
              >
                <Heart className={`w-4 h-4 ${trip.likeCount > 0 ? 'fill-current' : ''}`} />
                <span>{trip.likeCount}</span>
              </Button>
            )}
            
            {isOwner && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="secondary"
                    size="sm"
                    className="bg-white/90 text-gray-900 border-white/20 hover:bg-white hover:text-gray-900"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={handleEditTrip}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Trip
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      setActiveTab('route');
                      setIsEditingRoute(true);
                      toast({
                        title: 'Edit mode enabled',
                        description: 'You can now add, edit, or remove waypoints on your route.',
                      });
                    }}
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    Edit Route
                  </DropdownMenuItem>
                  {trip.status === 'planned' && (
                    <DropdownMenuItem onClick={handleCompleteTrip}>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Mark Complete
                    </DropdownMenuItem>
                  )}
                  {trip.status !== 'cancelled' && (
                    <DropdownMenuItem onClick={handleCancelTrip} className="text-red-600">
                      <X className="w-4 h-4 mr-2" />
                      Cancel Trip
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
            <Button 
              variant="secondary" 
              size="sm"
              className="bg-white/90 text-gray-900 border-white/20 hover:bg-white hover:text-gray-900"
            >
              <Share className="w-4 h-4" />
            </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview" className="flex items-center gap-1">
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">Overview</span>
              </TabsTrigger>
              <TabsTrigger value="route" className="flex items-center gap-1">
                <Route className="w-4 h-4" />
                <span className="hidden sm:inline">Route</span>
              </TabsTrigger>
              <TabsTrigger value="catches" className="flex items-center gap-1">
                <Fish className="w-4 h-4" />
                <span className="hidden sm:inline">Catches</span>
              </TabsTrigger>
              <TabsTrigger value="timeline" className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span className="hidden sm:inline">Timeline</span>
              </TabsTrigger>
              <TabsTrigger value="comments" className="flex items-center gap-1">
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Comments</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6">
              <div className="space-y-6">
                {/* Photo Gallery */}
                {trip.photoUrls?.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Camera className="w-5 h-5" />
                          Photos ({trip.photoUrls?.length || 0})
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            if (trip.photoUrls?.length) {
                              openLightbox(
                                trip.photoUrls.map((url, i) => ({ url, caption: `Trip Photo ${i + 1}` })), 
                                0
                              );
                            }
                          }}
                        >
                          View All
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {trip.photoUrls?.length ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {trip.photoUrls.slice(0, 6).map((url, index) => (
                            <div key={index} className="relative group cursor-pointer">
                              <img
                                src={url}
                                alt={`Trip photo ${index + 1}`}
                                className="w-full h-32 object-cover rounded-lg transition-transform group-hover:scale-105"
                                onClick={() => openLightbox(
                                  trip.photoUrls.map((url, i) => ({ url, caption: `Trip Photo ${i + 1}` })), 
                                  index
                                )}
                              />
                              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded-lg transition-all flex items-center justify-center">
                                <Image className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </div>
                          ))}
                          {trip.photoUrls.length > 6 && (
                            <div 
                              className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center text-muted-foreground cursor-pointer hover:bg-gray-200 transition-colors"
                              onClick={() => openLightbox(
                                trip.photoUrls.map((url, i) => ({ url, caption: `Trip Photo ${i + 1}` })), 
                                6
                              )}
                            >
                              +{trip.photoUrls.length - 6} more
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-32 bg-gray-50 rounded-lg text-gray-500">
                          <div className="text-center">
                            <Camera className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No photos yet</p>
                            <p className="text-xs text-gray-400">Upload photos to see them here</p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Statistics Grid */}
                {statistics && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Trip Statistics</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold">{formatDistance(statistics.totalDistance)}</div>
                          <div className="text-sm text-muted-foreground">Distance</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold">{formatDuration(statistics.totalDuration)}</div>
                          <div className="text-sm text-muted-foreground">Duration</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold">{statistics.totalCatches}</div>
                          <div className="text-sm text-muted-foreground">Total Catches</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold">{statistics.uniqueSpeciesCaught}</div>
                          <div className="text-sm text-muted-foreground">Species</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Equipment */}
                {trip.equipment.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Equipment & Gear</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {trip.equipment.map((item, index) => (
                          <Badge key={index} variant="secondary">
                            {item}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Notes */}
                {trip.notes && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Notes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="whitespace-pre-wrap">{trip.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="route" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Route className="w-5 h-5" />
                    Route & Waypoints
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {waypoints.length > 0 || isEditingRoute ? (
                    <div className="space-y-4">
                      {isEditingRoute && (
                        <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                          <div>
                            <div className="font-medium text-blue-900">Route Planning Mode</div>
                            <div className="text-sm text-blue-700">Click on the map to add waypoints</div>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              setIsEditingRoute(false);
                              toast({
                                title: 'Edit mode disabled',
                                description: 'Route editing has been turned off.',
                              });
                            }}
                          >
                            Done Editing
                          </Button>
                        </div>
                      )}
                      
                      <TripMap
                        waypoints={waypoints}
                        isEditMode={isEditingRoute}
                        onAddWaypoint={(lat, lng, name, description, type) => {
                          createWaypointMutation.mutate({ 
                            lat, 
                            lng, 
                            name, 
                            description, 
                            type: type || 'waypoint' 
                          });
                        }}
                        onDeleteWaypoint={(waypointId) => {
                          deleteWaypointMutation.mutate(waypointId);
                        }}
                      />
                      
                      <div className="space-y-2">
                        <h4 className="font-semibold">Waypoints</h4>
                        {waypoints.map((waypoint, index) => (
                          <div key={waypoint.id} className="flex items-center gap-3 p-3 border rounded-lg">
                            <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-semibold">
                              {index + 1}
                            </div>
                            <div className="flex-1">
                              <div className="font-medium">{waypoint.name || `Waypoint ${index + 1}`}</div>
                              {waypoint.description && (
                                <div className="text-sm text-muted-foreground">{waypoint.description}</div>
                              )}
                              <div className="text-xs text-muted-foreground">
                                {parseFloat(waypoint.latitude).toFixed(6)}, {parseFloat(waypoint.longitude).toFixed(6)}
                              </div>
                            </div>
                            <Badge variant="outline">{waypoint.type}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground space-y-4">
                      <div>No route data available</div>
                      {isOwner && (
                        <Button 
                          onClick={() => {
                            setIsEditingRoute(true);
                            toast({
                              title: 'Start planning your route!',
                              description: 'Add waypoints to plan your fishing adventure.',
                            });
                          }}
                        >
                          <MapPin className="w-4 h-4 mr-2" />
                          Plan Your Route
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="catches" className="mt-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                      <Fish className="w-5 h-5" />
                      Catches ({catches.length})
                    </CardTitle>
                    {isOwner && (
                      <Dialog open={isAddCatchOpen} onOpenChange={setIsAddCatchOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm" 
                            className="flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            Add Catch
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Add New Catch</DialogTitle>
                          </DialogHeader>
                          <Form {...catchForm}>
                            <form onSubmit={catchForm.handleSubmit(handleAddCatch)} className="space-y-4">
                              <FormField
                                control={catchForm.control}
                                name="species"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Species *</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select species" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        {FISH_SPECIES.map((species) => (
                                          <SelectItem key={species.value} value={species.value}>
                                            {species.label}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <div className="grid grid-cols-2 gap-4">
                                <FormField
                                  control={catchForm.control}
                                  name="weight"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Weight (lbs)</FormLabel>
                                      <FormControl>
                                        <Input placeholder="2.5" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={catchForm.control}
                                  name="length"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Length (inches)</FormLabel>
                                      <FormControl>
                                        <Input placeholder="14" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                              {/* Conditional Lure/Bait Fields Based on Species */}
                              {watchedSpecies && (
                                <div className="grid grid-cols-1 gap-4">
                                  {LURE_SPECIES.includes(watchedSpecies) && (
                                    <FormField
                                      control={catchForm.control}
                                      name="lureUsed"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Lure Used</FormLabel>
                                          <FormControl>
                                            <Input placeholder="e.g., Crankbait, Spinnerbait, Jig" {...field} />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  )}
                                  {BAIT_SPECIES.includes(watchedSpecies) && (
                                    <FormField
                                      control={catchForm.control}
                                      name="baitUsed"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Bait Used</FormLabel>
                                          <FormControl>
                                            <Input placeholder="e.g., Worms, Stink Bait, Cut Bait" {...field} />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  )}
                                  {!LURE_SPECIES.includes(watchedSpecies) && !BAIT_SPECIES.includes(watchedSpecies) && (
                                    <div className="grid grid-cols-2 gap-4">
                                      <FormField
                                        control={catchForm.control}
                                        name="lureUsed"
                                        render={({ field }) => (
                                          <FormItem>
                                            <FormLabel>Lure Used (optional)</FormLabel>
                                            <FormControl>
                                              <Input placeholder="If using lures" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                          </FormItem>
                                        )}
                                      />
                                      <FormField
                                        control={catchForm.control}
                                        name="baitUsed"
                                        render={({ field }) => (
                                          <FormItem>
                                            <FormLabel>Bait Used (optional)</FormLabel>
                                            <FormControl>
                                              <Input placeholder="If using bait" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                          </FormItem>
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                              )}
                              <FormField
                                control={catchForm.control}
                                name="description"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                      <Textarea placeholder="Tell us about this catch..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={catchForm.control}
                                name="isReleased"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                                    <div className="space-y-0.5">
                                      <FormLabel>Released</FormLabel>
                                      <div className="text-sm text-muted-foreground">
                                        Was this fish released back into the water?
                                      </div>
                                    </div>
                                    <FormControl>
                                      <Switch
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              
                              {/* Photo Upload Section */}
                              <div className="space-y-3">
                                <FormLabel>Photos/Videos</FormLabel>
                                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                                  <div className="text-center">
                                    <Upload className="mx-auto h-8 w-8 text-gray-400" />
                                    <p className="text-sm text-gray-600 mt-2">
                                      Click to upload or drag and drop
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      PNG, JPG, MP4 up to 10MB
                                    </p>
                                    <input
                                      type="file"
                                      multiple
                                      accept="image/*,video/*"
                                      onChange={(e) => {
                                        if (e.target.files && e.target.files.length > 0) {
                                          handlePhotoUpload(e.target.files);
                                        }
                                      }}
                                      className="mt-2"
                                    />
                                  </div>
                                </div>
                                
                                {/* Photo Preview */}
                                {uploadedPhotos.length > 0 && (
                                  <div className="grid grid-cols-3 gap-2">
                                    {uploadedPhotos.map((photo, index) => (
                                      <div key={index} className="relative">
                                        <img 
                                          src={photo} 
                                          alt={`Upload ${index + 1}`}
                                          className="w-full h-20 object-cover rounded"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => removePhoto(index)}
                                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex justify-end gap-3">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => setIsAddCatchOpen(false)}
                                >
                                  Cancel
                                </Button>
                                <Button 
                                  type="submit" 
                                  disabled={createCatchMutation.isPending}
                                >
                                  {createCatchMutation.isPending ? 'Adding...' : 'Add Catch'}
                                </Button>
                              </div>
                            </form>
                          </Form>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {catches.length > 0 ? (
                    <div className="space-y-4">
                      {catches.map((catch_, index) => (
                        <div key={catch_.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold">{catch_.species}</h4>
                              <div className="text-sm text-muted-foreground">
                                {format(new Date(catch_.caughtAt), 'PPp')}
                              </div>
                            </div>
                            <div className="text-right text-sm">
                              {catch_.weight && <div>Weight: {catch_.weight} lbs</div>}
                              {catch_.length && <div>Length: {catch_.length} in</div>}
                            </div>
                          </div>
                          
                          {/* Photo Gallery */}
                          {catch_.photoUrls?.length > 0 ? (
                            <div className="mt-3">
                              <div className="grid grid-cols-2 gap-2">
                                {catch_.photoUrls.map((photo, photoIndex) => (
                                  <div key={photoIndex} className="relative group cursor-pointer">
                                    <img
                                      src={photo}
                                      alt={`${catch_.species} ${photoIndex + 1}`}
                                      className="w-full h-32 object-cover rounded transition-transform group-hover:scale-105"
                                      onClick={() => openLightbox(
                                        catch_.photoUrls.map((url, i) => ({ 
                                          url, 
                                          caption: `${catch_.species} - Photo ${i + 1}` 
                                        })), 
                                        photoIndex
                                      )}
                                    />
                                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded transition-all flex items-center justify-center">
                                      <Image className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 p-4 bg-gray-50 rounded-lg text-center">
                              <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                              <p className="text-sm text-gray-500">No photos for this catch</p>
                            </div>
                          )}
                          
                          {catch_.description && (
                            <p className="text-sm mb-2">{catch_.description}</p>
                          )}
                          
                          {isOwner && (
                            <div className="flex gap-2 mt-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startEditingPhotos(catch_)}
                                className="text-xs"
                              >
                                <Edit className="w-3 h-3 mr-1" />
                                Edit Photos
                              </Button>
                            </div>
                          )}
                          
                          <div className="flex flex-wrap gap-2 text-xs">
                            {catch_.lureUsed && (
                              <Badge variant="outline">Lure: {catch_.lureUsed}</Badge>
                            )}
                            {catch_.baitUsed && (
                              <Badge variant="outline">Bait: {catch_.baitUsed}</Badge>
                            )}
                            {catch_.isReleased && (
                              <Badge variant="secondary">Released</Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No catches recorded for this trip
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="timeline" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Trip Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Trip Start */}
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-3 h-3 rounded-full ${
                          trip.status === 'completed' ? 'bg-green-500' : 
                          trip.status === 'active' ? 'bg-blue-500' : 
                          'bg-gray-300 border-2 border-gray-400'
                        }`}></div>
                        <div className="w-0.5 h-full bg-gray-200"></div>
                      </div>
                      <div className="flex-1 pb-6">
                        <div className="font-medium">
                          {trip.status === 'completed' ? 'Trip Started' : 
                           trip.status === 'active' ? 'Trip Started' : 
                           'Trip Planned'}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {format(new Date(trip.startDateTime), 'PPP p')}
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {trip.description}
                        </div>
                      </div>
                    </div>

                    {/* Waypoints and Catches Timeline */}
                    {(() => {
                      const timelineEvents: Array<{
                        type: 'waypoint' | 'catch';
                        data: any;
                        timestamp: string;
                      }> = [];
                      
                      // Add waypoints
                      waypoints.forEach((waypoint) => {
                        timelineEvents.push({
                          type: 'waypoint',
                          data: waypoint,
                          timestamp: waypoint.timestamp || trip.startDateTime,
                        });
                      });
                      
                      // Add catches
                      catches.forEach((catch_) => {
                        timelineEvents.push({
                          type: 'catch',
                          data: catch_,
                          timestamp: catch_.caughtAt,
                        });
                      });
                      
                      // Sort by timestamp
                      timelineEvents.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                      
                      return timelineEvents.map((event, index) => (
                        <div key={`${event.type}-${event.data.id}`} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className={`w-3 h-3 rounded-full ${
                              trip.status === 'completed' ? 
                                (event.type === 'catch' ? 'bg-blue-500' : 'bg-orange-500') :
                              trip.status === 'active' ? 
                                (event.type === 'catch' ? 'bg-blue-400' : 'bg-orange-400') :
                                'bg-gray-300 border border-gray-400'
                            }`}></div>
                            {index < timelineEvents.length - 1 && (
                              <div className="w-0.5 h-full bg-gray-200"></div>
                            )}
                          </div>
                          <div className="flex-1 pb-6">
                            {event.type === 'catch' ? (
                              <div>
                                <div className="font-medium flex items-center gap-2">
                                  <Fish className="w-4 h-4" />
                                  Caught {event.data.species}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {format(new Date(event.timestamp), 'p')}
                                </div>
                                <div className="text-sm mt-1">
                                  {event.data.weight && `${event.data.weight} lbs`}
                                  {event.data.weight && event.data.length && ' • '}
                                  {event.data.length && `${event.data.length} in`}
                                  {event.data.isReleased && ' • Released'}
                                </div>
                                {event.data.photoUrls?.length > 0 && (
                                  <div className="flex gap-2 mt-2">
                                    {event.data.photoUrls.slice(0, 3).map((url: string, idx: number) => (
                                      <img
                                        key={idx}
                                        src={url}
                                        alt={`${event.data.species} photo`}
                                        className="w-12 h-12 object-cover rounded cursor-pointer hover:opacity-80"
                                        onClick={() => openLightbox(
                                          event.data.photoUrls.map((u: string, i: number) => ({ 
                                            url: u, 
                                            caption: `${event.data.species} - Photo ${i + 1}` 
                                          })), 
                                          idx
                                        )}
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div>
                                <div className="font-medium flex items-center gap-2">
                                  <MapPin className="w-4 h-4" />
                                  {event.data.name || `Waypoint ${event.data.order}`}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {format(new Date(event.timestamp), 'p')}
                                </div>
                                {event.data.description && (
                                  <div className="text-sm mt-1">{event.data.description}</div>
                                )}
                                <Badge variant="outline" className="mt-1 text-xs">
                                  {event.data.type}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      ));
                    })()}

                    {/* Trip End */}
                    {trip.endDateTime && (
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full ${
                            trip.status === 'completed' ? 'bg-red-500' : 'bg-gray-300 border border-gray-400'
                          }`}></div>
                        </div>
                        <div className="flex-1">
                          <div className="font-medium">
                            {trip.status === 'completed' ? 'Trip Ended' : 'Trip End Planned'}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(trip.endDateTime), 'PPP p')}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="comments" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    Comments ({comments.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {comments.length > 0 ? (
                    <div className="space-y-4">
                      {comments.map((comment) => (
                        <div key={comment.id} className="flex gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={comment.user.avatarUrl} />
                            <AvatarFallback>
                              {comment.user.username.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-sm">{comment.user.username}</span>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(comment.createdAt), 'PPp')}
                              </span>
                            </div>
                            <p className="text-sm">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No comments yet
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Edit Catch Photos Dialog */}
        {editingCatchId && (
          <Dialog open={!!editingCatchId} onOpenChange={() => cancelEditingPhotos()}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Edit Catch Photos</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* Current Photos */}
                {editingCatchPhotos.length > 0 && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Current Photos</label>
                    <div className="grid grid-cols-3 gap-2">
                      {editingCatchPhotos.map((photo, index) => (
                        <div key={index} className="relative group">
                          <img 
                            src={photo} 
                            alt={`Catch photo ${index + 1}`}
                            className="w-full h-24 object-cover rounded"
                          />
                          <button
                            type="button"
                            onClick={() => removePhotoFromEditingCatch(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Add More Photos */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">Add More Photos</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                    <div className="text-center">
                      <Upload className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="text-sm text-gray-600 mt-2">
                        Click to upload or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        PNG, JPG, MP4 up to 10MB
                      </p>
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            addPhotoToEditingCatch(e.target.files);
                          }
                        }}
                        className="mt-2"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelEditingPhotos}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="button"
                    onClick={saveEditingPhotos}
                    disabled={updateCatchPhotosMutation.isPending}
                  >
                    {updateCatchPhotosMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Trip Info */}
          <Card>
            <CardHeader>
              <CardTitle>Trip Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div>
                  <div className="font-medium">Start</div>
                  <div className="text-muted-foreground">
                    {format(new Date(trip.startDateTime), 'PPp')}
                  </div>
                </div>
              </div>
              
              {trip.endDateTime && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">End</div>
                    <div className="text-muted-foreground">
                      {format(new Date(trip.endDateTime), 'PPp')}
                    </div>
                  </div>
                </div>
              )}
              
              <Separator />
              
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <div className="text-muted-foreground">Waypoints</div>
                  <div className="font-medium">{waypoints.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Catches</div>
                  <div className="font-medium">{catches.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Views</div>
                  <div className="font-medium">{trip.viewCount}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Likes</div>
                  <div className="font-medium">{trip.likeCount}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Creator Info */}
          {trip.user && (
            <Card>
              <CardHeader>
                <CardTitle>Trip Creator</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={trip.user.avatarUrl} />
                    <AvatarFallback>
                      {trip.user.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">{trip.user.username}</div>
                    <div className="text-sm text-muted-foreground">Trip Creator</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Edit Trip Modal */}
      <Dialog open={isEditTripOpen} onOpenChange={setIsEditTripOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Trip</DialogTitle>
            <DialogDescription>
              Update your trip details and settings.
            </DialogDescription>
          </DialogHeader>
          <Form {...editTripForm}>
            <form onSubmit={editTripForm.handleSubmit(handleEditTripSubmit)} className="space-y-4">
              <FormField
                control={editTripForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trip Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter trip title..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editTripForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe your fishing trip..."
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editTripForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="planned">Planned</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editTripForm.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Difficulty</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select difficulty" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="easy">Easy</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="hard">Hard</SelectItem>
                          <SelectItem value="expert">Expert</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={editTripForm.control}
                name="isPublic"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Public Trip</FormLabel>
                      <FormDescription>
                        Make this trip visible to other users
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={editTripForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Private Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Add private notes about this trip..."
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      These notes are only visible to you
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditTripOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateTripMutation.isPending}
                >
                  {updateTripMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <Dialog open={lightboxOpen} onOpenChange={closeLightbox}>
          <DialogContent className="max-w-4xl w-full h-[90vh] p-0">
            <div className="relative w-full h-full bg-black rounded-lg overflow-hidden">
              {/* Close button */}
              <button
                onClick={closeLightbox}
                className="absolute top-4 right-4 z-50 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Navigation buttons */}
              {lightboxImages.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 z-50 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-colors"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 z-50 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-colors"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}

              {/* Image */}
              <div className="w-full h-full flex items-center justify-center">
                <img
                  src={lightboxImages[lightboxIndex]?.url}
                  alt={lightboxImages[lightboxIndex]?.caption || 'Photo'}
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              {/* Caption and counter */}
              <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white p-4">
                <div className="flex justify-between items-center">
                  <div className="text-sm">
                    {lightboxImages[lightboxIndex]?.caption}
                  </div>
                  <div className="text-sm">
                    {lightboxIndex + 1} of {lightboxImages.length}
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
      </div>
    </div>
  );
}