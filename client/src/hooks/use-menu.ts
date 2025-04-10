import { useQuery } from "@tanstack/react-query";
import { useUser } from "./use-user";

export type MenuItem = {
  id: number;
  label: string;
  url: string;
  icon: string | null;
  menuType: "main" | "header" | "admin"; // Added 'admin' menu type
  permissionLevel: "guest" | "user" | "creator" | "admin";
  order: number;
  active: boolean;
  parentId: number | null;
  // Add access properties for permissions dialog
  adminAccess?: boolean;
  creatorAccess?: boolean;
  userAccess?: boolean;
  guestAccess?: boolean;
};

export function useMenu(menuType: "main" | "header" | "admin" = "main") { // Added 'admin' to menuType
  const { user } = useUser();

  return useQuery<MenuItem[]>({
    queryKey: ["/api/menu", menuType],
    queryFn: async () => {
      const response = await fetch(`/api/menu?type=${menuType}`);
      if (!response.ok) throw new Error("Failed to fetch menu items");
      return response.json();
    },
    select: (items) => {
      // Filter based on user's permission level
      return items
        .filter((item) => {
          if (!item.active) return false;

          const isGuest = !user || user.id === -1;
          const isLoggedIn = !!user && user.id !== -1;
          // Check for creator status - this might need to be determined differently
          const isCreator = isLoggedIn && (user.creatorId !== undefined || false);
          const isAdmin = isLoggedIn && (user.isAdmin === true);

          console.log(`Menu item "${item.label}" - permission level: ${item.permissionLevel}, user status:`, 
                      { isGuest, isLoggedIn, isCreator, isAdmin });

          switch (item.permissionLevel) {
            case "guest":
              return true; // Everyone can see items with guest permission
            case "user":
              return isLoggedIn; // Any logged-in user can see user-level items
            case "creator":
              return isCreator || isAdmin; // Creators and admins can see creator-level items
            case "admin":
              return isAdmin; // Only admins can see admin-level items
            default:
              return false;
          }
        })
        .sort((a, b) => a.order - b.order);
    },
  });
}