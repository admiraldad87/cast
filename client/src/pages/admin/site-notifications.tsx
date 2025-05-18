import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Trash, Edit, Plus } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { SiteNotification } from "@/contexts/site-notifications-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const formatDate = (dateString: string) => {
  try {
    return format(new Date(dateString), "MMM d, yyyy h:mm a");
  } catch (error) {
    return "Invalid date";
  }
};

interface NotificationFormData {
  id?: number;
  message: string;
  bgColor: string;
  priority: number;
  active: boolean;
  expiresIn: number;
}

const initialFormData: NotificationFormData = {
  message: "",
  bgColor: "#FFF9C4", // Light yellow default
  priority: 0,
  active: true,
  expiresIn: 24, // Default to 24 hours
};

export default function SiteNotificationsAdmin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<NotificationFormData>(initialFormData);
  const [isEditing, setIsEditing] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tabValue, setTabValue] = useState("active");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch all notifications for admin
  const { data: notifications = [], isLoading } = useQuery<SiteNotification[]>({
    queryKey: ['/api/admin/site-notifications'],
  });

  // Filter notifications based on active status
  const activeNotifications = notifications.filter(notification => notification.active);
  const inactiveNotifications = notifications.filter(notification => !notification.active);

  // Create notification mutation
  const createMutation = useMutation({
    mutationFn: async (data: NotificationFormData) => {
      const response = await apiRequest('/api/admin/site-notifications', {
        method: 'POST',
        data,
      });
      if (!response) {
        throw new Error('No response received from server');
      }
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Notification created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-notifications'] });
      setFormData(initialFormData);
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      console.error('Failed to create notification:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create notification. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update notification mutation
  const updateMutation = useMutation({
    mutationFn: async (data: NotificationFormData) => {
      if (!data.id) throw new Error("Notification ID is required for update");
      return apiRequest(`/api/admin/site-notifications/${data.id}`, {
        method: 'PUT',
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Notification updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-notifications'] });
      setFormData(initialFormData);
      setIsEditing(false);
      setIsDialogOpen(false);
    },
    onError: (error) => {
      console.error('Failed to update notification:', error);
      toast({
        title: "Error",
        description: "Failed to update notification. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete notification mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/admin/site-notifications/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Notification deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-notifications'] });
      setDeleteId(null);
      setIsDeleteDialogOpen(false);
    },
    onError: (error) => {
      console.error('Failed to delete notification:', error);
      toast({
        title: "Error",
        description: "Failed to delete notification. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && formData.id) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (notification: SiteNotification) => {
    setFormData({
      id: notification.id,
      message: notification.message,
      bgColor: notification.bgColor,
      priority: notification.priority,
      active: notification.active,
      expiresIn: notification.expiresIn,
    });
    setIsEditing(true);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    setDeleteId(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteMutation.mutate(deleteId);
    }
  };

  const handleCreateNew = () => {
    setFormData(initialFormData);
    setIsEditing(false);
    setIsDialogOpen(true);
  };

  // Determine which list of notifications to show based on tab
  const displayedNotifications = tabValue === "active" ? activeNotifications : inactiveNotifications;

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Site Notifications</h1>
        <Button onClick={handleCreateNew}>
          <Plus className="mr-2 h-4 w-4" /> New Notification
        </Button>
      </div>

      <Tabs value={tabValue} onValueChange={setTabValue} className="mb-6">
        <TabsList>
          <TabsTrigger value="active">
            Active <Badge className="ml-2">{activeNotifications.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="inactive">
            Inactive <Badge className="ml-2">{inactiveNotifications.length}</Badge>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div>Loading notifications...</div>
      ) : displayedNotifications.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500">No {tabValue} notifications found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {displayedNotifications.map((notification) => (
            <Card key={notification.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>Priority: {notification.priority}</CardTitle>
                    <CardDescription>
                      Created: {formatDate(notification.createdAt)}
                    </CardDescription>
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(notification)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(notification.id)}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div 
                  className="p-3 rounded mb-4" 
                  style={{ backgroundColor: notification.bgColor || "#FFF9C4" }}
                >
                  <p>{notification.message}</p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Status:</span>{" "}
                    <Badge variant={notification.active ? "default" : "secondary"}>
                      {notification.active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div>
                    <span className="font-medium">Background:</span>{" "}
                    <code className="text-xs bg-gray-100 p-1 rounded">{notification.bgColor}</code>
                  </div>
                  <div>
                    <span className="font-medium">Expires in:</span>{" "}
                    {notification.expiresIn} hours
                  </div>
                  <div>
                    <span className="font-medium">Expiration:</span>{" "}
                    {formatDate(notification.endDate)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Notification" : "Create New Notification"}</DialogTitle>
            <DialogDescription>
              {isEditing 
                ? "Update the notification details below."
                : "Add a new site notification that will be displayed to users."
              }
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Enter notification message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="bgColor">Background Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="bgColor"
                    type="text"
                    placeholder="#FFF9C4"
                    value={formData.bgColor}
                    onChange={(e) => setFormData({ ...formData, bgColor: e.target.value })}
                  />
                  <input
                    type="color"
                    value={formData.bgColor}
                    onChange={(e) => setFormData({ ...formData, bgColor: e.target.value })}
                    className="w-12 h-10 p-0 border rounded"
                  />
                </div>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="priority">Priority</Label>
                <Input
                  id="priority"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.priority.toString()}
                  onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-gray-500">Higher numbers display first (0-100)</p>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="expiresIn">Expires In</Label>
                <Select 
                  value={formData.expiresIn.toString()} 
                  onValueChange={(val) => setFormData({ ...formData, expiresIn: parseInt(val) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select expiration time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">6 hours</SelectItem>
                    <SelectItem value="12">12 hours</SelectItem>
                    <SelectItem value="24">24 hours</SelectItem>
                    <SelectItem value="48">48 hours</SelectItem>
                    <SelectItem value="72">72 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="active"
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                />
                <Label htmlFor="active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {createMutation.isPending || updateMutation.isPending 
                  ? "Saving..." 
                  : isEditing ? "Update" : "Create"
                }
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this notification? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}