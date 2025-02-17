import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Search, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import * as LucideIcons from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUser } from "@/hooks/use-user";
import type { MenuItem } from "@/types/menu";
import { insertMenuItemSchema } from "@/types/menu";
import { cn } from "@/lib/utils";

import { Check as CheckIcon } from "lucide-react"; //This line is not strictly necessary, but it's good practice to avoid potential naming conflicts.


export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedMenuType, setSelectedMenuType] = useState<"main" | "header" | "admin">("main");
  const [iconSearch, setIconSearch] = useState("");
  const [openIconSelect, setOpenIconSelect] = useState(false);
  const { user } = useUser();

  // Redirect if not admin
  if (!user?.isAdmin) {
    return <div>Unauthorized. Admin access required.</div>;
  }

  const { data: menuItems, isLoading } = useQuery<MenuItem[]>({
    queryKey: ["/api/menu", selectedMenuType],
    queryFn: async () => {
      const response = await fetch(`/api/menu?type=${selectedMenuType}`);
      if (!response.ok) throw new Error("Failed to fetch menu items");
      return response.json();
    },
  });

  const form = useForm({
    resolver: zodResolver(insertMenuItemSchema),
    defaultValues: {
      label: "",
      url: "",
      icon: "",
      menuType: selectedMenuType,
      menu_parent: null,
      order: 0,
      active: true,
    },
  });

  const handleEdit = (item: MenuItem) => {
    setSelectedItem(item);
    form.reset({
      ...item,
      menu_parent: item.menu_parent || null,
    });
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/menu/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete menu item');

      queryClient.invalidateQueries({ queryKey: ["/api/menu"] });
      toast({
        description: "Menu item deleted successfully",
      });
    } catch (error) {
      console.error('Error deleting menu item:', error);
      toast({
        description: "Failed to delete menu item",
        variant: "destructive"
      });
    }
  };

  const onSubmit = async (data: any) => {
    try {
      const endpoint = selectedItem ? `/api/menu/${selectedItem.id}` : '/api/menu';
      const method = selectedItem ? 'PUT' : 'POST';

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...data, menuType: selectedMenuType }),
      });

      if (!response.ok) throw new Error('Failed to save menu item');

      queryClient.invalidateQueries({ queryKey: ["/api/menu"] });
      setIsEditModalOpen(false);
      form.reset();
      toast({
        description: `Menu item ${selectedItem ? 'updated' : 'created'} successfully`,
      });
    } catch (error) {
      console.error('Error saving menu item:', error);
      toast({
        description: "Failed to save menu item",
        variant: "destructive"
      });
    }
  };

  if (isLoading) return <div>Loading...</div>;

  const filteredMenuItems = menuItems?.filter(item => item.menuType === selectedMenuType);

  // Get all Lucide icon names
  const iconNames = Object.keys(LucideIcons).filter(key =>
    key !== "default" &&
    key.toLowerCase().includes(iconSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Menu Management</h2>
        <div className="flex gap-4">
          <div className="flex gap-2">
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
          <Button onClick={() => {
            setSelectedItem(null);
            form.reset({
              label: "",
              url: "",
              icon: "",
              menuType: selectedMenuType,
              menu_parent: null,
              order: 0,
              active: true,
            });
            setIsEditModalOpen(true);
          }}>
            <Plus className="mr-2" />
            Add Menu Item
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Icon</TableHead>
            <TableHead>Label</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Parent</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMenuItems?.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                {item.icon && (LucideIcons as any)[item.icon] ? (
                  React.createElement((LucideIcons as any)[item.icon], {
                    className: "h-4 w-4",
                  })
                ) : null}
              </TableCell>
              <TableCell>{item.label}</TableCell>
              <TableCell>{item.url}</TableCell>
              <TableCell>
                {menuItems?.find(m => m.id === item.menu_parent)?.label || 'None'}
              </TableCell>
              <TableCell>{item.order}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(item)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedItem ? 'Edit Menu Item' : 'Add Menu Item'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="label">Label</Label>
              <Input id="label" {...form.register("label")} />
              {form.formState.errors.label && (
                <p className="text-sm text-red-500">{form.formState.errors.label.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <Input id="url" {...form.register("url")} />
              {form.formState.errors.url && (
                <p className="text-sm text-red-500">{form.formState.errors.url.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Icon</Label>
              <Popover open={openIconSelect} onOpenChange={setOpenIconSelect}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openIconSelect}
                    className="w-full justify-between"
                  >
                    <div className="flex items-center gap-2">
                      {form.getValues("icon") && (LucideIcons as any)[form.getValues("icon")] ? (
                        React.createElement((LucideIcons as any)[form.getValues("icon")], {
                          className: "h-4 w-4",
                        })
                      ) : null}
                      {form.getValues("icon") || "Select icon..."}
                    </div>
                    <Search className="h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput
                      placeholder="Search icons..."
                      value={iconSearch}
                      onValueChange={setIconSearch}
                    />
                    <CommandEmpty>No icons found.</CommandEmpty>
                    <CommandGroup className="max-h-[300px] overflow-auto">
                      <CommandItem
                        value=""
                        onSelect={() => {
                          form.setValue("icon", "");
                          setOpenIconSelect(false);
                        }}
                        className="justify-between"
                      >
                        None
                      </CommandItem>
                      {iconNames.map((iconName) => (
                        <CommandItem
                          key={iconName}
                          value={iconName}
                          onSelect={() => {
                            form.setValue("icon", iconName);
                            setOpenIconSelect(false);
                          }}
                          className="justify-between"
                        >
                          <div className="flex items-center gap-2">
                            {React.createElement((LucideIcons as any)[iconName], {
                              className: "h-4 w-4",
                            })}
                            {iconName}
                          </div>
                          <Check
                            className={cn(
                              "h-4 w-4",
                              form.getValues("icon") === iconName ? "opacity-100" : "opacity-0"
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="menu_parent">Parent Menu</Label>
              <Select
                value={form.getValues("menu_parent")?.toString() || "null"}
                onValueChange={(value) => form.setValue("menu_parent", value === "null" ? null : parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a parent menu" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="null">None</SelectItem>
                  {filteredMenuItems
                    ?.filter(m => m.id !== selectedItem?.id)
                    .map((item) => (
                      <SelectItem key={item.id} value={item.id.toString()}>
                        {item.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="order">Order</Label>
              <Input
                id="order"
                type="number"
                {...form.register("order", { valueAsNumber: true })}
              />
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {selectedItem ? 'Update' : 'Create'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}