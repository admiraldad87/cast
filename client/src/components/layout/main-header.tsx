import { Link } from 'wouter';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useUser } from '@/hooks/use-user';
import { useProfile } from '@/hooks/use-profile';
import { Menu } from 'lucide-react';

export default function MainHeader() {
  const { user } = useUser();
  const { profile } = useProfile();

  return (
    <header className="sticky top-0 z-50 w-full border-b shadow-sm bg-white">
      <div className="container flex h-16 items-center px-4">
        {/* Mobile menu button */}
        <Button variant="ghost" size="icon" className="mr-4 md:hidden">
          <Menu className="h-6 w-6" />
        </Button>

        {/* Logo with dynamic sizing */}
        <div className="flex items-center gap-2 mr-4">
          <Link href="/" className="flex items-center transition-transform hover:scale-105">
            <img 
              src="/assets/current-casts-logo.jpg" 
              alt="Current Casts Logo" 
              className="h-8 w-8 sm:h-10 sm:w-10 object-contain"
              loading="eager" // Load logo immediately as it's above the fold
            />
          </Link>
        </div>

        <div className="flex-1" />

        {/* User section */}
        <div className="flex items-center gap-4">
          {profile && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-orange-100/40 rounded-full">
              <span className="text-sm font-medium text-green-700">Creator</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="hidden md:block text-right">
              <p className="text-sm font-medium leading-none">{user?.username}</p>
              {profile && (
                <p className="text-xs text-muted-foreground mt-1">
                  {profile.creator_channel_name}
                </p>
              )}
            </div>
            <Link href="/profile">
              <Avatar className="h-8 w-8 transition-transform hover:scale-105 shadow-md">
                <AvatarImage src={user?.avatarUrl || profile?.avatarUrl} />
                <AvatarFallback className="bg-orange-100/40 text-green-700">
                  {user?.username?.[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}