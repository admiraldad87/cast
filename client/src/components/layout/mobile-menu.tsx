
import { Link } from "wouter";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, Home, PlusCircle, User, Users, Settings, LogIn } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useProfile } from "@/hooks/use-profile";

export default function MobileMenu() {
  const { user } = useUser();
  const { profile, isLoading } = useProfile();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <div className="space-y-4 py-4">
          <h2 className="text-2xl font-bold text-primary">Creek & River</h2>
          <nav className="flex flex-col space-y-2">
            <Link href="/">
              <Button variant="ghost" className="w-full justify-start">
                <Home className="mr-2 h-4 w-4" />
                Home
              </Button>
            </Link>

            <Link href="/creators">
              <Button variant="ghost" className="w-full justify-start">
                <Users className="mr-2 h-4 w-4" />
                Creators
              </Button>
            </Link>

            {user ? (
              <>
                <Link href="/add-cast">
                  <Button variant="ghost" className="w-full justify-start">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Cast
                  </Button>
                </Link>

                <Link href="/profile">
                  <Button variant="ghost" className="w-full justify-start">
                    <Settings className="mr-2 h-4 w-4" />
                    Account Settings
                  </Button>
                </Link>

                {(!isLoading && (profile !== undefined || user.isAdmin)) && (
                  <Link href="/edit-creator">
                    <Button variant="ghost" className="w-full justify-start">
                      <User className="mr-2 h-4 w-4" />
                      Edit Creator Profile
                    </Button>
                  </Link>
                )}

                {user.isAdmin && (
                  <Link href="/admin">
                    <Button variant="ghost" className="w-full justify-start">
                      <Settings className="mr-2 h-4 w-4" />
                      Admin Panel
                    </Button>
                  </Link>
                )}
              </>
            ) : (
              <Link href="/login">
                <Button variant="ghost" className="w-full justify-start">
                  <LogIn className="mr-2 h-4 w-4" />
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
