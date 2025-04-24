
import React, { useEffect } from "react";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import * as LucideIcons from "lucide-react";
import { renderIcon, ICON_LIBRARIES } from "@/utils/admin/iconUtils";
import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";

// Icon categories for organization
const ICON_CATEGORIES = {
  "Communication & Messaging": [
    "MessageCircle",
    "MessageSquare",
    "MessagesSquare",
    "Speech",
    "SpeechIcon",
    "MessageCircleQuestion",
    "MessageCircleMore",
    "MessagesSquare",
    "MessageSquarePlus",
    "MessagesSquare",
    "MessageSquareText",
    "MessageSquareWarning",
    "MessageSquareDot",
    "Quote",
    "BellRing",
    "Mail",
    "MailOpen",
    "MailQuestion",
    "MailWarning",
    "Send",
    "Phone",
    "PhoneCall",
    "PhoneIncoming",
    "PhoneOutgoing",
    "Share",
    "Forward",
    "Reply",
  ],
  "Social & Emojis": [
    "SmilePlus",
    "Smile",
    "Laugh",
    "Heart",
    "ThumbsUp",
    "ThumbsDown",
    "Sticker",
    "Party",
    "UserPlus",
    "Users",
    "UserCircle",
    "CircleUser",
    "UserCheck",
    "UserCog",
    "Angry",
    "PartyPopper",
    "Gift",
    "Trophy",
    "Medal",
    "Award",
    "Star",
    "BadgeCheck",
    "Badge",
  ],
  "Water & Fishing": [
    "Fish",
    "Waves",
    "Water",
    "Boat",
    "Anchor",
    "Hook",
    "Swimmer",
    "LifeBouy",
    "Droplet",
    "Shell",
  ],
  "Nature & Outdoors": [
    "Trees",
    "Mountain",
    "Tent",
    "Leaf",
    "Fish",
    "Birds",
    "Flower",
    "PawPrint",
    "SunDim",
    "Sunrise",
    "Sunset",
    "Wind",
    "Waves",
    "Mountain2",
    "CloudRain",
    "CloudSun",
    "Footprints",
    "Camping",
    "Backpack",
  ],
  "Activities": [
    "Map",
    "Navigation",
    "Compass",
    "Globe",
    "MapPin",
    "Route",
    "Binoculars",
    "Boat",
    "Camera",
    "Water",
    "PersonStanding",
    "Bike",
    "Flame",
  ],
  "Weather": [
    "Cloud",
    "Sun",
    "Moon",
    "Umbrella",
    "Wind",
    "CloudRain",
    "CloudSun",
    "CloudFog",
    "Snowflake",
    "ThermometerSun",
  ],
  "Essential": [
    "Info",
    "AlertCircle",
    "Heart",
    "Star",
    "Clock",
    "Calendar",
    "Settings",
    "Share",
    "Search",
    "Link",
  ],
  "Wildlife": [
    "Bird",
    "Bear",
    "Deer",
    "Fish",
    "PawPrint",
    "Bug",
    "Snake",
    "Eagle",
    "Turtle",
  ],
  "Seasonal": [
    "Sun",
    "Snowflake",
    "Cloud",
    "Umbrella",
    "ThermometerSun",
    "Cloudy",
    "CloudRain",
    "CloudSnow",
    "Rainbow",
  ],
} as const;

const formSchema = z.object({
  label: z.string().min(1, "Label is required"),
  url: z.string().min(1, "URL is required"),
  icon: z.string().optional(),
  iconCategory: z.string().optional(),
  iconSlice: z.number().optional(),
  iconSearch: z.string().optional(),
  order: z.number().optional(),
  parentId: z.number().optional().nullable(),
  permissionLevel: z.enum(["guest", "user", "creator", "admin"]).default("admin"),
});

type FormData = z.infer<typeof formSchema>;

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuItem: FormData | null;
  menuType: string;
}

export default function EditModal({
  isOpen,
  onClose,
  menuItem,
  menuType,
}: EditModalProps) {
  const [availableParents, setAvailableParents] = useState<Array<{id: number, label: string}>>([]);
  
  // Fetch available parents for this menu type
  useEffect(() => {
    if (isOpen && menuType) {
      fetch(`/api/admin/menu?type=${menuType}`)
        .then(res => res.json())
        .then(data => {
          // Filter out the current item to prevent self-reference
          const filtered = menuItem && 'id' in menuItem 
            ? data.filter((item: any) => item.id !== menuItem.id)
            : data;
          setAvailableParents(filtered);
        })
        .catch(err => {
          console.error("Error fetching available parents:", err);
        });
    }
  }, [isOpen, menuType, menuItem]);
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: menuItem || {
      label: "",
      url: "",
      icon: "",
      order: undefined,
      permissionLevel: "admin",
      parentId: null,
    },
  });
  
  // Reset form with new values when menuItem changes
  useEffect(() => {
    if (menuItem) {
      form.reset(menuItem);
    }
  }, [menuItem, form]);

  const handleSubmit = async (data: FormData) => {
    try {
      // Extended FormData with id if it exists
      const extendedData = menuItem && 'id' in menuItem ? 
        { ...data, id: menuItem.id, menuType } : 
        { ...data, menuType };
        
      // If we're editing an existing item
      if (menuItem && 'id' in menuItem) {
        const response = await fetch(`/api/admin/menu/${menuItem.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(extendedData),
        });

        if (!response.ok) {
          throw new Error('Failed to update menu item');
        }
      } else {
        // If we're creating a new item
        const response = await fetch('/api/admin/menu', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(extendedData),
        });

        if (!response.ok) {
          throw new Error('Failed to create menu item');
        }
      }
      
      // Refresh page to see updated menu items
      setTimeout(() => {
        window.location.reload();
      }, 500);
      
      onClose();
    } catch (error) {
      console.error('Error saving menu item:', error);
      // You might want to show an error toast here
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] w-[90vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {menuItem ? "Edit Menu Item" : "Add Menu Item"}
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
                    <Input placeholder="https://example.com" {...field} />
                  </FormControl>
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
                      <SelectContent className="h-[500px] max-w-[90vw] sm:w-[500px]">
                        {!form.watch("iconCategory") ? (
                          <ScrollArea className="h-[400px]">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3">
                              {Object.entries(ICON_CATEGORIES).map(
                                ([category, icons]) => {
                                  // Get the first icon from the category to use as a preview
                                  const previewIconName = icons[0];
                                  const PreviewIcon = previewIconName ? 
                                    (LucideIcons as any)[previewIconName] : null;
                                    
                                  return (
                                    <div
                                      key={category}
                                      className="flex flex-col items-center p-4 hover:bg-accent hover:scale-105 transition-all duration-200 rounded-lg cursor-pointer border border-gray-100 shadow-sm"
                                      onClick={() => form.setValue("iconCategory", category)}
                                    >
                                      {PreviewIcon && (
                                        <div className="bg-primary/10 p-4 rounded-full mb-2">
                                          <PreviewIcon className="h-7 w-7 text-primary" />
                                        </div>
                                      )}
                                      <span className="font-medium text-center">{category}</span>
                                      <span className="text-xs text-muted-foreground mt-1 text-center">
                                        {icons.length} icons
                                      </span>
                                    </div>
                                  );
                                }
                              )}
                            </div>
                          </ScrollArea>
                        ) : (
                          <div>
                            <div className="flex items-center justify-between border-b p-3">
                              <button
                                onClick={() =>
                                  form.setValue("iconCategory", "")
                                }
                                className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="m15 18-6-6 6-6"/>
                                </svg>
                                Back to Categories
                              </button>
                              <div className="text-sm font-medium">{form.watch("iconCategory")}</div>
                            </div>
                            
                            <div className="p-3 border-b">
                              <Input 
                                placeholder="Search icons..." 
                                className="w-full"
                                onChange={(e) => {
                                  // When user types in search, store the search term
                                  form.setValue("iconSearch", e.target.value);
                                  // Reset icon slice to show first batch of results
                                  form.setValue("iconSlice", 50);
                                }}
                              />
                            </div>
                            
                            <div className="border-b">
                              <Tabs defaultValue="Lucide" className="w-full">
                                <TabsList className="w-full flex overflow-x-auto">
                                  {Object.keys(ICON_LIBRARIES).map(library => (
                                    <TabsTrigger 
                                      key={library} 
                                      value={library}
                                      className="flex-1"
                                    >
                                      {library}
                                    </TabsTrigger>
                                  ))}
                                </TabsList>
                                
                                {Object.entries(ICON_LIBRARIES).map(([library, icons]) => (
                                  <TabsContent key={library} value={library} className="mt-0">
                                    <ScrollArea className="h-[400px]">
                                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 p-2">
                                        {Object.entries(icons as any)
                                          .filter(([name]) => {
                                            // Filter by category (only for Lucide Icons)
                                            const category = form.watch("iconCategory");
                                            const matchesCategory = !category || 
                                              library !== "Lucide" || 
                                              ICON_CATEGORIES[
                                                category as keyof typeof ICON_CATEGORIES
                                              ].some((icon) => name.includes(icon));
                                            
                                            // Filter by search term if exists
                                            const searchTerm = form.watch("iconSearch")?.toLowerCase();
                                            const matchesSearch = !searchTerm || name.toLowerCase().includes(searchTerm);
                                            
                                            return matchesCategory && matchesSearch;
                                          })
                                          .slice(0, form.watch("iconSlice") || 50)
                                          .map(([iconName, Icon]) => (
                                            <SelectItem
                                              key={`${library}-${iconName}`}
                                              value={library === "Lucide" ? iconName : `${library}-${iconName}`}
                                              className="flex flex-col items-center justify-center p-3 hover:bg-accent hover:scale-105 transition-all duration-200 rounded-lg cursor-pointer border border-gray-100 shadow-sm"
                                            >
                                              <div className="bg-primary/10 p-3 rounded-full mb-1">
                                                {React.createElement(Icon as any, { 
                                                  className: "h-6 w-6 text-primary" 
                                                })}
                                              </div>
                                              <span className="text-xs font-medium mt-1 truncate w-full text-center">
                                                {iconName.length > 20 ? iconName.substring(0, 18) + "..." : iconName}
                                              </span>
                                            </SelectItem>
                                          ))}
                                      </div>
                                      {Object.entries(icons as any).filter(([name]) => {
                                        // Filter by category (only for Lucide Icons)
                                        const category = form.watch("iconCategory");
                                        const matchesCategory = !category || 
                                          library !== "Lucide" || 
                                          ICON_CATEGORIES[
                                            category as keyof typeof ICON_CATEGORIES
                                          ].some((icon) => name.includes(icon));
                                        
                                        // Filter by search term if exists
                                        const searchTerm = form.watch("iconSearch")?.toLowerCase();
                                        const matchesSearch = !searchTerm || name.toLowerCase().includes(searchTerm);
                                        
                                        return matchesCategory && matchesSearch;
                                      }).length > (form.watch("iconSlice") || 50) && (
                                        <div className="flex justify-center p-2 border-t">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                              const currentSlice = form.watch("iconSlice") || 50;
                                              form.setValue("iconSlice", currentSlice + 50);
                                            }}
                                          >
                                            Load More Icons
                                          </Button>
                                        </div>
                                      )}
                                    </ScrollArea>
                                  </TabsContent>
                                ))}
                              </Tabs>
                            </div>
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent Menu Item (Optional)</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(value) => field.onChange(value ? parseInt(value) : null)}
                      value={field.value?.toString() || ""}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="No parent (top-level item)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">No parent (top-level item)</SelectItem>
                        {availableParents.map((parent) => (
                          <SelectItem key={parent.id} value={parent.id.toString()}>
                            {parent.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormDescription>
                    Select a parent item to create a hierarchical menu structure
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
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
              name="permissionLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Permission Level</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || "admin"}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a permission level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin Only</SelectItem>
                        <SelectItem value="creator">Creator & Admin</SelectItem>
                        <SelectItem value="user">User, Creator & Admin</SelectItem>
                        <SelectItem value="guest">Everyone (including guests)</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                  <p className="text-xs text-muted-foreground mt-1">
                    This setting controls who can see this menu item based on their role.
                  </p>
                </FormItem>
              )}
            />
            
            <div className="flex justify-end gap-4">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {menuItem ? "Save Changes" : "Add Item"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
