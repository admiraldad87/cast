import { useMenu, MenuItem } from "@/hooks/use-menu";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import * as LucideIcons from 'lucide-react';
import { Compass, User, Users, BookOpen } from 'lucide-react';
import { useState, useEffect } from "react";
import { Separator } from "@/components/ui/separator";

// Define the sidebar categories
const CATEGORIES = {
  DISCOVERY: 'Discovery',
  PERSONAL: 'Personal',
  COMMUNITY: 'Community',
  RESOURCES: 'Resources'
};

// Map category names to icons
const CATEGORY_ICONS = {
  [CATEGORIES.DISCOVERY]: Compass,
  [CATEGORIES.PERSONAL]: User,
  [CATEGORIES.COMMUNITY]: Users,
  [CATEGORIES.RESOURCES]: BookOpen
};

export default function LeftSidebar() {
  const { data: menuItems, isLoading } = useMenu('main');
  
  // Define expanded categories state with proper typing
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(
    Object.values(CATEGORIES).reduce((acc, category) => ({ ...acc, [category]: true }), {} as Record<string, boolean>)
  );

  // State to hold categorized menu items from database
  const [categorizedItems, setCategorizedItems] = useState<Record<string, MenuItem[]>>({
    [CATEGORIES.DISCOVERY]: [],
    [CATEGORIES.PERSONAL]: [],
    [CATEGORIES.COMMUNITY]: [],
    [CATEGORIES.RESOURCES]: []
  });

  // Process menu items from database and organize them into categories
  useEffect(() => {
    if (!menuItems) return;

    // Group items by their parent (category)
    const groupedItems: Record<string | number, MenuItem[]> = {};
    const categoryItems: MenuItem[] = [];
    const otherItems: MenuItem[] = [];

    // First, identify category items and other items
    menuItems.forEach(item => {
      if (!item.parentId) {
        // This is a top-level item (likely a category)
        if (Object.values(CATEGORIES).includes(item.label)) {
          categoryItems.push(item);
        } else {
          otherItems.push(item);
        }
      }
    });

    // Group child items by their parent ID
    menuItems.forEach(item => {
      if (item.parentId) {
        if (!groupedItems[item.parentId]) {
          groupedItems[item.parentId] = [];
        }
        groupedItems[item.parentId].push(item);
      }
    });

    // Map categories to their children
    const result: Record<string, MenuItem[]> = {};
    categoryItems.forEach(category => {
      // Get the children for this category
      const children = groupedItems[category.id] || [];
      result[category.label] = children;
    });

    // Add any missing categories with empty arrays
    Object.values(CATEGORIES).forEach(category => {
      if (!result[category]) {
        result[category] = [];
      }
    });

    // If we found matching categories, update state
    if (Object.keys(result).length > 0) {
      setCategorizedItems(result);
    }
  }, [menuItems]);

  // Toggle a category's expanded state
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  // Get the appropriate icon component
  const getIcon = (iconName: string | null) => {
    if (!iconName) return null;
    return (LucideIcons as any)[iconName] || null;
  };

  if (isLoading) {
    return (
      <div className="w-[243px] bg-white p-4 hidden md:block">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-gray-200 rounded w-3/4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                <div className="space-y-1">
                  {[1, 2, 3].map(j => (
                    <div key={j} className="h-3 bg-gray-200 rounded w-full"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[220px] bg-white p-3 hidden md:block">
      <div className="space-y-4">

        <nav className="space-y-4">
          {Object.entries(categorizedItems).map(([category, items]) => {
            // Skip categories with no items unless they're one of our predefined ones
            if (items.length === 0 && !CATEGORIES[category as keyof typeof CATEGORIES]) {
              return null;
            }

            const CategoryIcon = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS];
            const isExpanded = expandedCategories[category] || false;

            return (
              <div key={category} className="space-y-1">
                {/* Category heading */}
                <div 
                  className="flex items-center justify-between cursor-pointer px-2 py-1 hover:bg-orange-50/20 rounded"
                  onClick={() => toggleCategory(category)}
                >
                  <div className="flex items-center">
                    {CategoryIcon && <CategoryIcon className="h-4 w-4 mr-2 text-primary" />}
                    <span className="font-medium text-sm">{category}</span>
                  </div>
                  {isExpanded ? (
                    <LucideIcons.ChevronDown className="h-3 w-3 text-muted-foreground" />
                  ) : (
                    <LucideIcons.ChevronRight className="h-3 w-3 text-muted-foreground" />
                  )}
                </div>

                {/* Category items with reduced left padding */}
                {isExpanded && (
                  <div className="pl-3 space-y-1">
                    {items.map((item) => {
                      const Icon = item.icon ? getIcon(item.icon) : null;
                      
                      return (
                        <Link key={`${category}-${item.id}`} href={item.url}>
                          <Button
                            variant="ghost"
                            className="w-full justify-start hover:bg-orange-50/40 rounded-xl h-8 text-sm px-2"
                          >
                            {Icon && <Icon className="mr-1.5 h-4 w-4 flex-shrink-0" />}
                            <span className="truncate">{item.label}</span>
                          </Button>
                        </Link>
                      );
                    })}
                  </div>
                )}
                
                <Separator className="my-1" />
              </div>
            );
          })}
        </nav>
      </div>
    </div>
  );
}