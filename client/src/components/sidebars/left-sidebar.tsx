import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, PlusCircle, User, Users, Settings, LogIn } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useProfile } from "@/hooks/use-profile";

export default function LeftSidebar() {
  const { user } = useUser();
  const { profile, isLoading } = useProfile();

  console.log("User data:", user);
  console.log("Profile data:", profile);
  console.log("Is loading:", isLoading);

  return (
    <div className="w-64 bg-white border-r border-border p-4 hidden md:block">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-primary">Creek & River</h1>

        <nav className="space-y-2">
          <Link href="/">
            <Button
              variant="ghost"
              className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
            >
              <Home className="mr-2 h-4 w-4" />
              Home
            </Button>
          </Link>

          <Link href="/creators">
            <Button
              variant="ghost"
              className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
            >
              <Users className="mr-2 h-4 w-4" />
              Creators
            </Button>
          </Link>

          {user ? (
            <>
              <Link href="/add-cast">
                <Button
                  variant="ghost"
                  className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Cast
                </Button>
              </Link>

              <Link href="/profile">
                <Button
                  variant="ghost"
                  className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Account Settings
                </Button>
              </Link>
              {console.log("Profile data:", profile)}
              <div>Owner ID: {profile?.owner_id || "Not available"}</div>
              {user && profile?.owner_id === user.id && (
                <Link href="/edit-creator">
                  <Button
                    variant="ghost"
                    className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                  >
                    <User className="mr-2 h-4 w-4" />
                    Edit Creator Profile
                  </Button>
                </Link>
              )}
            </>
          ) : (
            <Link href="/login">
              <Button
                variant="ghost"
                className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
              >
                <LogIn className="mr-2 h-4 w-4" />
                Sign In / Sign Up
              </Button>
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
