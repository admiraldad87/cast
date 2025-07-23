import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import EditModal from "@/components/admin/menu/edit-modal";
import {
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  WifiZero,
  Settings
} from "lucide-react";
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
import * as Fa from 'react-icons/fa';
import * as Bi from 'react-icons/bi';
import * as Md from 'react-icons/md';
import * as Gi from 'react-icons/gi';
import * as Im from 'react-icons/im';
import * as Wi from 'react-icons/wi';
import * as Si from 'react-icons/si';
import * as Fi from 'react-icons/fi';
import * as Hi from 'react-icons/hi';
import * as Ai from 'react-icons/ai';
import * as Bs from 'react-icons/bs';
import * as Ri from 'react-icons/ri';
import * as Ti from 'react-icons/ti';
import * as Go from 'react-icons/go';
import * as Di from 'react-icons/di';
import * as z from "zod";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription,
  DialogHeader, 
  DialogTitle,
  DialogTrigger 
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

// Import MenuItem type from use-menu hook
import { MenuItem as MenuItemType } from "@/hooks/use-menu";

const formSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  icon: z.string().nullable(),
  order: z.number().optional(),
  permissionLevel: z.enum(['admin', 'creator', 'user', 'guest']).default('admin'),
});

// Use the imported type
type MenuItem = MenuItemType;

type MenuType = "main" | "header" | "admin" | "mobile";

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [orderValues, setOrderValues] = useState<Record<number, number>>({});
  const [selectedMenuType, setSelectedMenuType] = useState<MenuType>("admin");
  const [openMenus, setOpenMenus] = useState<Record<number, boolean>>({});
  const [showRefreshToast, setShowRefreshToast] = useState(false); // New state for toast visibility
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false); // New state for permission dialog
  const { data: menuItems, isLoading } = useMenu(selectedMenuType);

  const toggleMenu = (id: number) => {
    setOpenMenus((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredMenuItems = React.useMemo(() => {
    if (!menuItems) return [];
    return menuItems
      .filter((item) => {
        // Handle both camelCase and snake_case field names
        const itemMenuType = item.menuType || item.menu_type;
        const itemParentId = item.parentId || item.parent_id;
        return itemMenuType === selectedMenuType && !itemParentId;
      })
      .sort((a, b) => a.order - b.order);
  }, [menuItems, selectedMenuType]);

  if (isLoading) return <div>Loading...</div>;

  const handleEdit = (item: MenuItem) => {
    setSelectedItem(item);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/admin/menu/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete menu item');
      }

      queryClient.invalidateQueries({ queryKey: ['/api/menu'] });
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

  const handleOrderChange = (id: number, value: string) => {
    setOrderValues((prev) => ({
      ...prev,
      [id]: parseInt(value),
    }));
  };

  const handleBlur = async (id: number) => {
    await handleSaveOrder(id);
    toast({
      title: "Success",
      description: "Order updated successfully!",
      variant: "default",
    });

    setShowRefreshToast(true); // Show the refresh toast
    setTimeout(() => setShowRefreshToast(false), 5000); // Hide after 5 seconds
  };

  const handleSaveOrder = async (id: number) => {
    const newOrder = orderValues[id] ?? 0;
    
    // Validate the order value
    if (newOrder < 0 || newOrder > 9999) {
      toast({
        description: "Order must be between 0 and 9999",
        variant: "destructive"
      });
      return;
    }
    try {
      const response = await fetch(`/api/admin/menu/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ order: newOrder }),
      });

      if (!response.ok) {
        throw new Error('Failed to update menu order');
      }

      queryClient.invalidateQueries({ queryKey: ['/api/menu'] });
      toast({
        description: "Order updated successfully",
      });
    } catch (error) {
      console.error('Error updating order:', error);
      toast({
        description: "Failed to update order",
        variant: "destructive"
      });
    }
  };

  const handlePermissionChange = async (id: number, field: string, value: any) => {
    // Optimistically update the local state for immediate UI feedback
    setSelectedItem((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        [field]: value,
      };
    });

    try {
      const response = await fetch(`/api/admin/menu/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ [field]: value }),
      });

      if (!response.ok) {
        throw new Error('Failed to update menu permissions');
      }

      queryClient.invalidateQueries({ queryKey: ['/api/menu'] });
      toast({
        description: "Permissions updated successfully",
      });
    } catch (error) {
      console.error('Error updating permissions:', error);

      // Revert the local state change if the API call fails
      setSelectedItem((prev) => {
        if (!prev) return null;

        // Handle reverting based on data type
        if (typeof value === 'boolean') {
          return {
            ...prev,
            [field]: !value, // Revert boolean toggle
          };
        } else {
          // For string or other types, just revert to previous value if known
          return {
            ...prev,
            [field]: prev[field as keyof typeof prev],
          };
        }
      });

      toast({
        description: "Failed to update permissions",
        variant: "destructive"
      });
    }
  };


  return (
    <div className="space-y-6">
      {showRefreshToast && ( // Conditional rendering of the toast
        <div className="bg-orange-100 border-l-4 border-orange-400 text-orange-700 p-4 mb-4">
          <span className="flex">
            <span role="img" aria-label="refresh">🔄</span> {/* Refresh emoji */}
            <span className="ml-2">Refresh the page to see changes in ordering!</span>
          </span>
        </div>
      )}
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Menu Management</h2>
          <Button onClick={() => {
            setSelectedItem(null);
            setIsEditModalOpen(true);
          }}>
            <Plus className="mr-2" />
            Add Item
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedMenuType === "main" ? "default" : "outline"}
            onClick={() => setSelectedMenuType("main")}
            className="flex-1 min-w-[120px]"
          >
            Main Menu
          </Button>
          <Button
            variant={selectedMenuType === "header" ? "default" : "outline"}
            onClick={() => setSelectedMenuType("header")}
            className="flex-1 min-w-[120px]"
          >
            Header Menu
          </Button>
          <Button
            variant={selectedMenuType === "mobile" ? "default" : "outline"}
            onClick={() => setSelectedMenuType("mobile")}
            className="flex-1 min-w-[120px]"
          >
            Mobile Menu
          </Button>
          <Button
            variant={selectedMenuType === "admin" ? "default" : "outline"}
            onClick={() => setSelectedMenuType("admin")}
            className="flex-1 min-w-[120px]"
          >
            Admin Menu
          </Button>
        </div>
      </div>

      {/* Desktop Table View - Hidden on small screens */}
      <div className="hidden md:block">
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
              const childItems = menuItems?.filter(
                (child) => child.parentId === item.id,
              ) || [];
              return (
                <React.Fragment key={item.id}>
                  <TableRow>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {item.icon && (
                          <>
                            {item.icon.startsWith('Hi') && (Hi as any)[item.icon] ? (
                              React.createElement((Hi as any)[item.icon], {
                                className: "h-4 w-4",
                              })
                            ) : (LucideIcons as any)[item.icon] ? (
                              React.createElement((LucideIcons as any)[item.icon], {
                                className: "h-4 w-4",
                              })
                            ) : (
                              <span className="text-muted-foreground text-sm">
                                <span className="h-4 w-4 inline-block" />{" "}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{item.label}</TableCell>
                    <TableCell>{item.url}</TableCell>
                    <TableCell>
                      <input
                        type="number"
                        value={orderValues[item.id] ?? item.order}
                        onChange={(e) =>
                          handleOrderChange(item.id, e.target.value)
                        }
                        onBlur={() => handleBlur(item.id)} // Add onBlur event
                        className="w-16 p-1 border rounded"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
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
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedItem(item);
                            setIsPermissionDialogOpen(true);
                          }}
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                        {childItems.length > 0 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleMenu(item.id)}
                          >
                            {openMenus[item.id] ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        {childItems.length < 1 && (
                          <WifiZero className="h-1 w-10" />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  {openMenus[item.id] &&
                    childItems.map((child) => (
                      <TableRow key={child.id} className="bg-muted/50">
                        <TableCell className="pl-10">
                          {child.icon && (LucideIcons as any)[child.icon] ? (
                            React.createElement(
                              (LucideIcons as any)[child.icon],
                              {
                                className: "h-4 w-4",
                              },
                            )
                          ) : (
                            <span className="text-muted-foreground text-sm">
                              <span className="h-4 w-4 inline-block" />{" "}
                              {/* Blank icon */}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{child.label}</TableCell>
                        <TableCell>{child.url}</TableCell>
                        <TableCell>
                          <input
                            type="number"
                            value={orderValues[child.id] ?? child.order}
                            onChange={(e) =>
                              handleOrderChange(child.id, e.target.value)
                            }
                            onBlur={() => handleBlur(child.id)} // Add onBlur event
                            className="w-16 p-1 border rounded"
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end">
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
                              onClick={() => handleDelete(child.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setSelectedItem(child);
                                setIsPermissionDialogOpen(true);
                              }}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                            <WifiZero className="h-1 w-10" />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card View - Only visible on small screens */}
      <div className="space-y-4 md:hidden">
        {filteredMenuItems.map((item) => {
          const childItems = menuItems?.filter(
            (child) => child.parentId === item.id,
          ) || [];
          return (
            <div key={item.id} className="space-y-4">
              <div className="rounded-lg border p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    {item.icon && (LucideIcons as any)[item.icon] ? (
                      React.createElement((LucideIcons as any)[item.icon], {
                        className: "h-5 w-5",
                      })
                    ) : null}
                    <span className="font-medium">{item.label}</span>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(item)}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedItem(item);
                        setIsPermissionDialogOpen(true);
                      }}
                    >
                      <Settings className="h-4 w-4 mr-1" />
                      Access
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-muted-foreground mb-4">
                  <div><span className="font-medium text-foreground">URL:</span> {item.url}</div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">Order:</span>
                    <input
                      type="number"
                      value={orderValues[item.id] ?? item.order}
                      onChange={(e) => handleOrderChange(item.id, e.target.value)}
                      onBlur={() => handleBlur(item.id)}
                      className="w-16 p-1 border rounded"
                    />
                  </div>
                </div>

                {childItems.length > 0 && (
                  <div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleMenu(item.id)}
                      className="flex items-center mb-3"
                    >
                      {openMenus[item.id] ? (
                        <>
                          <ChevronDown className="h-4 w-4 mr-1" />
                          Hide Subitems
                        </>
                      ) : (
                        <>
                          <ChevronRight className="h-4 w-4 mr-1" />
                          Show Subitems ({childItems.length})
                        </>
                      )}
                    </Button>

                    {openMenus[item.id] && (
                      <div className="pl-4 border-l-2 space-y-4 mt-4">
                        {childItems.map(child => (
                          <div key={child.id} className="rounded-lg border p-3">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center gap-2">
                                {child.icon && (LucideIcons as any)[child.icon] ? (
                                  React.createElement((LucideIcons as any)[child.icon], {
                                    className: "h-4 w-4",
                                  })
                                ) : null}
                                <span>{child.label}</span>
                              </div>
                              <div className="flex">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => handleEdit(child)}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => {
                                    setSelectedItem(child);
                                    setIsPermissionDialogOpen(true);
                                  }}
                                >
                                  <Settings className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-destructive"
                                  onClick={() => handleDelete(child.id)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <div className="truncate"><span className="font-medium text-foreground">URL:</span> {child.url}</div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">Order:</span>
                                <input
                                  type="number"
                                  value={orderValues[child.id] ?? child.order}
                                  onChange={(e) => handleOrderChange(child.id, e.target.value)}
                                  onBlur={() => handleBlur(child.id)}
                                  className="w-16 p-1 border rounded text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      <EditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        menuItem={selectedItem}
        menuType={selectedMenuType}
      />

      {/* Matrix-Style Permissions Dialog */}
      <Dialog open={isPermissionDialogOpen} onOpenChange={setIsPermissionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Menu Access</DialogTitle>
            <DialogDescription>
              Set who can see the menu item "{selectedItem?.label}"
            </DialogDescription>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Current Access: <span className="text-primary">{selectedItem.permissionLevel}</span></h3>
                <p className="text-sm text-muted-foreground">
                  Select a permission level from the matrix below. This controls who can see this menu item.
                </p>
              </div>

              <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
                <div className="grid grid-cols-2 gap-4">
                  <div 
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedItem.permissionLevel === 'guest' 
                        ? 'bg-primary/20 border-primary' 
                        : 'bg-background hover:bg-muted'
                    }`}
                    onClick={() => handlePermissionChange(selectedItem.id, 'permissionLevel', 'guest')}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">Everyone</span>
                      {selectedItem.permissionLevel === 'guest' && (
                        <div className="h-3 w-3 rounded-full bg-primary"></div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      All users (including guests) can view this menu item
                    </p>
                  </div>

                  <div 
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedItem.permissionLevel === 'user' 
                        ? 'bg-primary/20 border-primary' 
                        : 'bg-background hover:bg-muted'
                    }`}
                    onClick={() => handlePermissionChange(selectedItem.id, 'permissionLevel', 'user')}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">Logged-in Users</span>
                      {selectedItem.permissionLevel === 'user' && (
                        <div className="h-3 w-3 rounded-full bg-primary"></div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Only users who are logged in can view this menu item
                    </p>
                  </div>

                  <div 
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedItem.permissionLevel === 'creator' 
                        ? 'bg-primary/20 border-primary' 
                        : 'bg-background hover:bg-muted'
                    }`}
                    onClick={() => handlePermissionChange(selectedItem.id, 'permissionLevel', 'creator')}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">Creators</span>
                      {selectedItem.permissionLevel === 'creator' && (
                        <div className="h-3 w-3 rounded-full bg-primary"></div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Only creators and admins can view this menu item
                    </p>
                  </div>

                  <div 
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedItem.permissionLevel === 'admin' 
                        ? 'bg-primary/20 border-primary' 
                        : 'bg-background hover:bg-muted'
                    }`}
                    onClick={() => handlePermissionChange(selectedItem.id, 'permissionLevel', 'admin')}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">Administrators</span>
                      {selectedItem.permissionLevel === 'admin' && (
                        <div className="h-3 w-3 rounded-full bg-primary"></div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Only administrators can view this menu item
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}