import { Link } from "wouter";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Menu,
  Home,
  PlusCircle,
  User,
  Users,
  Settings,
  LogIn,
} from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useProfile } from "@/hooks/use-profile";

export default function MobileMenu() {
  const { user, isLoading: userLoading } = useUser();
  const { profile, isLoading: profileLoading } = useProfile();
  
  if (userLoading || profileLoading) {
    return null; // Don't render menu while loading
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="mr-4 md:hidden">
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[100vw] sm:w-[400px] border-r">
        <div className="flex flex-col h-full py-6">
          <h2
            style={{ marginBottom: '34px' }}
            className="text-2xl font-bold text-primary mb-6"
          >
            CurrentCasts
          </h2>
          Collect Your Favorite Anglers' Cast's
          <br />
          <nav className="space-y-2">
            <Link href="/">
              <Button variant="ghost" className="w-full justify-start">
                <Home className="mr-2 h-5 w-5" />
                Home
              </Button>
            </Link>

            <Link href="/creators">
              <Button variant="ghost" className="w-full justify-start">
                <Users className="mr-2 h-5 w-5" />
                Creators
              </Button>
            </Link>

            {user ? (
              <>
                <Link href="/add-cast">
                  <Button variant="ghost" className="w-full justify-start">
                    <PlusCircle className="mr-2 h-5 w-5" />
                    Add Cast
                  </Button>
                </Link>

                <Link href="/profile">
                  <Button variant="ghost" className="w-full justify-start">
                    <Settings className="mr-2 h-5 w-5" />
                    Account Settings
                  </Button>
                </Link>

                {!isLoading && (profile !== undefined || user.isAdmin) && (
                  <Link href="/edit-creator">
                    <Button variant="ghost" className="w-full justify-start">
                      <User className="mr-2 h-5 w-5" />
                      Edit Creator Profile
                    </Button>
                  </Link>
                )}

                {user.isAdmin && (
                  <Link href="/admin">
                    <Button variant="ghost" className="w-full justify-start">
                      <Settings className="mr-2 h-5 w-5" />
                      Admin Panel
                    </Button>
                  </Link>
                )}
              </>
            ) : (
              <Link href="/login">
                <Button variant="ghost" className="w-full justify-start">
                  <LogIn className="mr-2 h-5 w-5" />
                  Sign In / Sign Up
                </Button>
              </Link>
            )}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  );
}
