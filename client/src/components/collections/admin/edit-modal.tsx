import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import * as LucideIcons from "lucide-react";
import { renderIcon } from "@/utils/admin/iconUtils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";

// Icon categories for organization
const ICON_CATEGORIES = {
  "Essential": [
    "Home",
    "Settings",
    "User",
    "Users",
    "UserPlus",
    "Menu",
    "Search",
    "Bell",
    "Mail",
    "Info",
    "HelpCircle",
  ],
  "Navigation": [
    "ArrowLeft",
    "ArrowRight",
    "ChevronLeft",
    "ChevronRight",
    "ChevronDown",
    "ChevronUp",
    "Menu",
    "MoreHorizontal",
    "MoreVertical",
  ],
  "Actions": [
    "Plus",
    "Minus",
    "Edit",
    "Trash",
    "Save",
    "Download",
    "Upload",
    "Share",
    "Link",
    "Copy",
  ],
  "Media": [
    "Image",
    "Video",
    "Music",
    "Play",
    "Pause",
    "Camera",
    "Mic",
    "Speaker",
    "Volume",
  ],
} as const;

const formSchema = z.object({
  label: z.string().min(1, "Label is required"),
  url: z.string().min(1, "URL is required"),
  icon: z.string().optional(),
  iconCategory: z.string().optional(),
  menuType: z.enum(["main", "header", "admin"]).default("main"),
  permissionLevel: z.enum(["guest", "user", "creator", "admin"]).default("guest"),
  order: z.number().optional(),
  parentId: z.number().nullable().optional(),
  active: z.boolean().default(true),
});

type FormData = z.infer<typeof formSchema>;

interface MenuItem {
  id: number;
  label: string;
  url: string;
  icon?: string | null;
  menuType: "main" | "header" | "admin";
  permissionLevel: "guest" | "user" | "creator" | "admin";
  order?: number;
  parentId?: number | null;
  active: boolean;
}

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: MenuItem | null;
  onSave: (data: FormData) => void;
}

export default function EditModal({
  isOpen,
  onClose,
  item,
  onSave,
}: EditModalProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: item || {
      label: "",
      url: "",
      icon: "",
      menuType: "main",
      permissionLevel: "guest",
      order: 0,
      parentId: null,
      active: true,
    },
  });

  // Fetch existing menu items for parent selection
  const { data: menuItems } = useQuery<MenuItem[]>({
    queryKey: ['/api/admin/menu-items'],
    select: (data) => {
      // Filter out the current item and its children to prevent circular references
      const filterMenuItems = (items: MenuItem[], currentId: number | null = null): MenuItem[] => {
        return items.filter(item => {
          if (currentId === null) return item.parentId === null;
          return item.parentId === currentId && item.id !== (item?.id || -1);
        });
      };

      return filterMenuItems(data, item?.id);
    }
  });

  const handleSubmit = (data: FormData) => {
    onSave(data);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {item ? "Edit Menu Item" : "Add Menu Item"}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label</FormLabel>
                  <FormControl>
                    <Input placeholder="Menu item label" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL</FormLabel>
                  <FormControl>
                    <Input placeholder="/path/to/page" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="menuType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Menu Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select menu type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="main">Main Menu</SelectItem>
                        <SelectItem value="header">Header Menu</SelectItem>
                        <SelectItem value="admin">Admin Menu</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="permissionLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Required Permission</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select permission level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="guest">Guest</SelectItem>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="creator">Creator</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent Menu Item</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value ? parseInt(value) : null)}
                    value={field.value?.toString() || ""}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a parent menu item (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None (Top Level)</SelectItem>
                      {menuItems?.map((menuItem) => (
                        <SelectItem 
                          key={menuItem.id} 
                          value={menuItem.id.toString()}
                        >
                          {menuItem.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Icon</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || ""}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {field.value ? (
                            <div className="flex items-center gap-2">
                              {renderIcon(field.value)}{" "}
                              <span>{field.value}</span>
                            </div>
                          ) : (
                            "Select an icon"
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="h-[500px]">
                        {!form.watch("iconCategory") ? (
                          <ScrollArea className="h-[400px]">
                            {Object.entries(ICON_CATEGORIES).map(
                              ([category]) => (
                                <div
                                  key={category}
                                  className="flex items-center p-2 hover:bg-accent rounded-md cursor-pointer"
                                  onClick={() =>
                                    form.setValue("iconCategory", category)
                                  }
                                >
                                  {category}
                                </div>
                              )
                            )}
                          </ScrollArea>
                        ) : (
                          <div>
                            <div className="flex items-center border-b p-2">
                              <button
                                onClick={() =>
                                  form.setValue("iconCategory", "")
                                }
                                className="text-sm text-muted-foreground hover:text-primary"
                              >
                                ← Back to Categories
                              </button>
                            </div>
                            <ScrollArea className="h-[400px]">
                              <div className="grid grid-cols-4 gap-2 p-2">
                                {ICON_CATEGORIES[
                                  form.watch("iconCategory") as keyof typeof ICON_CATEGORIES
                                ]?.map((iconName) => (
                                  <SelectItem
                                    key={iconName}
                                    value={iconName}
                                    className="flex flex-col items-center justify-center p-2 hover:bg-accent rounded-md cursor-pointer"
                                  >
                                    {renderIcon(iconName)}
                                    <span className="text-xs mt-1 truncate w-full text-center">
                                      {iconName}
                                    </span>
                                  </SelectItem>
                                ))}
                              </div>
                            </ScrollArea>
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="order"
                render={({ field: { value, onChange, ...field } }) => (
                  <FormItem>
                    <FormLabel>Order</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                        value={value || ""}
                        onChange={(event) => onChange(Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-4">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {item ? "Save Changes" : "Add Item"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}