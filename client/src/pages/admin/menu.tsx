import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import EditModal from "@/components/collections/admin/edit-modal"; // Using EditModal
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
  const selectedMenuType = "main"; // Ensure you set the correct type here
  const { data: menuItems, isLoading } = useMenu(selectedMenuType);
  const handleSaveChanges = (data: MenuItem) => {
    console.log("Saved Changes:", data);
    toast({
      title: "Changes Saved!",
      description: "The menu item has been updated.",
    });
    // Your logic to update menu items in the backend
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
            <TableHead>Label</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Icon</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMenuItems.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.label}</TableCell>
              <TableCell>{item.url}</TableCell>
              <TableCell>{item.icon}</TableCell>
              <TableCell>
                <input
                  type="number"
                  value={item.order}
                  onChange={(e) => {
                    const newOrder = Number(e.target.value);
                    console.log(`Updated Order for ${item.label}: ${newOrder}`);
                    // Logic to handle order changing, if necessary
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
      <EditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        item={selectedItem}
        onSave={handleSaveChanges}
      />
    </div>
  );
}
