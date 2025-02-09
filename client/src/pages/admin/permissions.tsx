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
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Plus, Lock } from 'lucide-react';

const formSchema = z.object({
  featureName: z.string().min(1, 'Feature name is required'),
  description: z.string().optional(),
});

type FeaturePermission = {
  id: number;
  featureName: string;
  description?: string;
  adminAccess: boolean;
  creatorAccess: boolean;
  userAccess: boolean;
  guestAccess: boolean;
};

export default function PermissionsMatrix() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      featureName: '',
      description: '',
    },
  });

  const { data: permissions, isLoading } = useQuery({
    queryKey: ['/api/admin/feature-permissions'],
    queryFn: async () => {
      const response = await fetch('/api/admin/feature-permissions');
      if (!response.ok) throw new Error('Failed to fetch feature permissions');
      return response.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const response = await fetch('/api/admin/feature-permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          adminAccess: true,
          creatorAccess: false,
          userAccess: false,
          guestAccess: false,
        }),
      });
      if (!response.ok) throw new Error('Failed to create feature permission');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/feature-permissions'] });
      toast({ title: 'Feature permission created successfully' });
      setIsOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to create feature permission',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: async ({ id, ...values }: FeaturePermission) => {
      const response = await fetch(`/api/admin/feature-permissions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error('Failed to update feature permission');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/feature-permissions'] });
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
    permission: FeaturePermission,
    role: keyof Pick<FeaturePermission, 'adminAccess' | 'creatorAccess' | 'userAccess' | 'guestAccess'>,
    value: boolean,
  ) => {
    updatePermissionMutation.mutate({
      ...permission,
      [role]: value,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Permissions Matrix</h2>
          <p className="text-muted-foreground mt-2">
            Manage access permissions for features across different user roles
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Feature
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Feature Permission</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((values) => createMutation.mutate(values))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="featureName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Feature Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter feature name" />
                      </FormControl>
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
                        <Input {...field} placeholder="Feature description" />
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

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Feature</TableHead>
              <TableHead className="text-center">Admin</TableHead>
              <TableHead className="text-center">Creator</TableHead>
              <TableHead className="text-center">User</TableHead>
              <TableHead className="text-center">Guest</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissions?.map((permission: FeaturePermission) => (
              <TableRow key={permission.id}>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">{permission.featureName}</span>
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
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
