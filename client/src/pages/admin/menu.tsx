import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, ArrowUpDown, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable, DropResult } from "react-beautiful-dnd";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  label: z.string().min(1, "Label is required"),
  url: z.string().min(1, "URL is required"),
  icon: z.string().optional(),
  menuType: z.enum(["main", "header", "admin"]),
  permissionLevel: z.enum(["guest", "user", "creator", "admin"]),
  order: z.coerce.number().int().min(0),
  active: z.boolean().default(true),
  parentId: z.number().nullable(),
});

type MenuItem = z.infer<typeof formSchema> & { id: number };

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isMainOpen, setIsMainOpen] = useState(false);
  const [isHeaderOpen, setIsHeaderOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [selectedMenuType, setSelectedMenuType] = useState<string>("main");
  const [isOpen, setIsOpen] = useState(false);

  const { data: menuItems, isLoading } = useQuery<MenuItem[]>({
    queryKey: ["/api/admin/menu"],
    queryFn: async () => {
      const response = await fetch("/api/admin/menu");
      if (!response.ok) throw new Error("Failed to fetch menu items");
      return response.json();
    },
  });

  const mainForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      label: "",
      url: "",
      icon: "",
      menuType: "main",
      permissionLevel: "guest",
      order: 0,
      active: true,
      parentId: null,
    },
  });

  const headerForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      label: "",
      url: "",
      icon: "",
      menuType: "header",
      permissionLevel: "guest",
      order: 0,
      active: true,
      parentId: null,
    },
  });

  const adminForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      label: "",
      url: "",
      icon: "",
      menuType: "admin",
      permissionLevel: "admin",
      order: 0,
      active: true,
      parentId: null,
    },
  });

  // Reset form with admin defaults when opened
  React.useEffect(() => {
    if (isAdminOpen) {
      adminForm.reset({
        label: "",
        url: "",
        icon: "",
        menuType: "admin",
        permissionLevel: "admin",
        order: 0,
        active: true,
        parentId: null,
      });
    }
  }, [isAdminOpen]);

  // Update form reset values for header and admin when editing
  const resetFormWithValues = (form: any, item: MenuItem) => {
    if (!item) return;

    form.reset({
      label: item.label || "",
      url: item.url || "",
      icon: item.icon || "",
      menuType: item.menuType || "main",
      permissionLevel: item.permissionLevel || "guest",
      order: item.order || 0,
      active: item.active ?? true,
      parentId: item.parentId || null,
    });
  };

  // Reset forms when editing item changes
  React.useEffect(() => {
    if (editingItem) {
      switch (editingItem.menuType) {
        case "main":
          resetFormWithValues(mainForm, editingItem);
          break;
        case "header":
          resetFormWithValues(headerForm, editingItem);
          break;
        case "admin":
          resetFormWithValues(adminForm, editingItem);
          break;
      }
    }
  }, [editingItem]);

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const response = await fetch("/api/admin/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          menuType: values.menuType, // Ensure menuType is passed from form
        }),
      });
      if (!response.ok) throw new Error("Failed to create menu item");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/menu"] });
      toast({ title: "Menu item created successfully" });
      setIsMainOpen(false);
      setIsHeaderOpen(false);
      setIsAdminOpen(false);
      mainForm.reset();
      headerForm.reset();
      adminForm.reset();
    },
    onError: (error) => {
      toast({
        title: "Failed to create menu item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      ...values
    }: z.infer<typeof formSchema> & { id: number }) => {
      const response = await fetch(`/api/admin/menu/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error("Failed to update menu item");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/menu"] });
      toast({ title: "Menu item updated successfully" });
      setIsMainOpen(false);
      setIsHeaderOpen(false);
      setIsAdminOpen(false);
      setEditingItem(null);
      mainForm.reset();
      headerForm.reset();
      adminForm.reset();
    },
    onError: (error) => {
      toast({
        title: "Failed to update menu item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/menu/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete menu item");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/menu"] });
      toast({ title: "Menu item deleted successfully" });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete menu item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (items: { id: number; order: number }[]) => {
      const response = await fetch('/api/admin/menu/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to reorder menu items');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/menu'] });
      toast({ title: 'Menu order updated successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to update menu order',
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    // Get only top-level items for the current menu type
    return menuItems
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  const getChildItems = (parentId: number) => {
    return menuItems
      ?.filter((item) => item.parentId === parentId)
      .sort((a, b) => a.order - b.order) || [];
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination || !menuItems) return;

    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;
    const sourceDroppableId = result.source.droppableId;
    const destinationDroppableId = result.destination.droppableId;

    try {
      let updates: { id: number; order: number }[] = [];

      if (sourceDroppableId === destinationDroppableId) {
        // Handle reordering within the same list (parent or child)
        if (sourceDroppableId === `menu-items-${selectedMenuType}`) {
          // Reordering parent items
          const currentItems = menuItems
            .filter(item => item.menuType === selectedMenuType && !item.parentId)
            .sort((a, b) => a.order - b.order);

          const reorderedItems = Array.from(currentItems);
          const [removed] = reorderedItems.splice(sourceIndex, 1);
          reorderedItems.splice(destinationIndex, 0, removed);

          updates = reorderedItems.map((item, index) => ({
            id: item.id,
            order: (index + 1) * 1000
          }));
        } else {
          // Reordering child items within a parent
          const parentIdMatch = sourceDroppableId.match(/submenu-(\d+)-/);
          if (!parentIdMatch) return;

          const parentId = parseInt(parentIdMatch[1]);
          const childItems = getChildItems(parentId);

          const reorderedChildren = Array.from(childItems);
          const [removed] = reorderedChildren.splice(sourceIndex, 1);
          reorderedChildren.splice(destinationIndex, 0, removed);

          // Get parent's order to maintain relative positioning
          const parent = menuItems.find(item => item.id === parentId);
          if (!parent) return;

          updates = reorderedChildren.map((item, index) => ({
            id: item.id,
            order: parent.order + ((index + 1) * 10)
          }));
        }
      }

      if (updates.length > 0) {
        console.log('Sending updates:', updates); // Debug log
        reorderMutation.mutate(updates);
      }
    } catch (error) {
      console.error('Drag and drop error:', error);
      toast({
        title: 'Error reordering items',
        description: error instanceof Error ? error.message : 'Please try again',
        variant: "destructive"
      });
    }
  };

  const renderForm = (form: any, menuType: "main" | "header" | "admin") => (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values: z.infer<typeof formSchema>) => {
          const formData = {
            ...values,
            menuType: selectedMenuType as "main" | "header" | "admin",
            order: values.order || 0,
            active: values.active ?? true,
            permissionLevel: values.permissionLevel || (selectedMenuType === 'admin' ? 'admin' : 'guest'),
            parentId: values.parentId || null
          };

          if (editingItem) {
            updateMutation.mutate({ id: editingItem.id, ...formData });
          } else {
            createMutation.mutate(formData);
          }
        })}
        className="space-y-4"
      >
        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Label</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="icon"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Icon (Lucide icon name)</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="permissionLevel"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Permission Level</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select permission level" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="guest">Guest (Everyone)</SelectItem>
                  <SelectItem value="user">Registered Users</SelectItem>
                  <SelectItem value="creator">Content Creators</SelectItem>
                  <SelectItem value="admin">Administrators</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="order"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display Order</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  {...field}
                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parent Menu (Optional)</FormLabel>
              <Select
                onValueChange={(value) =>
                  field.onChange(value ? parseInt(value) : null)
                }
                value={field.value?.toString() || ""}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a parent menu" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="null">None</SelectItem>
                  {menuItems?.filter((item) =>
                    item.menuType === selectedMenuType && !item.parentId
                  ).map((item) => (
                    <SelectItem key={item.id} value={item.id.toString()}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Active</FormLabel>
              </div>
            </FormItem>
          )}
        />
        <div className="flex justify-end">
          <Button type="submit">
            {editingItem ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Menu Management</h2>
          <div className="flex gap-2 mt-4">
            <Button
              variant={selectedMenuType === "main" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("main")}
            >
              Main Menu (Left/Mobile)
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
        <div className="flex gap-2">
          {selectedMenuType === "main" && (
            <Dialog open={isMainOpen} onOpenChange={setIsMainOpen}>
              <DialogTrigger asChild>
                <Button variant="default">
                  <Plus className="mr-2 h-4 w-4" /> Add Main Menu Item
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Main Menu Item</DialogTitle>
                </DialogHeader>
                {renderForm(mainForm, "main")}
              </DialogContent>
            </Dialog>
          )}

          {selectedMenuType === "header" && (
            <Dialog open={isHeaderOpen} onOpenChange={setIsHeaderOpen}>
              <DialogTrigger asChild>
                <Button variant="default">
                  <Plus className="mr-2 h-4 w-4" /> Add Header Item
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Header Menu Item</DialogTitle>
                </DialogHeader>
                {renderForm(headerForm, "header")}
              </DialogContent>
            </Dialog>
          )}

          {selectedMenuType === "admin" && (
            <Dialog open={isAdminOpen} onOpenChange={setIsAdminOpen}>
              <DialogTrigger asChild>
                <Button variant="default">
                  <Plus className="mr-2 h-4 w-4" /> Add Admin Item
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Admin Menu Item</DialogTitle>
                </DialogHeader>
                {renderForm(adminForm, "admin")}
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]"></TableHead>
                <TableHead>Label</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Permission Level</TableHead>
                <TableHead>
                  <div className="flex items-center space-x-1">
                    <span>Order</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <Droppable droppableId={`menu-items-${selectedMenuType}`}>
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef}>
                    {filteredMenuItems.map((item, index) => (
                      <React.Fragment key={item.id}>
                        <Draggable
                          draggableId={item.id.toString()}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <TableRow
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              data-state={snapshot.isDragging ? "dragging" : undefined}
                            >
                              <TableCell>
                                <div
                                  {...provided.dragHandleProps}
                                  className="cursor-move flex items-center justify-center"
                                >
                                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                                </div>
                              </TableCell>
                              <TableCell>{item.label}</TableCell>
                              <TableCell>{item.url}</TableCell>
                              <TableCell className="capitalize">
                                {item.permissionLevel}
                              </TableCell>
                              <TableCell>{item.order}</TableCell>
                              <TableCell>{item.active ? "Active" : "Inactive"}</TableCell>
                              <TableCell className="text-right space-x-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setEditingItem(item);
                                    switch (item.menuType) {
                                      case 'main':
                                        setIsMainOpen(true);
                                        break;
                                      case 'header':
                                        setIsHeaderOpen(true);
                                        break;
                                      case 'admin':
                                        setIsAdminOpen(true);
                                        break;
                                    }
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    if (window.confirm("Are you sure you want to delete this menu item?")) {
                                      deleteMutation.mutate(item.id);
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          )}
                        </Draggable>
                        <Droppable droppableId={`submenu-${item.id}-${selectedMenuType}`}>
                          {(provided) => (
                            <div {...provided.droppableProps} ref={provided.innerRef}>
                              {getChildItems(item.id).map((child, childIndex) => (
                                <Draggable
                                  key={child.id}
                                  draggableId={child.id.toString()}
                                  index={childIndex}
                                >
                                  {(provided, snapshot) => (
                                    <TableRow
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      className="bg-muted/50"
                                      data-state={snapshot.isDragging ? "dragging" : undefined}
                                    >
                                      <TableCell>
                                        <div
                                          {...provided.dragHandleProps}
                                          className="cursor-move flex items-center justify-center"
                                        >
                                          <GripVertical className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                      </TableCell>
                                      <TableCell className="pl-8">{child.label}</TableCell>
                                      <TableCell>{child.url}</TableCell>
                                      <TableCell className="capitalize">
                                        {child.permissionLevel}
                                      </TableCell>
                                      <TableCell>{child.order}</TableCell>
                                      <TableCell>{child.active ? "Active" : "Inactive"}</TableCell>
                                      <TableCell className="text-right space-x-2">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => {
                                            setEditingItem(child);
                                            switch (child.menuType) {
                                              case 'main':
                                                setIsMainOpen(true);
                                                break;
                                              case 'header':
                                                setIsHeaderOpen(true);
                                                break;
                                              case 'admin':
                                                setIsAdminOpen(true);
                                                break;
                                            }
                                          }}
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => {
                                            if (window.confirm("Are you sure you want to delete this menu item?")) {
                                              deleteMutation.mutate(child.id);
                                            }
                                          }}
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </TableCell>
                                    </TableRow>
                                  )}
                                </Draggable>
                              ))}
                              {provided.placeholder}
                            </div>
                          )}
                        </Droppable>
                      </React.Fragment>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </TableBody>
          </Table>
        </div>
      </DragDropContext>
    </div>
  );
}