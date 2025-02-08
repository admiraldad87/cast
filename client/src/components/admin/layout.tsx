
import React, { ReactNode, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Users, Film, UserCheck, Home, Menu, Anchor, ChevronDown } from 'lucide-react';
import { cn } from "@/lib/utils";
import { useMenu } from "@/hooks/use-menu";

interface AdminLayoutProps {
  children: ReactNode;
}

interface MenuItemState {
  [key: string]: boolean;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { data: menuItems } = useMenu('admin');
  const pathname = location;
  const [openStates, setOpenStates] = useState<MenuItemState>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const LucideIcons = {Users, Menu, Film, UserCheck, Anchor, ChevronDown};

  const toggleMenu = (itemId: string) => {
    setOpenStates(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  const renderMenuItem = (item: any) => {
    const Icon = (LucideIcons as any)[item.icon];
    
    if (item.parentId === null && menuItems?.some(child => child.parentId === item.id)) {
      const children = menuItems.filter(child => child.parentId === item.id);
      const isOpen = openStates[item.id] || false;
      
      return (
        <div key={item.id} className="space-y-1">
          <Button
            variant="ghost"
            className="w-full justify-between"
            onClick={() => toggleMenu(item.id)}
          >
            <span className="flex items-center">
              {Icon && <Icon className="mr-2 h-4 w-4" />}
              {item.label}
            </span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen ? "rotate-180" : "")} />
          </Button>
          <div className={cn("ml-4 space-y-1 overflow-hidden transition-all", 
            isOpen ? "max-h-screen" : "max-h-0")}>
            {children.map(child => {
              const ChildIcon = (LucideIcons as any)[child.icon];
              return (
                <Link key={child.url} href={child.url}>
                  <Button
                    variant={pathname === child.url ? "secondary" : "ghost"}
                    className="w-full justify-start"
                  >
                    {ChildIcon && <ChildIcon className="mr-2 h-4 w-4" />}
                    {child.label}
                  </Button>
                </Link>
              );
            })}
          </div>
        </div>
      );
    }

    if (!item.parentId) {
      // Get child items for this parent
      const childItems = menuItems?.filter(child => child.parentId === item.id);
      const hasChildren = childItems && childItems.length > 0;
      
      return (
        <div key={item.id}>
          <div className="flex w-full">
            <Link href={item.url} className="flex-1">
              <Button
                variant={pathname === item.url ? "secondary" : "ghost"}
                className="w-full justify-start rounded-r-none"
              >
                {Icon && <Icon className="mr-2 h-4 w-4" />}
                {item.label}
              </Button>
            </Link>
            {hasChildren && (
              <Button
                variant={pathname.startsWith(item.url) ? "secondary" : "ghost"}
                className="px-2 rounded-l-none border-l"
                onClick={() => toggleMenu(item.id.toString())}
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${openStates[item.id.toString()] ? 'rotate-180' : ''}`} />
              </Button>
            )}
          </div>
          {openStates[item.id.toString()] && childItems && (
            <div className="ml-4 mt-1 space-y-1">
              {childItems.map(child => (
                <Link key={child.url} href={child.url}>
                  <Button
                    variant={pathname === child.url ? "secondary" : "ghost"}
                    className="w-full justify-start"
                  >
                    {child.label}
                  </Button>
                </Link>
              ))}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-100/40">
      <div className="h-16 bg-white border-b flex items-center px-6">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <Home className="h-4 w-4" />
            Back to Site
          </Button>
        </Link>
      </div>

      <div className="flex">
        <Button
          variant="ghost"
          size="icon"
          className="fixed left-4 top-20 lg:hidden z-50"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <Menu className="h-6 w-6" />
        </Button>

        <aside className={cn(
          "fixed left-0 w-64 bg-white border-r h-[calc(100vh-4rem)] p-4 overflow-y-auto z-40 transition-transform duration-200 ease-in-out lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <nav className="space-y-2">
            {menuItems?.map(renderMenuItem)}
          </nav>
        </aside>

        <main className="w-full lg:ml-64 flex-1 min-h-[calc(100vh-4rem)] p-6">
          <div className="max-w-[1200px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
