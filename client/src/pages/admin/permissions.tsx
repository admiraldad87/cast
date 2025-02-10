import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
import { Plus, Lock, Filter } from 'lucide-react';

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
});

type Permission = z.infer<typeof formSchema> & { id: number };

export default function PermissionsMatrix() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<'page' | 'feature' | 'resource'>('page');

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
    },
  });

  const { data: permissions, isLoading } = useQuery({
    queryKey: ['/api/admin/permissions', selectedType],
    queryFn: async () => {
      const response = await fetch(`/api/admin/permissions?type=${selectedType}`);
      if (!response.ok) throw new Error('Failed to fetch permissions');
      const data = await response.json();
      return Array.isArray(data) ? data : [];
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
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Permissions Matrix</h2>
          <p className="text-muted-foreground mt-2">
            Manage access permissions across different user roles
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
            <DialogContent>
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
                            // Reset name when type changes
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
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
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
                  {form.watch('type') === 'resource' && (
                    <>
                      <FormField
                        control={form.control}
                        name="resourceId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Resource ID</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} placeholder="Resource ID" />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="resourceType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Resource Type</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Resource type" />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </>
                  )}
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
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
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}