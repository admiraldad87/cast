
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "@/components/ui/use-toast";

interface Menu {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
}

interface MenuItem {
  id: number;
  menuId: number;
  name: string;
  description: string | null;
  url: string;
  order: number;
  active: boolean;
}

export default function MenuManagement() {
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);
  const queryClient = useQueryClient();

  const { data: menus } = useQuery<Menu[]>({
    queryKey: ['menus'],
    queryFn: () => fetch('/api/admin/menus').then(res => res.json())
  });

  const { data: menuItems } = useQuery<MenuItem[]>({
    queryKey: ['menuItems', selectedMenu?.id],
    queryFn: () => selectedMenu ? fetch(`/api/admin/menus/${selectedMenu.id}/items`).then(res => res.json()) : Promise.resolve([]),
    enabled: !!selectedMenu
  });

  const createMenu = useMutation({
    mutationFn: (newMenu: Partial<Menu>) => 
      fetch('/api/admin/menus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMenu)
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menus'] });
      toast({ title: "Menu created successfully" });
    }
  });

  const createMenuItem = useMutation({
    mutationFn: (newItem: Partial<MenuItem>) => 
      fetch(`/api/admin/menus/${selectedMenu?.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menuItems', selectedMenu?.id] });
      toast({ title: "Menu item created successfully" });
    }
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMenu.mutate({
      name: formData.get('name') as string,
      description: formData.get('description') as string,
    });
    e.currentTarget.reset();
  };

  const handleItemSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedMenu) return;
    
    const formData = new FormData(e.currentTarget);
    createMenuItem.mutate({
      menuId: selectedMenu.id,
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      url: formData.get('url') as string,
      order: parseInt(formData.get('order') as string),
    });
    e.currentTarget.reset();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Create Menu</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" />
          </div>
          <Button type="submit">Create Menu</Button>
        </form>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Menus</h2>
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {menus?.map((menu) => (
                <TableRow key={menu.id}>
                  <TableCell>{menu.name}</TableCell>
                  <TableCell>{menu.description}</TableCell>
                  <TableCell>
                    <Button
                      variant={selectedMenu?.id === menu.id ? "secondary" : "ghost"}
                      onClick={() => setSelectedMenu(menu)}
                    >
                      Manage Items
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {selectedMenu && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Menu Items for {selectedMenu.name}</h2>
          <form onSubmit={handleItemSubmit} className="space-y-4">
            <div>
              <Label htmlFor="itemName">Name</Label>
              <Input id="itemName" name="name" required />
            </div>
            <div>
              <Label htmlFor="itemDescription">Description</Label>
              <Input id="itemDescription" name="description" />
            </div>
            <div>
              <Label htmlFor="url">URL</Label>
              <Input id="url" name="url" required />
            </div>
            <div>
              <Label htmlFor="order">Order</Label>
              <Input id="order" name="order" type="number" required />
            </div>
            <Button type="submit">Add Item</Button>
          </form>

          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead>Order</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {menuItems?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>{item.url}</TableCell>
                    <TableCell>{item.order}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
