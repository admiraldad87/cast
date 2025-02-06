import { Link } from "wouter";
import Hero from "@/components/sections/hero";
import Features from "@/components/sections/features";
import Benefits from "@/components/sections/benefits";
import CTA from "@/components/sections/cta";

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="fixed top-0 w-full bg-background/80 backdrop-blur-sm z-50 border-b">
        <nav className="container mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold">CreekCaster</h1>
          <Link href="/main">
            <a className="text-sm font-medium hover:text-primary transition-colors">
              Go to Main
            </a>
          </Link>
        </nav>
      </header>

      <main className="pt-16">
        <Hero />
        <Features />
        <Benefits />
        <CTA />
      </main>

      <footer className="bg-muted py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © 2024 CreekCaster. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
