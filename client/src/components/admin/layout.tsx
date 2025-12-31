import React, { ReactNode, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Shield } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

const QUICK_LINKS = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Users', href: '/admin/users' },
  { label: 'Lures', href: '/admin/lures' },
  { label: 'Database', href: '/admin/database' },
  { label: 'Creeks', href: '/admin/creek-management' },
  { label: 'Theme', href: '/admin/theme' },
  { label: 'Reports', href: '/admin/testing-reports' }
];

export default function AdminLayout({ children, title, description }: AdminLayoutProps) {
  const [location] = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.cancelQueries({ queryKey: ['/api/users/me/balance'] });
    queryClient.cancelQueries({ queryKey: ['/api/bass-coins/transactions'] });
    queryClient.cancelQueries({ queryKey: ['/api/bass-coins/achievements'] });
    queryClient.cancelQueries({ queryKey: ['/api/bass-coins/leaderboard'] });
    queryClient.cancelQueries({ queryKey: ['/api/user/bass-coins'] });
  }, [queryClient]);

  return (
    <div className="min-h-screen bg-slate-50 py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center text-sm font-semibold uppercase tracking-wide text-slate-500">
                <Shield className="mr-2 h-4 w-4 text-slate-400" />
                OurCasts Admin
              </p>
              <h1 className="text-2xl font-semibold text-slate-900">{title ?? 'Control Center'}</h1>
              {description && (
                <p className="text-sm text-slate-600">{description}</p>
              )}
            </div>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Back to Site
              </Link>
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_LINKS.map((link) => {
              const isActive = location === link.href;
              return (
                <Button
                  key={link.href}
                  asChild
                  size="sm"
                  variant={isActive ? 'default' : 'ghost'}
                  className={isActive ? 'shadow-sm' : undefined}
                >
                  <Link href={link.href}>{link.label}</Link>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}