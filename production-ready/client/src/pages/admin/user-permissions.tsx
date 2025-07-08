
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search } from "lucide-react";

export default function UserPermissions() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['users', searchQuery],
    queryFn: async () => {
      const response = await fetch(`/api/admin/users?search=${searchQuery}`);
      if (!response.ok) throw new Error('Failed to fetch users');
      return response.json();
    },
    enabled: searchQuery.length > 2
  });

  const { data: permissions } = useQuery({
    queryKey: ['individual-permissions', selectedUserId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/user-permissions/${selectedUserId}`);
      if (!response.ok) throw new Error('Failed to fetch permissions');
      return response.json();
    },
    enabled: !!selectedUserId
  });

  const updatePermissionMutation = useMutation({
    mutationFn: async ({ userId, permissionId, granted }: { userId: number, permissionId: number, granted: boolean }) => {
      const response = await fetch(`/api/admin/user-permissions/${userId}/${permissionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ granted })
      });
      if (!response.ok) throw new Error('Failed to update permission');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['individual-permissions', selectedUserId] });
      toast({
        title: "Success",
        description: "Permission updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>User Permissions Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>

            {usersLoading ? (
              <div>Loading users...</div>
            ) : users?.users?.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.users.map((user: any) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.username}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          onClick={() => setSelectedUserId(user.id)}
                        >
                          Manage Permissions
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : searchQuery.length > 2 ? (
              <div>No users found</div>
            ) : null}

            {selectedUserId && permissions && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Permission Matrix</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Permission</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Access</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {permissions.map((permission: any) => (
                        <TableRow key={permission.id}>
                          <TableCell>{permission.name}</TableCell>
                          <TableCell>{permission.type}</TableCell>
                          <TableCell className="text-right">
                            <Switch
                              checked={permission.granted}
                              onCheckedChange={(checked) =>
                                updatePermissionMutation.mutate({
                                  userId: selectedUserId,
                                  permissionId: permission.id,
                                  granted: checked
                                })
                              }
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
