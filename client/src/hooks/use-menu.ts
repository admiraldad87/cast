import { useQuery } from "@tanstack/react-query";
import { useUser } from "./use-user";

export type MenuItem = {
  id: number;
  label: string;
  url: string;
  icon: string | null;
  menuType: "main" | "header" | "admin"; 
  permissionLevel: "guest" | "user" | "creator" | "admin";
  order: number;
  active: boolean;
  parentId: number | null;
  // These fields are used only in the UI, not stored in database
  adminAccess?: boolean;
  creatorAccess?: boolean;
  userAccess?: boolean;
  guestAccess?: boolean;
};

export function useMenu(menuType: "main" | "header" | "admin" = "main") {
  const { user, isLoggedIn } = useUser();
  
  // Create derived values to use in filtering
  const isGuestUser = !isLoggedIn;
  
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
          
          // We don't have a direct isCreator field in the user object
          // Consider checking a different way or treating it as false for now
          const hasCreatorProfile = false; // Simplified for now
          const isAdmin = isLoggedIn && user ? !!user.isAdmin : false;
          
          // Debug info to console
          if (process.env.NODE_ENV !== 'production') {
            console.log(`Menu item "${item.label}" - permission level: ${item.permissionLevel}, user status:`, 
                        { isGuestUser, isLoggedIn, hasCreatorProfile, isAdmin });
          }

          // Permission hierarchy:
          // guest: Everyone can see (even non-logged-in users)
          // user: Only logged-in users can see
          // creator: Only creators and admins can see
          // admin: Only admins can see
          switch (item.permissionLevel) {
            case "guest":
              return true; // Everyone can view these items
            case "user":
              return isLoggedIn; // Must be logged in
            case "creator":
              return hasCreatorProfile || isAdmin; // Must be a creator or admin
            case "admin":
              return isAdmin; // Must be an admin
            default:
              return false;
          }
        })
        .sort((a, b) => a.order - b.order);
    },
  });
}