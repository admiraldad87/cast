import { useMenu } from "@/hooks/use-menu";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import * as LucideIcons from 'lucide-react';

export default function LeftSidebar() {
  const { data: menuItems } = useMenu("main");
if (!menuItems) return null;

  if (!menuItems) return null;

  return (
    <div className="w-[243px] bg-white p-4 hidden md:block">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-primary">Creek & River</h1>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon ? (LucideIcons as any)[item.icon] : null;

            return (
              <Link key={`${item.url}-${item.id}`} href={item.url}>
                <Button
                  variant="ghost"
                  className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                >
                  {Icon && <Icon className="mr-2 h-4 w-4" />}
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}