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
import { AlertCircle, CheckCircle, CircleX, Edit, Plus, Trash2 } from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState<string>('desktop');
  const [activeColorTab, setActiveColorTab] = useState<string>('main');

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

  // Render color picker section for each component type
  const renderColorPicker = (visible: boolean, fieldName: string, title: string) => {
    if (!visible) return null;
    
    return (
      <div className="space-y-4 mt-6 pt-4 border-t border-muted">
        <h3 className="text-lg font-medium">{title}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Background */}
          <FormField
            control={form.control}
            name={`${fieldName}.background`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Background</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#ffffff" {...field} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Foreground */}
          <FormField
            control={form.control}
            name={`${fieldName}.foreground`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Foreground</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#000000" {...field} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Primary */}
          <FormField
            control={form.control}
            name={`${fieldName}.primary`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primary</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#3ea99f" {...field} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Secondary */}
          <FormField
            control={form.control}
            name={`${fieldName}.secondary`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Secondary</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#d4ecee" {...field} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Accent */}
          <FormField
            control={form.control}
            name={`${fieldName}.accent`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Accent</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#eaf5f6" {...field} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Card */}
          <FormField
            control={form.control}
            name={`${fieldName}.card`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Card</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#ffffff" {...field} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Muted */}
          <FormField
            control={form.control}
            name={`${fieldName}.muted`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Muted</FormLabel>
                <div className="flex space-x-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                    style={{ backgroundColor: field.value || 'transparent' }}
                  />
                  <FormControl>
                    <Input placeholder="#f8f9fc" {...field} />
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
  
  // Function to get CSS field name based on active tab
  const getCssFieldName = () => {
    switch (activeTab) {
      case 'desktop': return 'cssDesktop';
      case 'tablet': return 'cssTablet';
      case 'mobile': return 'cssMobile';
      default: return 'cssDesktop';
    }
  };
  
  // Helper to render tab label
  const renderCssLabel = () => {
    switch (activeTab) {
      case 'desktop': return 'Desktop CSS';
      case 'tablet': return 'Tablet CSS';
      case 'mobile': return 'Mobile CSS';
      default: return 'Custom CSS';
    }
  };
  
  // Close dialogs and reset form
  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedTheme(null);
    form.reset();
  };

  // Delete confirmation dialog
  const renderDeleteConfirmDialog = () => (
    <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-red-500">Confirm Deletion</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete the theme "{selectedTheme?.displayName}"? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsDeleteConfirmOpen(false)}>
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={() => selectedTheme && deleteThemeMutation.mutate(selectedTheme.id)}
            disabled={deleteThemeMutation.isPending || (selectedTheme?.isDefault || false)}
          >
            {deleteThemeMutation.isPending ? 'Deleting...' : 'Delete Theme'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="container py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Theme Manager</h1>
          <p className="text-muted-foreground">Manage your application themes and customize their appearance</p>
        </div>
        <Button onClick={() => {
          setSelectedTheme(null);
          form.reset();
          setIsDialogOpen(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Create New Theme
        </Button>
      </div>

      {/* Theme list */}
      {isLoading ? (
        <div className="text-center py-10">Loading themes...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {themes?.map((theme) => (
            <Card key={theme.id} className={theme.isActive ? '' : 'opacity-60'}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{theme.displayName}</CardTitle>
                    <CardDescription>{theme.name}</CardDescription>
                  </div>
                  <div className="flex space-x-1">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setSelectedTheme(theme)}
                      title="Edit theme"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        setSelectedTheme(theme);
                        setIsDeleteConfirmOpen(true);
                      }}
                      className={theme.isDefault ? 'text-gray-400 cursor-not-allowed' : 'text-red-500'}
                      disabled={theme.isDefault}
                      title={theme.isDefault ? "Cannot delete default theme" : "Delete theme"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2 mb-2">
                  <div className="text-xs text-muted-foreground">Color scheme:</div>
                  <div className="text-xs font-medium">{theme.colorScheme}</div>
                </div>
                {getColorPreview(theme.colors)}
                <div className="flex flex-wrap gap-2 mt-3">
                  {theme.isDefault && (
                    <div className="text-xs bg-primary/20 text-primary-foreground px-2 py-1 rounded-full">
                      Default
                    </div>
                  )}
                  {!theme.isActive && (
                    <div className="text-xs bg-destructive/20 text-destructive-foreground px-2 py-1 rounded-full">
                      Inactive
                    </div>
                  )}
                  {theme.cssDesktop && (
                    <div className="text-xs bg-secondary/20 text-secondary-foreground px-2 py-1 rounded-full">
                      Desktop CSS
                    </div>
                  )}
                  {theme.cssTablet && (
                    <div className="text-xs bg-secondary/20 text-secondary-foreground px-2 py-1 rounded-full">
                      Tablet CSS
                    </div>
                  )}
                  {theme.cssMobile && (
                    <div className="text-xs bg-secondary/20 text-secondary-foreground px-2 py-1 rounded-full">
                      Mobile CSS
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit theme dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        if (!open) handleDialogClose();
        setIsDialogOpen(open);
      }}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedTheme ? 'Edit Theme' : 'Create New Theme'}</DialogTitle>
            <DialogDescription>
              {selectedTheme 
                ? 'Modify the theme settings and appearance.' 
                : 'Create a new theme with custom colors and CSS.'}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Theme name */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Theme Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. ocean-blue" {...field} />
                      </FormControl>
                      <FormDescription>
                        Internal name used by the system (no spaces)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Display name */}
                <FormField
                  control={form.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Ocean Blue" {...field} />
                      </FormControl>
                      <FormDescription>
                        Name shown to users in the theme selector
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Color scheme */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="colorScheme"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Scheme</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a color scheme" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="light">Light</SelectItem>
                          <SelectItem value="dark">Dark</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Base color scheme type
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex space-x-6">
                  {/* Default theme toggle */}
                  <FormField
                    control={form.control}
                    name="isDefault"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={selectedTheme?.isDefault}
                          />
                        </FormControl>
                        <div>
                          <FormLabel>Default Theme</FormLabel>
                          <FormDescription>
                            Make this the default theme
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Active toggle */}
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={selectedTheme?.isDefault}
                          />
                        </FormControl>
                        <div>
                          <FormLabel>Active</FormLabel>
                          <FormDescription>
                            Theme is available for use
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Theme colors */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Theme Colors</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Background */}
                  <FormField
                    control={form.control}
                    name="colors.background"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Background</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(0 0% 100%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Foreground */}
                  <FormField
                    control={form.control}
                    name="colors.foreground"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Foreground</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(222.2 84% 4.9%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Primary */}
                  <FormField
                    control={form.control}
                    name="colors.primary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(182 33% 44%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Secondary */}
                  <FormField
                    control={form.control}
                    name="colors.secondary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(185 33% 90%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Accent */}
                  <FormField
                    control={form.control}
                    name="colors.accent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Accent</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(182 40% 96%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Card */}
                  <FormField
                    control={form.control}
                    name="colors.card"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Card</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(0 0% 100%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Muted */}
                  <FormField
                    control={form.control}
                    name="colors.muted"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Muted</FormLabel>
                        <div className="flex space-x-2">
                          <div 
                            className="w-6 h-6 rounded-full border border-muted-foreground mt-2" 
                            style={{ backgroundColor: field.value }}
                          />
                          <FormControl>
                            <Input placeholder="hsl(210 14% 97%)" {...field} />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Header Colors Section */}
              <div className="space-y-4 mt-8">
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-medium">Header Colors</h3>
                  <span className="text-xs text-muted-foreground">(Optional - Inherits from main colors if empty)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Header Background */}
                  <FormField
                    control={form.control}
                    name="headerColors.background"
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
                              placeholder="Inherit from main colors" 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Header Foreground */}
                  <FormField
                    control={form.control}
                    name="headerColors.foreground"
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
                              placeholder="Inherit from main colors" 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Header Primary */}
                  <FormField
                    control={form.control}
                    name="headerColors.primary"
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
                              placeholder="Inherit from main colors" 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Sidebar Colors Section */}
              <div className="space-y-4 mt-8">
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-medium">Sidebar Colors</h3>
                  <span className="text-xs text-muted-foreground">(Optional - Inherits from main colors if empty)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Sidebar Background */}
                  <FormField
                    control={form.control}
                    name="sidebarColors.background"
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
                              placeholder="Inherit from main colors" 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Sidebar Foreground */}
                  <FormField
                    control={form.control}
                    name="sidebarColors.foreground"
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
                              placeholder="Inherit from main colors" 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Sidebar Primary */}
                  <FormField
                    control={form.control}
                    name="sidebarColors.primary"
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
                              placeholder="Inherit from main colors" 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Custom CSS tabs */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Custom CSS</h3>
                <Tabs defaultValue="desktop" value={activeTab} onValueChange={setActiveTab}>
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
    </div>
  );
};

export default ThemeManager;