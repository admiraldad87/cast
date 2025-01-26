import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Home, PlusCircle, User, Users, Settings } from 'lucide-react';
import { useUser } from '@/hooks/use-user';

export default function LeftSidebar() {
  const { user } = useUser();

  return (
    <div className="w-64 bg-white border-r border-border p-4 hidden md:block"> {/*Changed background color to white*/}
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-primary">Creek & River</h1>

        <nav className="space-y-2">
          <Link href="/">
            <Button variant="ghost" className="w-full justify-start border border-orange-200/40 hover:bg-orange-50/40 rounded-xl">
              <Home className="mr-2 h-4 w-4" />
              Home
            </Button>
          </Link>

          <Link href="/creators">
            <Button variant="ghost" className="w-full justify-start border border-orange-200/40 hover:bg-orange-50/40 rounded-xl">
              <Users className="mr-2 h-4 w-4" />
              Creators
            </Button>
          </Link>

          <Link href="/add-cast">
            <Button variant="ghost" className="w-full justify-start border border-orange-200/40 hover:bg-orange-50/40 rounded-xl">
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Cast
            </Button>
          </Link>

          <Link href="/profile">
            <Button variant="ghost" className="w-full justify-start border border-orange-200/40 hover:bg-orange-50/40 rounded-xl">
              <Settings className="mr-2 h-4 w-4" />
              Account Settings
            </Button>
          </Link>

          <Link href="/edit-creator">
            <Button variant="ghost" className="w-full justify-start border border-orange-200/40 hover:bg-orange-50/40 rounded-xl">
              <User className="mr-2 h-4 w-4" />
              Creator Profile
            </Button>
          </Link>
        </nav>
      </div>
    </div>
  );
}