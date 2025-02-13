import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { renderIcon } from "@/utils/admin/iconUtils";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollectionModal } from "@/components/collections/collection-modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMenu } from "@/hooks/use-menu"; // Import the hook

const formSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  icon: z.string().optional(),
  permissionLevel: z.string().optional(),
  order: z.number().optional(),
  active: z.boolean().optional(),
  menuType: z.string(),
  parentId: z.number().optional(),
});

type MenuItem = z.infer<typeof formSchema> & {
  id: number;
};

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isMainOpen, setIsMainOpen] = useState(false);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [selectedMenuType, setSelectedMenuType] = useState<string>("main");

  // Use the custom hook to get menu items
  const { data: menuItems, isLoading } = useMenu(selectedMenuType);

  const { mutate: updateOrder } = useMutation({
    mutationFn: async (updatedItem: MenuItem) => {
      const response = await fetch(`/api/admin/menu/${updatedItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedItem),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to update menu item");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/menu"] });
      toast({
        title: "Success",
        description: "Menu item order updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating order",
        description:
          error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    },
  });

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    return menuItems
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  const { register, handleSubmit, reset } = useForm<z.infer<typeof formSchema>>(
    {
      resolver: zodResolver(formSchema),
      defaultValues: {
        label: "",
        url: "",
        icon: "",
        permissionLevel: "",
        order: 0,
        active: true,
        menuType: selectedMenuType,
        parentId: undefined,
      },
    },
  );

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
      </div>

      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/32">Icon</TableHead>
              <TableHead className="w-1/5">Label</TableHead>
              <TableHead className="w-1/7">Path</TableHead>
              <TableHead className="w-1/7">Security</TableHead>
              <TableHead className="w-1/32">Order</TableHead>
              <TableHead className="w-1/7">Status</TableHead>
              <TableHead className="w-1/7 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMenuItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="w-1/32">
                  {renderIcon(item.icon)}
                </TableCell>
                <TableCell className="w-1/5">{item.label}</TableCell>
                <TableCell className="w-1/7">{item.url}</TableCell>
                <TableCell className="w-1/7 capitalize">
                  {item.permissionLevel}
                </TableCell>
                <TableCell className="w-1/32">
                  <input
                    type="number"
                    value={item.order}
                    onChange={(e) => {
                      const newOrder = Number(e.target.value);
                      updateOrder({ ...item, order: newOrder });
                    }}
                    className="w-full p-1 border rounded"
                    min={0}
                  />
                </TableCell>
                <TableCell className="w-1/7">
                  {item.active ? "Active" : "Inactive"}
                </TableCell>
                <TableCell className="w-1/7 text-right space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCollectionModalOpen(true)}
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
        <CollectionModal
          isOpen={isCollectionModalOpen}
          onClose={() => setIsCollectionModalOpen(false)}
        />
      </div>
    </div>
  );
}
