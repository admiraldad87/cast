import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { renderIcon } from "./menu"; // Adjust the path as necessary to match your directory structure
import { Plus, Edit, Trash2, ArrowUpDown, Search, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";

const formSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  icon: z.string().optional(),
  permissionLevel: z.string().optional(),
  order: z.number().optional(),
  active: z.boolean().optional(),
  menuType: z.string(),
  parentId: z.number().optional()
});

type MenuItem = z.infer<typeof formSchema> & {
  id: number;
};

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isMainOpen, setIsMainOpen] = useState(false);
  const [selectedMenuType, setSelectedMenuType] = useState<string>("main");

  const { data: menuItems, isLoading } = useQuery<MenuItem[]>({
    queryKey: ["/api/admin/menu"],
    queryFn: async () => {
      const response = await fetch("/api/admin/menu");
      if (!response.ok) throw new Error("Failed to fetch menu items");
      return response.json();
    }
  });

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    return menuItems
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  const { register, handleSubmit, reset } = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      label: '',
      url: '',
      icon: '',
      permissionLevel: '',
      order: 0,
      active: true,
      menuType: selectedMenuType,
      parentId: undefined,
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (updates: { id: number; order: number }[]) => {
      console.log("Sending reorder request:", { items: updates });
      const response = await fetch("/api/admin/menu/reorder", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ items: updates }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("Reorder error:", error);
        throw new Error(error || "Failed to reorder menu items");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/menu"] });
      toast({
        title: "Success",
        description: "Menu items reordered successfully"
      });
    },
    onError: (error) => {
      console.error("Reorder mutation error:", error);
      toast({
        title: "Error reordering items",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  const handleDragEnd = (result: any) => {
    if (!result.destination || !menuItems) return;

    const { source, destination } = result;

    try {
      // Get current items for the selected menu type
      const currentItems = filteredMenuItems;

      // Create a copy and reorder
      const reordered = Array.from(currentItems);
      const [removed] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, removed);

      // Calculate new orders
      const updates = reordered.map((item, index) => ({
        id: item.id,
        order: (index + 1) * 1000, // Use larger increments to allow for future insertions
      }));

      console.log("Reorder updates:", updates);

      // Only send update if we have valid items
      if (updates.length > 0) {
        reorderMutation.mutate(updates);
      }
    } catch (error) {
      console.error("Drag and drop error:", error);
      toast({
        title: "Error reordering items",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive"
      });
    }
  };

  const renderIcon = (icon: string | undefined) => {
    if (!icon) return null;
    try {
      const IconComponent = require(`lucide-react/${icon}`).default;
      return <IconComponent className="h-4 w-4" />;
    } catch (error) {
      console.error("Error rendering icon:", error);
      return null;
    }
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Menu Management</h2>
          <div className="flex gap-2 mt-4">
            <Button
              variant={selectedMenuType === "main" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("main")}
            >
              Main Menu
            </Button>
            <Button
              variant={selectedMenuType === "header" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("header")}
            >
              Header Menu
            </Button>
            <Button
              variant={selectedMenuType === "admin" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("admin")}
            >
              Admin Menu
            </Button>
          </div>
        </div>
        <Dialog open={isMainOpen} onOpenChange={setIsMainOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Menu Item
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Menu Item</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit((data) => {
              fetch('/api/admin/menu', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...data, menuType: selectedMenuType })
              })
                .then(res => res.json())
                .then(() => {
                  queryClient.invalidateQueries(['/api/admin/menu'])
                  toast({title: 'Success', description: 'Menu item added'})
                  setIsMainOpen(false)
                  reset()
                })
                .catch(err => {
                  console.error('Error adding menu item:', err)
                  toast({
                    title: 'Error',
                    description: 'Failed to add menu item',
                    variant: 'destructive'
                  })
                })
            })} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="label" className="text-sm font-medium">Label</label>
                <input type="text" {...register('label')} className="w-full p-2 border rounded" />
              </div>
              <div className="space-y-2">
                <label htmlFor="url" className="text-sm font-medium">URL</label>
                <input type="text" {...register('url')} className="w-full p-2 border rounded" />
              </div>
              <div className="space-y-2">
                <label htmlFor="icon" className="text-sm font-medium">Icon</label>
                <input type="text" {...register('icon')} className="w-full p-2 border rounded" />
              </div>
              <div className="space-y-2">
                <label htmlFor="permissionLevel" className="text-sm font-medium">Permission Level</label>
                <input type="text" {...register('permissionLevel')} className="w-full p-2 border rounded" />
              </div>
              <Button type="submit" className="w-full">Add Menu Item</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="menu-items">
          {(provided) => (
            <div {...provided.droppableProps} ref={provided.innerRef}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px]"></TableHead>
                    <TableHead>Label</TableHead>
                    <TableHead>Icon</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Permission Level</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMenuItems.map((item, index) => (
                    <Draggable key={item.id} draggableId={String(item.id)} index={index}>
                      {(provided) => (
                        <TableRow
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                        >
                          <TableCell>
                            <div {...provided.dragHandleProps}>
                              <GripVertical className="h-4 w-4" />
                            </div>
                          </TableCell>
                          <TableCell>{item.label}</TableCell>
                          <TableCell>{renderIcon(item.icon)}</TableCell>
                          <TableCell>{item.url}</TableCell>
                          <TableCell className="capitalize">
                            {item.permissionLevel}
                          </TableCell>
                          <TableCell>{item.order}</TableCell>
                          <TableCell>{item.active ? "Active" : "Inactive"}</TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      )}
                    </Draggable>
                  ))}
                </TableBody>
              </Table>
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}