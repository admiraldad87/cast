import React, { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import * as LucideIcons from 'lucide-react';
import Logo from '@/components/logo';
import * as Fa from 'react-icons/fa';
import * as Bi from 'react-icons/bi';
import * as Md from 'react-icons/md';
import * as Gi from 'react-icons/gi';
import * as Im from 'react-icons/im';
import * as Wi from 'react-icons/wi';
import * as Si from 'react-icons/si';
import * as Fi from 'react-icons/fi';
import * as Hi from 'react-icons/hi';
import * as Ai from 'react-icons/ai';
import * as Bs from 'react-icons/bs';
import * as Ri from 'react-icons/ri';
import * as Ti from 'react-icons/ti';
import * as Go from 'react-icons/go';
import * as Di from 'react-icons/di';
import { cn } from "@/lib/utils";
import { useMenu } from "@/hooks/use-menu";
import { ChevronDown } from "lucide-react";
import { useQueryClient } from '@tanstack/react-query';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

interface MenuItemState {
  [key: string]: boolean;
}

export default function AdminLayout({ children, title, description }: AdminLayoutProps) {
  const [location] = useLocation();
  const { data: menuItems } = useMenu('admin');
  const pathname = location;
  const [openStates, setOpenStates] = useState<MenuItemState>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const queryClient = useQueryClient();

  // Cancel any bass coins related queries in admin area to prevent 404/401 errors
  useEffect(() => {
    queryClient.cancelQueries({ queryKey: ['/api/users/me/balance'] });
    queryClient.cancelQueries({ queryKey: ['/api/bass-coins/transactions'] });
    queryClient.cancelQueries({ queryKey: ['/api/bass-coins/achievements'] });
    queryClient.cancelQueries({ queryKey: ['/api/bass-coins/leaderboard'] });
    queryClient.cancelQueries({ queryKey: ['/api/user/bass-coins'] });
  }, [queryClient]);

  const ICON_FAMILIES = {
    Lucide: LucideIcons,
    FontAwesome: Fa,
    Bootstrap: Bi,
    Material: Md,
    Game: Gi,
    IcoMoon: Im,
    Weather: Wi,
    Simple: Si,
    Feather: Fi,
    Heroicons: Hi,
    Ant: Ai,
    BoxIcons: Bs,
    Remix: Ri,
    TypeIcons: Ti,
    Github: Go,
    Devicons: Di
  };

  const toggleMenu = (itemId: string) => {
    setOpenStates(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  const renderMenuItem = (item: any) => {
    let Icon = null;
    if (item.icon) {
      Icon = (LucideIcons as any)[item.icon];
    }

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
              let ChildIcon = null;
              if (child.icon) {
                const [family, iconName] = (child.icon || '').split('-');
                if (family === 'Lucide') {
                  ChildIcon = (LucideIcons as any)[iconName];
                } else {
                  ChildIcon = (ICON_FAMILIES[family as keyof typeof ICON_FAMILIES] as any)?.[iconName];
                }
              }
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
      return (
        <div key={item.id}>
          <Link href={item.url}>
            <Button
              variant={pathname === item.url ? "secondary" : "ghost"}
              className="w-full justify-start"
            >
              {Icon && <Icon className="mr-2 h-4 w-4" />}
              {item.label}
            </Button>
          </Link>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-gray-100/40 min-h-screen">
      <div className="lg:hidden fixed top-2 right-2 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="bg-white shadow-sm h-8 w-8 p-0"
        >
          {mobileMenuOpen ? (
            <LucideIcons.X className="h-4 w-4" />
          ) : (
            <LucideIcons.Menu className="h-4 w-4" />
          )}
        </Button>
      </div>
      <div className="flex flex-col lg:flex-row">
        <aside className={cn(
          "fixed left-0 w-64 border-r border-sidebar-border h-screen p-4 overflow-y-auto z-40 transition-transform duration-200 ease-in-out lg:translate-x-0 bg-sidebar text-sidebar-foreground",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="mb-6 flex flex-col gap-4">
            <div className="flex justify-center py-2">
              <Logo size="medium" asLink={false} />
            </div>
            <Link href="/">
              <Button variant="outline" className="w-full bg-[#D6814C]/20 hover:bg-[#D6814C]/30 border-[#D6814C]/30">
                <LucideIcons.ArrowLeft className="mr-2 h-4 w-4" />
                Back to Site
              </Button>
            </Link>
          </div>
          <nav className="space-y-2">
            {menuItems?.map(renderMenuItem)}
          </nav>
        </aside>

        {/* Overlay */}
        {mobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/20 z-30 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        <main className="w-full lg:ml-64">
          <div className="px-3 sm:px-4 md:px-6 lg:px-8 pt-12 sm:pt-10 lg:pt-4 pb-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}