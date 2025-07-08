import React from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Plus, Coins, Ban } from 'lucide-react';
import { queryClient } from '@/lib/queryClient';
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";

// Update form schema to include selection mode
const formSchema = z.object({
  name: z.string().min(1, 'Permission name is required'),
  description: z.string().optional(),
  type: z.enum(['page', 'feature', 'resource']),
  selectionMode: z.enum(['existing', 'custom']).default('existing'),
  resourceId: z.number().optional(),
  resourceType: z.string().optional(),
  adminAccess: z.boolean().default(true),
  creatorAccess: z.boolean().default(false),
  userAccess: z.boolean().default(false),
  guestAccess: z.boolean().default(false),
  // Bass Coins fields remain unchanged
  bassCoinsEnabled: z.boolean().default(false),
  defaultReward: z.number().min(0).optional(),
  minReward: z.number().min(0).optional(),
  maxReward: z.number().min(0).optional(),
  cooldownMinutes: z.number().min(0).optional(),
  dailyLimit: z.number().min(0).optional(),
  weeklyLimit: z.number().min(0).optional(),
  monthlyLimit: z.number().min(0).optional(),
});

// Update the Permission type
type Permission = z.infer<typeof formSchema> & {
  id: number;
};

export default function PermissionsMatrix() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<'page' | 'feature' | 'resource'>('page');
  const [editingReward, setEditingReward] = useState<{id: number, reward: number} | null>(null);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [showBassCoinsConfig, setShowBassCoinsConfig] = useState(false);

  // Query for fetching permissions
  const { data: permissions, isLoading } = useQuery({
    queryKey: ['/api/admin/permissions', selectedType],
    queryFn: async () => {
      const response = await fetch(`/api/admin/permissions?type=${selectedType}`);
      if (!response.ok) throw new Error('Failed to fetch permissions');
      return response.json() as Promise<Permission[]>;
    },
  });

  // Mutation for updating Bass Coins rewards
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/permissions/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to delete permission');
      }
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/permissions'] });
      toast({
        title: "Success",
        description: "Permission deleted successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting permission',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  const updateRewardMutation = useMutation({
    mutationFn: async (values: Partial<Permission>) => {
      const response = await fetch(`/api/admin/permissions/${values.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to update reward');
      }

      const data = await response.json();
      return data as Permission;
    },
    onMutate: async (values) => {
      await queryClient.cancelQueries({ queryKey: ['/api/admin/permissions', selectedType] });
      const previousPermissions = queryClient.getQueryData<Permission[]>(['/api/admin/permissions', selectedType]);

      // Optimistically update the cache
      queryClient.setQueryData<Permission[]>(['/api/admin/permissions', selectedType], (old) => {
        if (!old) return [];
        return old.map(permission => {
          if (permission.id === values.id) {
            return {
              ...permission,
              ...values
            };
          }
          return permission;
        });
      });

      return { previousPermissions };
    },
    onError: (err, _variables, context) => {
      if (context?.previousPermissions) {
        queryClient.setQueryData(['/api/admin/permissions', selectedType], context.previousPermissions);
      }
      toast({
        title: 'Error updating reward',
        description: err.message,
        variant: 'destructive',
      });
    },
    onSuccess: (updatedPermission) => {
      // Update the cache with the returned permission
      queryClient.setQueryData<Permission[]>(['/api/admin/permissions', selectedType], (old) => {
        if (!old) return [];
        return old.map(permission =>
          permission.id === updatedPermission.id ? updatedPermission : permission
        );
      });

      toast({
        title: "Success",
        description: "Bass Coins reward updated successfully"
      });
      setEditingReward(null);
      setEditingPermission(null);
      setShowBassCoinsConfig(false);
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
      type: 'page',
      selectionMode: 'existing',
      adminAccess: true,
      creatorAccess: false,
      userAccess: false,
      guestAccess: false,
      bassCoinsEnabled: false,
      defaultReward: 1,
      minReward: 0,
      maxReward: 10,
      cooldownMinutes: 0,
      dailyLimit: 0,
      weeklyLimit: 0,
      monthlyLimit: 0,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const permission = {
        ...values,
        // If using custom mode, use the entered name directly
        name: values.selectionMode === 'custom'
          ? values.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_')
          : values.name,
      };

      const response = await fetch('/api/admin/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(permission),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to create permission');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/permissions'] });
      toast({
        title: 'Success',
        description: 'Permission created successfully'
      });
      setIsOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to create permission',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: async (values: Permission) => {
      const response = await fetch(`/api/admin/permissions/${values.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to update permission');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/permissions'] });
      toast({ title: 'Permissions updated successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to update permissions',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handlePermissionChange = (
    permission: Permission,
    role: keyof Pick<Permission, 'adminAccess' | 'creatorAccess' | 'userAccess' | 'guestAccess'>,
    value: boolean,
  ) => {
    // Only send the necessary fields for the update
    const updatePayload = {
      id: permission.id,
      [role]: value,
    };

    updatePermissionMutation.mutate(updatePayload);
  };

  // Form fields for Bass Coins configuration
  const bassCoinsFields = (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="bassCoinsEnabled"
        render={({ field }) => (
          <FormItem className="flex items-center space-x-2">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <FormLabel>Enable Bass Coins rewards for this feature</FormLabel>
          </FormItem>
        )}
      />

      {form.watch('bassCoinsEnabled') && (
        <>
          <FormField
            control={form.control}
            name="defaultReward"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default Reward Amount</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="1.00"
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="minReward"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum Reward</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                      onChange={(e) => field.onChange(parseFloat(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="maxReward"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Maximum Reward</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="10.00"
                      {...field}
                      onChange={(e) => field.onChange(parseFloat(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="cooldownMinutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cooldown (minutes)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dailyLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Daily Limit</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="weeklyLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Weekly Limit</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="monthlyLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monthly Limit</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </>
      )}
    </div>
  );

  // Add the target selection field to the form
  const renderTargetSelection = () => (
    <FormField
      control={form.control}
      name="selectionMode"
      render={({ field }) => (
        <FormItem className="space-y-3">
          <FormLabel>Selection Mode</FormLabel>
          <FormControl>
            <RadioGroup
              onValueChange={field.onChange}
              defaultValue={field.value}
              className="flex flex-col space-y-1"
            >
              <FormItem className="flex items-center space-x-3 space-y-0">
                <FormControl>
                  <RadioGroupItem value="existing" />
                </FormControl>
                <FormLabel className="font-normal">
                  Select from existing {form.watch('type') === 'resource' ? 'resources' : form.watch('type') + 's'}
                </FormLabel>
              </FormItem>
              <FormItem className="flex items-center space-x-3 space-y-0">
                <FormControl>
                  <RadioGroupItem value="custom" />
                </FormControl>
                <FormLabel className="font-normal">
                  Create custom {form.watch('type') === 'resource' ? 'resource' : form.watch('type')}
                </FormLabel>
              </FormItem>
            </RadioGroup>
          </FormControl>
        </FormItem>
      )}
    />
  );

  // Update the target field in the form
  const renderTargetField = () => (
    <FormField
      control={form.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Target {form.watch('type')}</FormLabel>
          {form.watch('selectionMode') === 'existing' ? (
            <>
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder={`Select ${form.watch('type')}`} />
                </SelectTrigger>
                <SelectContent>
                  {form.watch('type') === 'page' && [
                    <SelectItem key="collections" value="collections">Collections Page</SelectItem>,
                    <SelectItem key="creators" value="creators">Creators Page</SelectItem>,
                    <SelectItem key="creeks" value="creeks">Creeks Page</SelectItem>,
                    <SelectItem key="home" value="home">Home Page</SelectItem>,
                    <SelectItem key="profile" value="profile">Profile Page</SelectItem>
                  ]}

                  {form.watch('type') === 'feature' && [
                      <SelectItem key="create cast" value="create cast">ability to create cast</SelectItem>,
                    // Cast Management
                    <SelectItem key="create_cast" value="create_cast">Create Cast</SelectItem>,
                    <SelectItem key="create_collection" value="create_collection">Create Collection</SelectItem>,
                    <SelectItem key="create_comment" value="create_comment">Create Comment</SelectItem>,
                    <SelectItem key="create_creek" value="create_creek">Create Creek</SelectItem>,
                    <SelectItem key="delete_cast" value="delete_cast">Delete Cast</SelectItem>,
                    <SelectItem key="delete_collection" value="delete_collection">Delete Collection</SelectItem>,
                    <SelectItem key="delete_comment" value="delete_comment">Delete Comment</SelectItem>,
                    <SelectItem key="delete_creek" value="delete_creek">Delete Creek</SelectItem>,
                    <SelectItem key="edit_cast" value="edit_cast">Edit Cast</SelectItem>,
                    <SelectItem key="edit_collection" value="edit_collection">Edit Collection</SelectItem>,
                    <SelectItem key="edit_comment" value="edit_comment">Edit Comment</SelectItem>,
                    <SelectItem key="edit_creek" value="edit_creek">Edit Creek</SelectItem>,
                    <SelectItem key="edit_profile" value="edit_profile">Edit Profile</SelectItem>,
                    <SelectItem key="like_cast" value="like_cast">Like Cast</SelectItem>,
                    <SelectItem key="manage_collections" value="manage_collections">Manage Collections</SelectItem>,
                    <SelectItem key="manage_creeks" value="manage_creeks">Manage Creeks</SelectItem>,
                    <SelectItem key="upload_avatar" value="upload_avatar">Upload Avatar</SelectItem>
                  ]}

                  {form.watch('type') === 'resource' && [
                    <SelectItem key="cast" value="cast">Cast</SelectItem>,
                    <SelectItem key="creek" value="creek">Creek</SelectItem>,
                    <SelectItem key="collection" value="collection">Collection</SelectItem>,
                    <SelectItem key="creator" value="creator">Creator</SelectItem>
                  ]}
                </SelectContent>
              </Select>
              <FormDescription>
                Select an existing {form.watch('type')} to control access to
              </FormDescription>
            </>
          ) : (
            <>
              <FormControl>
                <Input
                  {...field}
                  placeholder={`Enter custom ${form.watch('type')} name`}
                  required
                />
              </FormControl>
              <FormDescription>
                Enter a unique name for this custom {form.watch('type')}
              </FormDescription>
            </>
          )}
        </FormItem>
      )}
    />
  );

  // Update the form render function
  const renderForm = () => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => createMutation.mutate(values))} className="space-y-4">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Permission Type</FormLabel>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  form.setValue('name', '');
                  form.setValue('selectionMode', 'existing'); // Reset selectionMode when type changes
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="page">Page Access</SelectItem>
                  <SelectItem value="feature">Feature Access</SelectItem>
                  <SelectItem value="resource">Resource Access</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />

        {renderTargetSelection()}
        {renderTargetField()}


        {form.watch('type') === 'feature' && (
          <div className="space-y-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowBassCoinsConfig(!showBassCoinsConfig)}
            >
              <Coins className="mr-2 h-4 w-4" />
              {showBassCoinsConfig ? 'Hide' : 'Show'} Bass Coins Configuration
            </Button>

            {showBassCoinsConfig && bassCoinsFields}
          </div>
        )}

        {form.watch('type') === 'resource' && (
          <>
            <FormField
              control={form.control}
              name="resourceId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resource ID (Optional)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} placeholder="Resource ID" />
                  </FormControl>
                  <FormDescription>
                    Enter a specific resource ID if this permission applies to a single item
                  </FormDescription>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="resourceType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resource Type (Optional)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., cast, creek, collection" />
                  </FormControl>
                  <FormDescription>
                    Specify the type of resource (cast, creek, collection, etc.)
                  </FormDescription>
                </FormItem>
              )}
            />
          </>
        )}
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Permission description" />
              </FormControl>
            </FormItem>
          )}
        />
        <div className="flex justify-end">
          <Button type="submit">Create</Button>
        </div>
      </form>
    </Form>
  );

  const renderTable = () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[300px]">Name</TableHead>
          <TableHead className="text-center">Admin</TableHead>
          <TableHead className="text-center">Creator</TableHead>
          <TableHead className="text-center">User</TableHead>
          <TableHead className="text-center">Guest</TableHead>
          {selectedType === 'feature' && (
            <>
              <TableHead className="text-center">Bass Coins</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="h-24 text-center">
              Loading...
            </TableCell>
          </TableRow>
        ) : (
          permissions?.map((permission) => (
            <TableRow key={permission.id}>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{permission.name}</span>
                  {permission.description && (
                    <span className="text-sm text-muted-foreground">
                      {permission.description}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex justify-center">
                  <Checkbox
                    checked={permission.adminAccess}
                    disabled
                    className="data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                  />
                </div>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex justify-center">
                  <Checkbox
                    checked={permission.creatorAccess}
                    onCheckedChange={(checked) =>
                      handlePermissionChange(permission, 'creatorAccess', checked === true)
                    }
                    className="data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                  />
                </div>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex justify-center">
                  <Checkbox
                    checked={permission.userAccess}
                    onCheckedChange={(checked) =>
                      handlePermissionChange(permission, 'userAccess', checked === true)
                    }
                    className="data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                  />
                </div>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex justify-center">
                  <Checkbox
                    checked={permission.guestAccess}
                    onCheckedChange={(checked) =>
                      handlePermissionChange(permission, 'guestAccess', checked === true)
                    }
                    className="data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                  />
                </div>
              </TableCell>
              {selectedType === 'feature' && (
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    {permission.bassCoinsEnabled ? (
                      <Button
                        variant="ghost"
                        className="flex items-center gap-2"
                        onClick={() => {
                          setEditingPermission(permission);
                          setShowBassCoinsConfig(true);
                        }}
                      >
                        <Coins className="h-4 w-4" />
                        <span>{Number(permission.defaultReward).toFixed(2)}</span>
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        className="text-muted-foreground"
                        onClick={() => {
                          setEditingPermission(permission);
                          setShowBassCoinsConfig(true);
                        }}
                      >
                        <Ban className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              )}
              {selectedType === 'feature' && (
                <TableCell>
                  <Button
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this permission?')) {
                        deleteMutation.mutate(permission.id);
                      }
                    }}
                  >
                    <Ban className="h-4 w-4" />
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Permissions Matrix</h2>
          <p className="text-muted-foreground mt-2">
            Manage access permissions and Bass Coin rewards across different user roles
          </p>
        </div>
        <div className="flex gap-4">
          <Select
            value={selectedType}
            onValueChange={(value) => setSelectedType(value as typeof selectedType)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="page">Page Access</SelectItem>
              <SelectItem value="feature">Feature Access</SelectItem>
              <SelectItem value="resource">Resource Access</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Permission
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-light-green">
              <DialogHeader>
                <DialogTitle>Add Permission</DialogTitle>
              </DialogHeader>
              {renderForm()}
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="rounded-md border">
        {renderTable()}
      </div>
    </div>
  );
}