
import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import EditModal from "@/components/collections/admin/edit-modal";
import { Plus, Edit, Trash2, ChevronRight } from "lucide-react";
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
  parentId: z.number().nullable().optional(),
});

type MenuItem = z.infer<typeof formSchema> & {
  id: number;
  menuType: string;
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

  const handleSaveOrder = async (itemId: number, newOrder: number) => {
    try {
      const response = await fetch(`/api/admin/menu/reorder`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ items: [{ id: itemId, order: newOrder }] }),
      });

      if (!response.ok) {
        throw new Error("Failed to save order");
      }

      toast({
        title: "Order Updated!",
        description: "The menu item's order has been updated successfully.",
      });
      queryClient.invalidateQueries(["/api/menu"]);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update the menu item's order.",
        variant: "destructive",
      });
      console.error("Error saving order:", error);
    }
  };

  const handleSaveChanges = async (updatedItem: MenuItem) => {
    try {
      const response = await fetch(`/api/admin/menu/${updatedItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedItem),
      });

      if (!response.ok) {
        throw new Error("Failed to update menu item");
      }

      toast({
        title: "Changes Saved!",
        description: "The menu item has been updated successfully.",
      });
      queryClient.invalidateQueries(["/api/menu"]);
      setIsEditModalOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save changes.",
        variant: "destructive",
      });
      console.error("Error saving changes:", error);
    }
  };

  const handleAddItem = () => {
    setSelectedItem({
      id: 0,
      label: "",
      url: "",
      icon: "",
      order: 0,
      menuType: selectedMenuType,
      parentId: null
    });
    setIsEditModalOpen(true);
  };

  const renderMenuItem = (item: MenuItem, level: number = 0) => {
    const childItems = menuItems?.filter(child => child.parentId === item.id);

    return (
      <React.Fragment key={item.id}>
        <TableRow className={`group ${level > 0 ? 'bg-muted/50' : ''}`}>
          <TableCell style={{ paddingLeft: `${level * 2}rem` }}>
            {item.icon && (LucideIcons as Record<string, any>)[item.icon] ? (
              React.createElement(
                (LucideIcons as Record<string, any>)[item.icon],
                { className: "h-4 w-4" }
              )
            ) : (
              <span className="text-muted-foreground text-sm">No Icon</span>
            )}
          </TableCell>
          <TableCell>
            <div className="flex items-center gap-2">
              {level > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
              {item.label}
            </div>
          </TableCell>
          <TableCell className="font-mono text-sm">{item.url}</TableCell>
          <TableCell>
            <input
              type="number"
              className="w-20 rounded-md border px-2 py-1"
              value={orderValues[item.id] !== undefined ? orderValues[item.id] : item.order || ""}
              onChange={(e) => {
                const newOrder = Number(e.target.value);
                setOrderValues((prev) => ({
                  ...prev,
                  [item.id]: newOrder,
                }));
                handleSaveOrder(item.id, newOrder);
              }}
            />
          </TableCell>
          <TableCell>
            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedItem(item);
                  setIsEditModalOpen(true);
                }}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </TableCell>
        </TableRow>
        {childItems?.map(child => renderMenuItem(child, level + 1))}
      </React.Fragment>
    );
  };

  const rootMenuItems = React.useMemo(() => {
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
          <Button onClick={handleAddItem}>
            <Plus className="mr-2" />
            Add Item
          </Button>
        </div>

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
      </div>

      <div className="rounded-md border">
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
            {rootMenuItems.map((item) => renderMenuItem(item))}
          </TableBody>
        </Table>
      </div>

      {selectedItem && (
        <EditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          item={selectedItem}
          onSave={handleSaveChanges}
          availableParents={menuItems?.filter(m => m.id !== selectedItem.id) || []}
        />
      )}
    </div>
  );
}
