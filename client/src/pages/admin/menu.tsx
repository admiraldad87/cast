import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import EditModal from "@/components/collections/admin/edit-modal";
import { Plus, Edit, Trash2, ChevronDown, ChevronRight } from "lucide-react"; // Import chevron icons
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
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"; // Importing accordion components

const formSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  icon: z.string().optional(),
  order: z.number().optional(),
});

type MenuItem = z.infer<typeof formSchema> & {
  id: number;
  parentId: number | null; // Add parentId for submenu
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

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    return menuItems
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  if (isLoading) return <div>Loading...</div>;

  const renderMenuItem = (item: MenuItem) => {
    const childItems = menuItems.filter((child) => child.parentId === item.id); // Get child items
    const [isOpen, setIsOpen] = useState(false); // Local state for accordion

    return (
      <AccordionItem key={item.id} value={`item-${item.id}`}>
        <AccordionTrigger className="flex items-center justify-between" onClick={() => setIsOpen(!isOpen)}>
          <div className="flex items-center gap-2">
            {item.icon && (LucideIcons as Record<string, any>)[item.icon] ? (
              React.createElement((LucideIcons as Record<string, any>)[item.icon], { className: "h-4 w-4" })
            ) : (
              <span className="text-muted-foreground text-sm">No Icon</span>
            )}
            {item.label}
            {childItems.length > 0 && (isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)} {/* Chevron Icon */}
          </div>
        </AccordionTrigger>
        <AccordionContent className={isOpen ? "block" : "hidden"}>
          {childItems.map(child => (
            <div key={child.id} className="pl-4 flex items-center">
              <span className="font-mono">{child.label}</span>
            </div>
          ))}
        </AccordionContent>
      </AccordionItem>
    );
  };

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

      <Accordion type="single" collapsible>
        {filteredMenuItems.map(item => renderMenuItem(item))}
      </Accordion>

      {selectedItem && (
        <EditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          item={selectedItem}
          onSave={handleSaveChanges}
        />
      )}
    </div>
  );
}