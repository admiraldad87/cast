import { useMenu } from "@/hooks/use-menu";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import * as LucideIcons from 'lucide-react';
import { Compass, User, Users, BookOpen } from 'lucide-react';
import { useState } from "react";
import { Separator } from "@/components/ui/separator";

// Define the sidebar categories
const CATEGORIES = {
  DISCOVERY: 'Discovery',
  PERSONAL: 'Personal',
  COMMUNITY: 'Community',
  RESOURCES: 'Resources'
};

// Define the menu item type for type safety
type MenuItem = {
  label: string;
  url: string;
  icon: string;
};

// Define menu items for each category
const MENU_STRUCTURE: Record<string, MenuItem[]> = {
  [CATEGORIES.DISCOVERY]: [
    { label: 'Popular Creeks', url: '/popular-creeks', icon: 'Droplets' },
    { label: 'Featured Casts', url: '/featured-casts', icon: 'Video' },
    { label: 'Trending Locations', url: '/trending-locations', icon: 'MapPin' },
    { label: 'Community Collections', url: '/collections', icon: 'FolderHeart' },
    { label: 'Creator Spotlights', url: '/creators', icon: 'Spotlight' }
  ],
  [CATEGORIES.PERSONAL]: [
    { label: 'My Favorite Creeks', url: '/favorites', icon: 'Heart' },
    { label: 'My Collections', url: '/my-collections', icon: 'Layers' },
    { label: 'My Casts', url: '/my-casts', icon: 'Film' },
    { label: 'Saved Locations', url: '/saved-locations', icon: 'Bookmark' },
    { label: 'Bass Coins Balance', url: '/bass-coins', icon: 'Coins' }
  ],
  [CATEGORIES.COMMUNITY]: [
    { label: 'Creators to Follow', url: '/creators-to-follow', icon: 'UserPlus' },
    { label: 'Recent Activity', url: '/activity', icon: 'Activity' },
    { label: 'Leaderboards', url: '/leaderboards', icon: 'BarChart2' },
    { label: 'Events & Meetups', url: '/events', icon: 'Calendar' },
    { label: 'Community Guidelines', url: '/guidelines', icon: 'FileText' }
  ],
  [CATEGORIES.RESOURCES]: [
    { label: 'Weather Updates', url: '/weather', icon: 'Cloud' },
    { label: 'Creek Conditions', url: '/conditions', icon: 'Waves' },
    { label: 'Fishing Tips', url: '/fishing-tips', icon: 'Fish' },
    { label: 'Conservation News', url: '/conservation', icon: 'Leaf' },
    { label: 'Help & Support', url: '/help', icon: 'HelpCircle' }
  ]
};

// Map category names to icons
const CATEGORY_ICONS = {
  [CATEGORIES.DISCOVERY]: Compass,
  [CATEGORIES.PERSONAL]: User,
  [CATEGORIES.COMMUNITY]: Users,
  [CATEGORIES.RESOURCES]: BookOpen
};

export default function LeftSidebar() {
  const { data: menuItems } = useMenu('main');
  
  // Define expanded categories state with proper typing
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(
    Object.values(CATEGORIES).reduce((acc, category) => ({ ...acc, [category]: true }), {} as Record<string, boolean>)
  );

  // Toggle a category's expanded state
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  // Get the appropriate icon component
  const getIcon = (iconName: string) => {
    return (LucideIcons as any)[iconName] || null;
  };

  return (
    <div className="w-[243px] bg-white p-4 hidden md:block">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-primary">Creek & River</h1>

        <nav className="space-y-4">
          {Object.entries(MENU_STRUCTURE).map(([category, items]) => {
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
                    <CategoryIcon className="h-4 w-4 mr-2 text-primary" />
                    <span className="font-medium text-sm">{category}</span>
                  </div>
                  {isExpanded ? (
                    <LucideIcons.ChevronDown className="h-3 w-3 text-muted-foreground" />
                  ) : (
                    <LucideIcons.ChevronRight className="h-3 w-3 text-muted-foreground" />
                  )}
                </div>

                {/* Category items */}
                {isExpanded && (
                  <div className="pl-6 space-y-1">
                    {items.map((item) => {
                      const Icon = item.icon ? getIcon(item.icon) : null;
                      
                      return (
                        <Link key={`${category}-${item.url}`} href={item.url}>
                          <Button
                            variant="ghost"
                            className="w-full justify-start hover:bg-orange-50/40 rounded-xl h-8 text-sm"
                          >
                            {Icon && <Icon className="mr-2 h-4 w-4" />}
                            {item.label}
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