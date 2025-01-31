import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Users, LogIn } from "lucide-react";
import { useUser } from "@/hooks/use-user";

export default function LeftSidebar() {
  const { user } = useUser();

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

          {!user && (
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