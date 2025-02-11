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
import { Plus, Coins } from 'lucide-react';
import { queryClient } from '@/lib/queryClient';

// Define the schema for a permission
const formSchema = z.object({
  name: z.string().min(1, 'Permission name is required'),
  description: z.string().optional(),
  type: z.enum(['page', 'feature', 'resource']),
  resourceId: z.number().optional(),
  resourceType: z.string().optional(),
  adminAccess: z.boolean().default(true),
  creatorAccess: z.boolean().default(false),
  userAccess: z.boolean().default(false),
  guestAccess: z.boolean().default(false),
  rewardAmount: z.number().min(0).optional(),
  isActive: z.boolean().default(true).optional(),
  cooldownMinutes: z.number().min(0).optional(),
});

// Update the Permission type including Bass Coins reward
type Permission = z.infer<typeof formSchema> & {
  id: number;
  bassCoinsReward?: {
    id: number;
    featureId: number;
    rewardAmount: string;
    isActive: boolean;
    cooldownMinutes: number;
  };
};

export default function PermissionsMatrix() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<'page' | 'feature' | 'resource'>('page');
  const [editingReward, setEditingReward] = useState<{id: number, reward: number} | null>(null);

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
  const updateRewardMutation = useMutation({
    mutationFn: async ({ id, reward }: { id: number; reward: number }) => {
      const response = await fetch(`/api/admin/permissions/${id}/reward`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardAmount: reward,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to update reward');
      }

      const data = await response.json();
      return data as Permission;
    },
    onMutate: async ({ id, reward }) => {
      await queryClient.cancelQueries({ queryKey: ['/api/admin/permissions', selectedType] });
      const previousPermissions = queryClient.getQueryData<Permission[]>(['/api/admin/permissions', selectedType]);

      // Optimistically update the cache
      queryClient.setQueryData<Permission[]>(['/api/admin/permissions', selectedType], (old) => {
        if (!old) return [];
        return old.map(permission => {
          if (permission.id === id) {
            return {
              ...permission,
              bassCoinsReward: {
                ...permission.bassCoinsReward,
                rewardAmount: reward.toFixed(2)
              }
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
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
      type: 'page',
      adminAccess: true,
      creatorAccess: false,
      userAccess: false,
      guestAccess: false,
      rewardAmount: 1,
      isActive: true,
      cooldownMinutes: 0,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const response = await fetch('/api/admin/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error('Failed to create permission');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/permissions'] });
      toast({ title: 'Permission created successfully' });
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
    mutationFn: async ({ id, ...values }: Permission) => {
      const response = await fetch(`/api/admin/permissions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error('Failed to update permission');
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
    updatePermissionMutation.mutate({
      ...permission,
      [role]: value,
    });
  };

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

                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target {form.watch('type')}</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={`Select ${form.watch('type')}`} />
                          </SelectTrigger>
                          <SelectContent>
                            {form.watch('type') === 'page' && [
                              <SelectItem key="home" value="home">Home Page</SelectItem>,
                              <SelectItem key="creeks" value="creeks">Creeks Page</SelectItem>,
                              <SelectItem key="creators" value="creators">Creators Page</SelectItem>,
                              <SelectItem key="collections" value="collections">Collections Page</SelectItem>,
                              <SelectItem key="profile" value="profile">Profile Page</SelectItem>
                            ]}
                            {form.watch('type') === 'feature' && [
                              <SelectItem key="create_cast" value="create_cast">Create Cast</SelectItem>,
                              <SelectItem key="edit_cast" value="edit_cast">Edit Cast</SelectItem>,
                              <SelectItem key="delete_cast" value="delete_cast">Delete Cast</SelectItem>,
                              <SelectItem key="manage_creeks" value="manage_creeks">Manage Creeks</SelectItem>,
                              <SelectItem key="manage_collections" value="manage_collections">Manage Collections</SelectItem>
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
                          Select the specific {form.watch('type')} to control access to
                        </FormDescription>
                      </FormItem>
                    )}
                  />

                  {form.watch('type') === 'feature' && (
                    <>
                      <FormField
                        control={form.control}
                        name="rewardAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Bass Coins Reward</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                placeholder="1.00"
                              />
                            </FormControl>
                            <FormDescription>
                              Amount of Bass Coins earned for this feature
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="cooldownMinutes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cooldown Period (minutes)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                placeholder="0"
                              />
                            </FormControl>
                            <FormDescription>
                              Time before user can earn coins again (0 for no cooldown)
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                    </>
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
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Name</TableHead>
              <TableHead className="text-center">Admin</TableHead>
              <TableHead className="text-center">Creator</TableHead>
              <TableHead className="text-center">User</TableHead>
              <TableHead className="text-center">Guest</TableHead>
              {selectedType === 'feature' && (
                <TableHead className="text-center">Bass Coins</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={selectedType === 'feature' ? 6 : 5} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : (
              permissions?.map((permission: Permission) => (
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
                        {editingReward?.id === permission.id ? (
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-24"
                              value={editingReward.reward}
                              onChange={(e) => {
                                const value = parseFloat(e.target.value);
                                if (!isNaN(value) && value >= 0) {
                                  setEditingReward({
                                    id: permission.id,
                                    reward: value
                                  });
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingReward(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                if (editingReward.reward >= 0) {
                                  updateRewardMutation.mutate({
                                    id: permission.id,
                                    reward: editingReward.reward
                                  });
                                }
                              }}
                              disabled={editingReward.reward < 0}
                            >
                              Save
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            className="flex items-center gap-2"
                            onClick={() => setEditingReward({
                              id: permission.id,
                              reward: parseFloat(permission.bassCoinsReward?.rewardAmount ?? '0')
                            })}
                          >
                            <Coins className="h-4 w-4" />
                            <span>
                              {Number(permission.bassCoinsReward?.rewardAmount ?? 0).toFixed(2)}
                            </span>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}