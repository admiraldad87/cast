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

type MenuType = "main" | "header" | "admin";

export default function AdminMenu() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [orderValues, setOrderValues] = useState<Record<number, number>>({});
  const [selectedMenuType, setSelectedMenuType] = useState<MenuType>("main");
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
      .filter((item) => item.menuType === selectedMenuType && !item.parentId)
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
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete menu item');
      }

      queryClient.invalidateQueries(['menu']);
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

      queryClient.invalidateQueries(['menu']);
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

      queryClient.invalidateQueries(['menu']);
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
              const childItems = menuItems.filter(
                (child) => child.parentId === item.id,
              );
              return (
                <React.Fragment key={item.id}>
                  <TableRow>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {item.icon && (LucideIcons as any)[item.icon] ? (
                          React.createElement((LucideIcons as any)[item.icon], {
                            className: "h-4 w-4",
                          })
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            <span className="h-4 w-4 inline-block" />{" "}
                            {/* Blank icon */}
                          </span>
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
          const childItems = menuItems.filter(
            (child) => child.parentId === item.id,
          );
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
                      className="w-full flex justify-between items-center"
                    >
                      <span>Submenu Items ({childItems.length})</span>
                      {openMenus[item.id] ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                    
                    {openMenus[item.id] && (
                      <div className="mt-3 pl-4 border-l space-y-3">
                        {childItems.map((child) => (
                          <div key={child.id} className="rounded-lg border p-3">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center gap-2">
                                {child.icon && (LucideIcons as any)[child.icon] ? (
                                  React.createElement((LucideIcons as any)[child.icon], {
                                    className: "h-4 w-4",
                                  })
                                ) : null}
                                <span className="font-medium">{child.label}</span>
                              </div>
                            </div>
                            
                            <div className="space-y-2 text-sm text-muted-foreground mb-3">
                              <div><span className="font-medium text-foreground">URL:</span> {child.url}</div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">Order:</span>
                                <input
                                  type="number"
                                  value={orderValues[child.id] ?? child.order}
                                  onChange={(e) => handleOrderChange(child.id, e.target.value)}
                                  onBlur={() => handleBlur(child.id)}
                                  className="w-16 p-1 border rounded"
                                />
                              </div>
                            </div>
                            
                            <div className="flex gap-1 justify-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(child)}
                              >
                                <Edit className="h-3.5 w-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedItem(child);
                                  setIsPermissionDialogOpen(true);
                                }}
                              >
                                <Settings className="h-3.5 w-3.5 mr-1" />
                                Access
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() => handleDelete(child.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5 mr-1" />
                                Delete
                              </Button>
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

      <Dialog open={isPermissionDialogOpen} onOpenChange={setIsPermissionDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Menu Permissions - {selectedItem?.label}</DialogTitle>
            <DialogDescription>Manage access permissions for this menu item</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-white border rounded-md">
              <h3 className="text-lg font-medium mb-2">Permission Level</h3>
              <p className="text-sm text-gray-600 mb-4">
                This setting controls which user roles can view this menu item
              </p>
              
              <div className="p-3 border rounded-md mb-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Current setting:</span>
                  <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                    {selectedItem?.permissionLevel || 'admin'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <div 
                  className={`p-3 border rounded-md flex justify-between items-center ${selectedItem?.permissionLevel === 'admin' ? 'bg-primary/5 border-primary/20' : ''}`}
                >
                  <div>
                    <p className="font-medium">Admin Only</p>
                    <p className="text-xs text-gray-500">Only administrators can view this item</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant={selectedItem?.permissionLevel === 'admin' ? 'default' : 'outline'}
                    onClick={() => handlePermissionChange(selectedItem?.id || 0, 'permissionLevel', 'admin')}
                  >
                    {selectedItem?.permissionLevel === 'admin' ? 'Selected' : 'Select'}
                  </Button>
                </div>
                
                <div 
                  className={`p-3 border rounded-md flex justify-between items-center ${selectedItem?.permissionLevel === 'creator' ? 'bg-primary/5 border-primary/20' : ''}`}
                >
                  <div>
                    <p className="font-medium">Creator & Admin</p>
                    <p className="text-xs text-gray-500">Creators and administrators can view this item</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant={selectedItem?.permissionLevel === 'creator' ? 'default' : 'outline'}
                    onClick={() => handlePermissionChange(selectedItem?.id || 0, 'permissionLevel', 'creator')}
                  >
                    {selectedItem?.permissionLevel === 'creator' ? 'Selected' : 'Select'}
                  </Button>
                </div>
                
                <div 
                  className={`p-3 border rounded-md flex justify-between items-center ${selectedItem?.permissionLevel === 'user' ? 'bg-primary/5 border-primary/20' : ''}`}
                >
                  <div>
                    <p className="font-medium">User, Creator & Admin</p>
                    <p className="text-xs text-gray-500">All logged-in users can view this item</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant={selectedItem?.permissionLevel === 'user' ? 'default' : 'outline'}
                    onClick={() => handlePermissionChange(selectedItem?.id || 0, 'permissionLevel', 'user')}
                  >
                    {selectedItem?.permissionLevel === 'user' ? 'Selected' : 'Select'}
                  </Button>
                </div>
                
                <div 
                  className={`p-3 border rounded-md flex justify-between items-center ${selectedItem?.permissionLevel === 'guest' ? 'bg-primary/5 border-primary/20' : ''}`}
                >
                  <div>
                    <p className="font-medium">Everyone (including guests)</p>
                    <p className="text-xs text-gray-500">All users, including non-logged-in visitors can view this item</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant={selectedItem?.permissionLevel === 'guest' ? 'default' : 'outline'}
                    onClick={() => handlePermissionChange(selectedItem?.id || 0, 'permissionLevel', 'guest')}
                  >
                    {selectedItem?.permissionLevel === 'guest' ? 'Selected' : 'Select'}
                  </Button>
                </div>
              </div>
            </div>
            
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md mt-4">
              <p className="text-blue-800 text-sm">
                <strong>Note:</strong> The permission level controls who can see this menu item based on their role in the system. 
                Changes made here will take effect immediately.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <EditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        item={selectedItem}
        onSave={async (data) => {
          try {
            const url = selectedItem ? `/api/admin/menu/${selectedItem.id}` : '/api/admin/menu';
            const method = selectedItem ? 'PUT' : 'POST';
            
            // Prepare the request body with the form data
            // and include the menu type from the currently selected tab
            const body = {
              ...data,
              menuType: selectedMenuType,
              parentId: selectedItem?.parentId || null
            };
            
            const response = await fetch(url, {
              method,
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(body),
            });
            
            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || 'Failed to save menu item');
            }
            
            // Invalidate the query to refresh the data
            queryClient.invalidateQueries(['menu']);
            
            toast({
              description: selectedItem ? "Menu item updated successfully" : "Menu item added successfully",
            });
          } catch (error) {
            console.error('Error saving menu item:', error);
            toast({
              description: `Failed to save menu item: ${error instanceof Error ? error.message : 'Unknown error'}`,
              variant: "destructive"
            });
          }
        }}
      />
    </div>
  );
}