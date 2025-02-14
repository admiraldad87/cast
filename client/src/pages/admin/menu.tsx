
import React, { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import EditModal from "@/components/collections/admin/edit-modal";
import { Plus, Edit, Trash2, ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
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
import { useMenu } from "@/hooks/use-menu";
import * as LucideIcons from "lucide-react";
import * as z from 'zod';

const formSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  icon: z.string().optional(),
  order: z.number().optional(),
});

type MenuItem = z.infer<typeof formSchema> & {
  id: number;
  parentId: number | null;
};

type MenuType = "main" | "header" | "admin";

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [orderValues, setOrderValues] = useState<Record<number, number>>({});
  const [selectedMenuType, setSelectedMenuType] = useState<MenuType>("main");
  const { data: menuItems, isLoading } = useMenu(selectedMenuType);

  const updateOrderMutation = useMutation({
    mutationFn: async ({ id, order }: { id: number; order: number }) => {
      const response = await fetch(`/api/admin/menu/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order }),
      });
      if (!response.ok) throw new Error('Failed to update order');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/menu'] });
      toast({ title: 'Order updated successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating order',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleOrderChange = (id: number, value: string) => {
    setOrderValues(prev => ({
      ...prev,
      [id]: parseInt(value)
    }));
  };

  const handleOrderBlur = (id: number) => {
    const newOrder = orderValues[id];
    if (newOrder !== undefined) {
      updateOrderMutation.mutate({ id, order: newOrder });
    }
  };

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    return menuItems
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Menu Management</h2>
          <Button>
            <Plus className="mr-2" />
            Add Item
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            <Button
              variant={selectedMenuType === "main" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("main")}
              className="flex-1"
            >
              Main Menu
            </Button>
            <Button
              variant={selectedMenuType === "header" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("header")}
              className="flex-1"
            >
              Header Menu
            </Button>
            <Button
              variant={selectedMenuType === "admin" ? "default" : "outline"}
              onClick={() => setSelectedMenuType("admin")}
              className="flex-1"
            >
              Admin Menu
            </Button>
          </div>
          
          <div className="bg-orange-100 p-4 rounded-md flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            <span>Refresh the page to see updated menu order changes</span>
          </div>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Icon</TableHead>
            <TableHead>Label</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMenuItems.map((item) => {
            const childItems = menuItems.filter((child) => child.parentId === item.id);
            const [isOpen, setIsOpen] = React.useState(false);
            
            return (
              <React.Fragment key={item.id}>
                <TableRow>
                  <TableCell>
                    {item.icon && (LucideIcons as any)[item.icon] ? (
                      React.createElement((LucideIcons as any)[item.icon], {
                        className: "h-4 w-4",
                      })
                    ) : (
                      <span className="h-4 w-4 inline-block" />
                    )}
                  </TableCell>
                  <TableCell>{item.label}</TableCell>
                  <TableCell>{item.url}</TableCell>
                  <TableCell>
                    <input
                      type="number"
                      value={orderValues[item.id] ?? item.order}
                      onChange={(e) => handleOrderChange(item.id, e.target.value)}
                      onBlur={() => handleOrderBlur(item.id)}
                      className="w-16 p-1 border rounded"
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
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
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      {childItems.length > 0 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setIsOpen(!isOpen)}
                        >
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                {isOpen && childItems.map((child) => (
                  <TableRow key={child.id} className="bg-muted/50">
                    <TableCell className="pl-10">
                      {child.icon && (LucideIcons as any)[child.icon] ? (
                        React.createElement((LucideIcons as any)[child.icon], {
                          className: "h-4 w-4",
                        })
                      ) : (
                        <span className="h-4 w-4 inline-block" />
                      )}
                    </TableCell>
                    <TableCell>{child.label}</TableCell>
                    <TableCell>{child.url}</TableCell>
                    <TableCell>
                      <input
                        type="number"
                        value={orderValues[child.id] ?? child.order}
                        onChange={(e) => handleOrderChange(child.id, e.target.value)}
                        onBlur={() => handleOrderBlur(child.id)}
                        className="w-16 p-1 border rounded"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(child)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <span className="h-4 w-4 inline-block" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>

      {selectedItem && (
        <EditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          item={selectedItem}
          onSave={() => {}}
        />
      )}
    </div>
  );
}
