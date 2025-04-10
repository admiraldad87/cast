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

          switch (item.permissionLevel) {
            case "guest":
              return true;
            case "user":
              return !!user;
            case "creator":
              return !!user?.isCreator;
            case "admin":
              return !!user?.isAdmin;
            default:
              return false;
          }
        })
        .sort((a, b) => a.order - b.order);
    },
  });
}