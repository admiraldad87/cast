import React, { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { ThemeColors, ThemeType, ThemeData } from '@/hooks/use-theme';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle, CircleX, Edit, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Schema for theme form validation
const colorSchema = z.object({
  background: z.string(),
  foreground: z.string(),
  primary: z.string(),
  secondary: z.string(),
  accent: z.string(),
  card: z.string(),
  muted: z.string()
});

// Fixed optional schema - allowing empty strings
const optionalColorSchema = z.object({
  background: z.string().optional().or(z.literal('')),
  foreground: z.string().optional().or(z.literal('')),
  primary: z.string().optional().or(z.literal('')),
  secondary: z.string().optional().or(z.literal('')),
  accent: z.string().optional().or(z.literal('')),
  card: z.string().optional().or(z.literal('')),
  muted: z.string().optional().or(z.literal(''))
});

const themeFormSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(2, 'Theme name must be at least 2 characters'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters'),
  colorScheme: z.enum(['light', 'dark']),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
  colors: colorSchema,
  // Make the entire object optional as well as individual properties
  headerColors: optionalColorSchema.optional().or(z.object({})),
  sidebarColors: optionalColorSchema.optional().or(z.object({})),
  navMenuColors: optionalColorSchema.optional().or(z.object({})),
  creekContainerColors: optionalColorSchema.optional().or(z.object({})),
  iconColors: optionalColorSchema.optional().or(z.object({})),
  buttonColors: optionalColorSchema.optional().or(z.object({})),
  cardColors: optionalColorSchema.optional().or(z.object({})),
  avatarColors: optionalColorSchema.optional().or(z.object({})),
  backgroundElementColors: optionalColorSchema.optional().or(z.object({})),
  cssDesktop: z.string().optional().or(z.literal('')),
  cssTablet: z.string().optional().or(z.literal('')),
  cssMobile: z.string().optional().or(z.literal(''))
});

type ThemeFormValues = z.infer<typeof themeFormSchema>;

const ThemeManager = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTheme, setSelectedTheme] = useState<ThemeData | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isResetUsersConfirmOpen, setIsResetUsersConfirmOpen] = useState(false);
  const [cssTab, setCssTab] = useState<string>('desktop');
  const [colorTab, setColorTab] = useState<string>('main');

  // Fetch all themes, including inactive ones
  const { data: themes, isLoading } = useQuery({
    queryKey: ['/api/themes', { includeInactive: true }],
    queryFn: async () => {
      const response = await fetch('/api/themes?includeInactive=true');
      const data = await response.json();
      return data as ThemeData[];
    }
  });

  // Create theme form
  const form = useForm<ThemeFormValues>({
    resolver: zodResolver(themeFormSchema),
    defaultValues: {
      name: '',
      displayName: '',
      colorScheme: 'light',
      isDefault: false,
      isActive: true,
      colors: {
        background: '#ffffff',
        foreground: '#0c0d14',
        primary: '#3ea99f',
        secondary: '#d4ecee',
        accent: '#eaf5f6',
        card: '#ffffff',
        muted: '#f8f9fc'
      },
      headerColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      sidebarColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      navMenuColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      creekContainerColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      iconColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      buttonColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      cardColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      avatarColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      backgroundElementColors: {
        background: '',
        foreground: '',
        primary: '',
        secondary: '',
        accent: '',
        card: '',
        muted: ''
      },
      cssDesktop: '',
      cssTablet: '',
      cssMobile: ''
    }
  });

  // Create theme mutation
  const createThemeMutation = useMutation({
    mutationFn: async (theme: ThemeFormValues) => {
      return await apiRequest('/api/themes', { method: 'POST', data: theme });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/themes'] });
      toast({
        title: 'Theme created',
        description: 'The theme has been created successfully.'
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Error creating theme',
        description: error.message || 'Failed to create theme.',
        variant: 'destructive'
      });
    }
  });

  // Update theme mutation
  const updateThemeMutation = useMutation({
    mutationFn: async (theme: ThemeFormValues) => {
      if (!theme.id) {
        throw new Error('Theme ID is required for updating');
      }
      return await apiRequest(`/api/themes/${theme.id}`, { method: 'PUT', data: theme });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/themes'] });
      toast({
        title: 'Theme updated',
        description: 'The theme has been updated successfully.'
      });
      setIsDialogOpen(false);
      setSelectedTheme(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating theme',
        description: error.message || 'Failed to update theme.',
        variant: 'destructive'
      });
    }
  });

  // Delete theme mutation
  const deleteThemeMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/themes/${id}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/themes'] });
      toast({
        title: 'Theme deleted',
        description: 'The theme has been deleted successfully.'
      });
      setIsDeleteConfirmOpen(false);
      setSelectedTheme(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting theme',
        description: error.message || 'Failed to delete theme.',
        variant: 'destructive'
      });
    }
  });
  
  // Reset all users to default theme mutation
  const resetAllUsersMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/themes/reset-all-users', { method: 'POST' });
    },
    onSuccess: () => {
      toast({
        title: 'Users reset',
        description: 'All users have been reset to the default theme.'
      });
      setIsResetUsersConfirmOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error resetting users',
        description: error.message || 'Failed to reset users to the default theme.',
        variant: 'destructive'
      });
      setIsResetUsersConfirmOpen(false);
    }
  });

  // When a theme is selected for editing, set the form values
  useEffect(() => {
    if (selectedTheme) {
      form.reset({
        id: selectedTheme.id,
        name: selectedTheme.name,
        displayName: selectedTheme.displayName,
        colorScheme: selectedTheme.colorScheme as 'light' | 'dark',
        isDefault: selectedTheme.isDefault,
        isActive: selectedTheme.isActive,
        colors: selectedTheme.colors,
        headerColors: selectedTheme.headerColors || {},
        sidebarColors: selectedTheme.sidebarColors || {},
        navMenuColors: selectedTheme.navMenuColors || {},
        creekContainerColors: selectedTheme.creekContainerColors || {},
        iconColors: selectedTheme.iconColors || {},
        buttonColors: selectedTheme.buttonColors || {},
        cardColors: selectedTheme.cardColors || {},
        avatarColors: selectedTheme.avatarColors || {},
        backgroundElementColors: selectedTheme.backgroundElementColors || {},
        cssDesktop: selectedTheme.cssDesktop || '',
        cssTablet: selectedTheme.cssTablet || '',
        cssMobile: selectedTheme.cssMobile || ''
      });
      setIsDialogOpen(true);
    }
  }, [selectedTheme, form]);

  // Submit handler
  const onSubmit = (data: ThemeFormValues) => {
    // Prepare formatted data, preserving all values including empty strings
    const formattedData = {
      ...data,
      // Ensure all color objects exist, even if empty
      headerColors: data.headerColors || {},
      sidebarColors: data.sidebarColors || {},
      navMenuColors: data.navMenuColors || {},
      creekContainerColors: data.creekContainerColors || {},
      iconColors: data.iconColors || {},
      buttonColors: data.buttonColors || {},
      cardColors: data.cardColors || {},
      avatarColors: data.avatarColors || {},
      backgroundElementColors: data.backgroundElementColors || {}
    };
    
    if (data.id) {
      // Update existing theme
      updateThemeMutation.mutate(formattedData);
    } else {
      // Create new theme
      createThemeMutation.mutate(formattedData);
    }
  };

  // Handle dialog close button click
  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedTheme(null);
    form.reset();
  };

  // Handle theme delete button click
  const handleDeleteClick = () => {
    setIsDeleteConfirmOpen(true);
  };

  // Handle actual theme deletion
  const handleDeleteConfirm = () => {
    if (selectedTheme?.id) {
      deleteThemeMutation.mutate(selectedTheme.id);
    }
  };

  // Handle delete dialog close
  const handleDeleteCancel = () => {
    setIsDeleteConfirmOpen(false);
  };
  
  // Handle reset all users button click
  const handleResetUsersClick = () => {
    setIsResetUsersConfirmOpen(true);
  };
  
  // Handle reset all users confirmation
  const handleResetUsersConfirm = () => {
    resetAllUsersMutation.mutate();
  };
  
  // Handle reset users dialog close
  const handleResetUsersCancel = () => {
    setIsResetUsersConfirmOpen(false);
  };

  // CSS preview colors for the theme cards
  const getColorPreview = (colors: ThemeColors) => {
    return (
      <div className="flex items-center space-x-1 mt-2">
        <div 
          className="w-4 h-4 rounded-full border border-muted-foreground" 
          style={{ backgroundColor: colors.primary }}
          title="Primary"
        />
        <div 
          className="w-4 h-4 rounded-full border border-muted-foreground" 
          style={{ backgroundColor: colors.secondary }}
          title="Secondary"
        />
        <div 
          className="w-4 h-4 rounded-full border border-muted-foreground" 
          style={{ backgroundColor: colors.accent }}
          title="Accent"
        />
        <div 
          className="w-4 h-4 rounded-full border border-muted-foreground" 
          style={{ backgroundColor: colors.background }}
          title="Background"
        />
        <div 
          className="w-4 h-4 rounded-full border border-muted-foreground" 
          style={{ backgroundColor: colors.foreground }}
          title="Foreground"
        />
      </div>
    );
  };

  // Render delete confirmation dialog
  const renderDeleteConfirmDialog = () => (
    <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Theme</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete the theme "{selectedTheme?.displayName}"? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center space-x-2 pt-4">
          <CircleX className="h-10 w-10 text-destructive" />
          <div>
            <h3 className="font-medium">Warning: Permanent Action</h3>
            <p className="text-sm text-muted-foreground">
              If this theme is currently in use, users will be switched to the default theme.
            </p>
          </div>
        </div>
        <DialogFooter className="sm:justify-start">
          <Button type="button" variant="outline" onClick={handleDeleteCancel}>
            Cancel
          </Button>
          <Button 
            type="button"
            variant="destructive"
            onClick={handleDeleteConfirm}
            disabled={deleteThemeMutation.isPending}
          >
            {deleteThemeMutation.isPending ? 'Deleting...' : 'Delete Theme'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  
  // Render reset all users confirmation dialog
  const renderResetUsersConfirmDialog = () => (
    <AlertDialog open={isResetUsersConfirmOpen} onOpenChange={setIsResetUsersConfirmOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset All Users' Theme</AlertDialogTitle>
          <AlertDialogDescription>
            This will reset all users to the default theme. Are you sure you want to continue?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex items-center space-x-2 pt-4">
          <AlertCircle className="h-10 w-10 text-amber-500" />
          <div>
            <h3 className="font-medium">Global Change</h3>
            <p className="text-sm text-muted-foreground">
              All users will have their theme preferences reset to the site default theme.
              They will need to manually select a new theme if they prefer something else.
            </p>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleResetUsersCancel}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={handleResetUsersConfirm}
            className="bg-primary hover:bg-primary/90"
            disabled={resetAllUsersMutation.isPending}
          >
            {resetAllUsersMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Resetting...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Reset All Users
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  // Render color picker fields for each component type
  const renderColorFields = (prefix: string, title: string, description?: string) => {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <h3 className="text-lg font-medium">{title}</h3>
          {description && <span className="text-xs text-muted-foreground">({description})</span>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Background */}
          <FormField
            control={form.control}
            name={`${prefix}.background`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Background</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#ffffff" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Foreground */}
          <FormField
            control={form.control}
            name={`${prefix}.foreground`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Foreground</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#0c0d14" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Primary */}
          <FormField
            control={form.control}
            name={`${prefix}.primary`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primary</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#3ea99f" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Secondary */}
          <FormField
            control={form.control}
            name={`${prefix}.secondary`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Secondary</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#d4ecee" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Accent */}
          <FormField
            control={form.control}
            name={`${prefix}.accent`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Accent</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#eaf5f6" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Card */}
          <FormField
            control={form.control}
            name={`${prefix}.card`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Card</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#ffffff" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Muted */}
          <FormField
            control={form.control}
            name={`${prefix}.muted`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Muted</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input 
                      placeholder={prefix === "colors" ? "#f8f9fc" : "Inherit from main colors"} 
                      value={field.value || ''} 
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Theme Manager</h1>
          <p className="text-muted-foreground">Create and manage site themes</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleResetUsersClick} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset All Users
          </Button>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Theme
          </Button>
        </div>
      </div>

      {/* Grid of theme cards */}
      {isLoading ? (
        <div className="text-center py-8">Loading themes...</div>
      ) : themes?.length === 0 ? (
        <div className="border rounded-lg p-8 text-center">
          <h3 className="text-lg font-medium mb-2">No themes found</h3>
          <p className="text-muted-foreground mb-4">Create your first theme to get started.</p>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Theme
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {themes?.map((theme) => (
            <Card key={theme.id} className={`overflow-hidden transition-shadow ${theme.isDefault ? 'ring-2 ring-primary' : ''}`}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center">
                      {theme.displayName}
                      {theme.isDefault && (
                        <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                          Default
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription>
                      {theme.name} ({theme.colorScheme})
                    </CardDescription>
                  </div>
                  {theme.isActive ? (
                    <CheckCircle className="h-5 w-5 text-primary" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {getColorPreview(theme.colors)}
              </CardContent>
              <CardFooter className="flex justify-between pt-1">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedTheme(theme)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm"
                  disabled={theme.isDefault}
                  onClick={() => {
                    setSelectedTheme(theme);
                    handleDeleteClick();
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Theme creation/editing dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedTheme ? 'Edit Theme' : 'Create Theme'}</DialogTitle>
            <DialogDescription>
              {selectedTheme 
                ? 'Modify the theme properties and colors below.' 
                : 'Fill out the information below to create a new theme.'
              }
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Theme metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="light-theme" {...field} />
                      </FormControl>
                      <FormDescription>
                        Internal theme identifier (lowercase, no spaces)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Display Name */}
                <FormField
                  control={form.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Light Theme" {...field} />
                      </FormControl>
                      <FormDescription>
                        Human-readable theme name displayed to users
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Color Scheme */}
                <FormField
                  control={form.control}
                  name="colorScheme"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Scheme</FormLabel>
                      <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select color scheme" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="light">Light</SelectItem>
                          <SelectItem value="dark">Dark</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Used to determine appropriate text color
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Default Theme Switch */}
                <FormField
                  control={form.control}
                  name="isDefault"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Default Theme</FormLabel>
                        <FormDescription>
                          Make this the default theme for all users
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Active Theme Switch */}
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Theme Status</FormLabel>
                        <FormDescription>
                          Theme is available for use
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Theme colors - tabbed interface */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Theme Customization</h3>
                <Tabs defaultValue="main" value={colorTab} onValueChange={setColorTab}>
                  <TabsList className="mb-4">
                    <TabsTrigger value="main">Main Colors</TabsTrigger>
                    <TabsTrigger value="header">Header</TabsTrigger>
                    <TabsTrigger value="sidebar">Sidebar</TabsTrigger>
                    <TabsTrigger value="components">Components</TabsTrigger>
                  </TabsList>
                  
                  {/* Main colors tab */}
                  <TabsContent value="main">
                    {renderColorFields("colors", "Main Theme Colors")}
                  </TabsContent>
                  
                  {/* Header tab */}
                  <TabsContent value="header">
                    {renderColorFields("headerColors", "Header Colors", "Optional - Inherits from main colors if empty")}
                  </TabsContent>
                  
                  {/* Sidebar tab */}
                  <TabsContent value="sidebar">
                    {renderColorFields("sidebarColors", "Sidebar Colors", "Optional - Inherits from main colors if empty")}
                  </TabsContent>
                  
                  {/* Components tab */}
                  <TabsContent value="components">
                    <div className="space-y-8">
                      {renderColorFields("navMenuColors", "Navigation Menu Colors", "Optional - Inherits from main colors if empty")}
                      {renderColorFields("creekContainerColors", "Creek Container Colors", "Optional - Inherits from main colors if empty")}
                      {renderColorFields("iconColors", "Icon Colors", "Optional - Inherits from main colors if empty")}
                      {renderColorFields("buttonColors", "Button Colors", "Optional - Inherits from main colors if empty")}
                      {renderColorFields("cardColors", "Card Colors", "Optional - Inherits from main colors if empty")}
                      {renderColorFields("avatarColors", "Avatar Colors", "Optional - Inherits from main colors if empty")}
                      {renderColorFields("backgroundElementColors", "Background Element Colors", "Optional - Inherits from main colors if empty")}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>

              {/* Custom CSS tabs */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Custom CSS</h3>
                <Tabs defaultValue="desktop" value={cssTab} onValueChange={setCssTab}>
                  <TabsList className="mb-4">
                    <TabsTrigger value="desktop">Desktop</TabsTrigger>
                    <TabsTrigger value="tablet">Tablet</TabsTrigger>
                    <TabsTrigger value="mobile">Mobile</TabsTrigger>
                  </TabsList>
                  <TabsContent value="desktop">
                    <FormField
                      control={form.control}
                      name="cssDesktop"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Desktop CSS</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder=".some-class { property: value; }"
                              className="font-mono h-60 resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Custom CSS that will be applied on desktop devices
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>
                  <TabsContent value="tablet">
                    <FormField
                      control={form.control}
                      name="cssTablet"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tablet CSS</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder=".some-class { property: value; }"
                              className="font-mono h-60 resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Custom CSS that will be applied on tablet devices (max-width: 1024px)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>
                  <TabsContent value="mobile">
                    <FormField
                      control={form.control}
                      name="cssMobile"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mobile CSS</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder=".some-class { property: value; }"
                              className="font-mono h-60 resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Custom CSS that will be applied on mobile devices (max-width: 640px)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>
                </Tabs>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleDialogClose}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createThemeMutation.isPending || updateThemeMutation.isPending}
                >
                  {createThemeMutation.isPending || updateThemeMutation.isPending
                    ? 'Saving...'
                    : selectedTheme ? 'Update Theme' : 'Create Theme'
                  }
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      {renderDeleteConfirmDialog()}
      
      {/* Reset all users confirmation dialog */}
      {renderResetUsersConfirmDialog()}
    </div>
  );
};

export default ThemeManager;