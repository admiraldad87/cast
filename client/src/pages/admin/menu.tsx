import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import EditModal from "@/components/collections/admin/edit-modal";
import { Plus, Edit, Trash2 } from "lucide-react";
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
import * as z from "zod";
import * as LucideIcons from "lucide-react"; // Add this line to import icons

const formSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  icon: z.string().optional(),
  order: z.number().optional(),
});

type MenuItem = z.infer<typeof formSchema> & {
  id: number;
};

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [orderValues, setOrderValues] = useState<Record<number, number>>({});
  const selectedMenuType = "main";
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
      queryClient.invalidateQueries(["/api/menu"]); // Refetch the menu items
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
      queryClient.invalidateQueries(["/api/menu"]); // Refetch the menu items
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

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    return menuItems
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-xl font-bold">Menu Items</h2>
        <Button>
          <Plus className="mr-2" />
          Add Item
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Icon</TableHead> {/* Add this header for the icon */}
            <TableHead>Label</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMenuItems.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                {item.icon &&
                (LucideIcons as Record<string, any>)[item.icon] ? (
                  React.createElement(
                    (LucideIcons as Record<string, any>)[item.icon],
                  )
                ) : (
                  <span>No Icon</span>
                )}
              </TableCell>
              <TableCell>{item.label}</TableCell>
              <TableCell>{item.url}</TableCell>
              <TableCell>
                <input
                  type="number"
                  value={
                    orderValues[item.id] !== undefined
                      ? orderValues[item.id]
                      : item.order || ""
                  }
                  onChange={(e) => {
                    const newOrder = Number(e.target.value);
                    setOrderValues((prev) => ({
                      ...prev,
                      [item.id]: newOrder,
                    }));
                    handleSaveOrder(item.id, newOrder); // Save on change
                  }}
                />
              </TableCell>
              <TableCell>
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
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {selectedItem && ( // Render modal only if an item is selected
        <EditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          item={selectedItem} // Pass selected item to the modal
          onSave={handleSaveChanges}
        />
      )}
    </div>
  );
}
