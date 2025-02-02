import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const formSchema = z.object({
  usgsUrl: z
    .string()
    .min(1, 'USGS URL is required')
    .refine(
      (url) => url.includes('waterdata.usgs.gov/monitoring-location/'),
      'Invalid USGS water data URL'
    ),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  countyId: z.coerce.number().min(1, 'County is required'),
  active: z.boolean().default(true),
});

type Creek = z.infer<typeof formSchema> & {
  id: number;
  usgsId: string;
  latitude?: string;
  longitude?: string;
  lastUpdated: string;
};

export default function CreekManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingCreek, setEditingCreek] = useState<Creek | null>(null);

  const { data: counties } = useQuery({
    queryKey: ['/api/counties'],
    queryFn: async () => {
      const response = await fetch('/api/counties');
      if (!response.ok) throw new Error('Failed to fetch counties');
      return response.json();
    },
  });

  const { data: creeks, isLoading } = useQuery({
    queryKey: ['/api/admin/creeks'],
    queryFn: async () => {
      const response = await fetch('/api/admin/creeks');
      if (!response.ok) throw new Error('Failed to fetch creeks');
      return response.json();
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      usgsUrl: '',
      name: '',
      description: '',
      active: true,
    },
  });

  const extractUsgsId = (url: string) => {
    const matches = url.match(/monitoring-location\/(\d+)/);
    return matches ? matches[1] : null;
  };

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const usgsId = extractUsgsId(values.usgsUrl);
      if (!usgsId) throw new Error('Invalid USGS URL');

      const response = await fetch(`/api/admin/creeks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usgsUrl: values.usgsUrl })
      });

      if (!response.ok) throw new Error('Failed to create creek');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creeks'] });
      toast({ title: 'Creek created successfully' });
      setIsOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: 'Failed to create creek',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      ...values
    }: z.infer<typeof formSchema> & { id: number }) => {
      const usgsId = extractUsgsId(values.usgsUrl);
      if (!usgsId) throw new Error('Invalid USGS URL');

      const response = await fetch(`/api/admin/creeks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, usgsId }),
      });
      if (!response.ok) throw new Error('Failed to update creek');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creeks'] });
      toast({ title: 'Creek updated successfully' });
      setIsOpen(false);
      setEditingCreek(null);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: 'Failed to update creek',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/creeks/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete creek');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creeks'] });
      toast({ title: 'Creek deleted successfully' });
    },
    onError: (error) => {
      toast({
        title: 'Failed to delete creek',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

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
        <h2 className="text-2xl font-bold">Creek Management</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Creek
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCreek ? 'Edit Creek' : 'Add Creek'}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((values) => {
                  if (editingCreek) {
                    updateMutation.mutate({ ...values, id: editingCreek.id });
                  } else {
                    createMutation.mutate(values);
                  }
                })}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="usgsUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>USGS URL</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://waterdata.usgs.gov/monitoring-location/..." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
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
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="countyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>County</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select county" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {counties?.map((county: any) => (
                            <SelectItem key={county.id} value={county.id.toString()}>
                              {county.countyName}, {county.stateName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit">
                    {editingCreek ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>USGS ID</TableHead>
            <TableHead>County</TableHead>
            <TableHead>Last Updated</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {creeks?.map((creek: Creek) => (
            <TableRow key={creek.id}>
              <TableCell>{creek.name}</TableCell>
              <TableCell>
                <a
                  href={`https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center hover:text-primary"
                >
                  {creek.usgsId}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </TableCell>
              <TableCell>{creek.countyId}</TableCell>
              <TableCell>{new Date(creek.lastUpdated).toLocaleString()}</TableCell>
              <TableCell>{creek.active ? 'Active' : 'Inactive'}</TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setEditingCreek(creek);
                    form.reset({
                      usgsUrl: `https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`,
                      name: creek.name,
                      description: creek.description,
                      countyId: creek.countyId,
                      active: creek.active,
                    });
                    setIsOpen(true);
                  }}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Are you sure you want to delete this creek?'
                      )
                    ) {
                      deleteMutation.mutate(creek.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}