import { useQuery } from "@tanstack/react-query";
import { useUser } from "./use-user";
import { useProfile } from "./use-profile";

export type MenuItem = {
  id: number;
  label: string;
  url: string;
  icon: string | null;
  menuType: "main" | "header" | "admin" | "mobile"; 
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

export function useMenu(menuType: "main" | "header" | "admin" | "mobile" = "main") {
  const { user, isLoggedIn } = useUser();
  const { profile } = useProfile();
  
  // Create derived values to use in filtering
  const isGuestUser = !isLoggedIn;
  const hasCreatorProfile = !!profile;
  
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
          
          // For guest users and permissions, we need very explicit checking
          const isAdmin = isLoggedIn && user ? !!user.isAdmin : false;
          
          // Special handling for My Casts menu item
          if (item.label === "My Casts" && !hasCreatorProfile && !isAdmin) {
            return false; // Hide "My Casts" if user doesn't have a creator profile
          }
          
          // Special handling for guest permissions - ensures they're visible to everyone
          if (item.permissionLevel === "guest") {
            return true; // Allow guest items to be visible to everyone without further checks
          }
          
          // Debug info to console
          if (process.env.NODE_ENV !== 'production') {
            console.log(`Menu item "${item.label}" - permission level: ${item.permissionLevel}, user status:`, 
                        { isGuestUser, isLoggedIn, hasCreatorProfile, isAdmin });
          }

          // Permission hierarchy for non-guest items:
          // user: Only logged-in users can see
          // creator: Only creators and admins can see
          // admin: Only admins can see
          switch (item.permissionLevel) {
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