import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PageRenderer } from "@/components/cms/PageRenderer";
import { Block } from "@/components/cms/types";
import { Loader2 } from "lucide-react";

interface CMSPage {
  id: number;
  title: string;
  slug: string;
  blocks: Block[];
  status: "draft" | "published" | "archived";
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  expiresAt: string | null;
  metadata: {
    description: string;
    keywords: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

export default function CMSPageView() {
  const [, setLocation] = useLocation();
  const [slug, setSlug] = useState<string | null>(null);

  // Extract the slug from the URL
  useEffect(() => {
    const pathname = window.location.pathname;
    const match = pathname.match(/^\/p\/(.+)$/);
    if (match && match[1]) {
      setSlug(match[1]);
    } else {
      // If no slug is found, redirect to home
      setLocation("/");
    }
  }, [setLocation]);

  const { data: page, isLoading, error } = useQuery<CMSPage>({
    queryKey: ["/api/cms/pages/by-slug", slug],
    enabled: !!slug,
  });

  // Set page metadata
  useEffect(() => {
    if (page) {
      document.title = page.title + " | OurCasts";
      
      // Set meta tags
      const metaTags = {
        description: page.metadata.description,
        keywords: page.metadata.keywords,
        "og:title": page.metadata.ogTitle || page.title,
        "og:description": page.metadata.ogDescription || page.metadata.description,
        "og:image": page.metadata.ogImage,
      };
      
      // Update or create meta tags
      Object.entries(metaTags).forEach(([name, content]) => {
        if (!content) return;
        
        let meta = document.querySelector(`meta[property="${name}"]`) || 
                  document.querySelector(`meta[name="${name}"]`);
                  
        if (!meta) {
          meta = document.createElement("meta");
          if (name.startsWith("og:")) {
            meta.setAttribute("property", name);
          } else {
            meta.setAttribute("name", name);
          }
          document.head.appendChild(meta);
        }
        
        meta.setAttribute("content", content);
      });
    }
  }, [page]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-4xl font-bold mb-4">Page Not Found</h1>
        <p className="text-muted-foreground mb-6">
          Sorry, the page you are looking for doesn't exist or has been moved.
        </p>
        <button
          onClick={() => setLocation("/")}
          className="text-primary hover:underline"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto py-12 px-4">
      <article>
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold mb-4">{page.title}</h1>
          {page.publishedAt && (
            <p className="text-muted-foreground">
              Published on {new Date(page.publishedAt).toLocaleDateString()}
            </p>
          )}
        </header>
        
        <div className="prose prose-lg max-w-none">
          <PageRenderer blocks={page.blocks} />
        </div>
      </article>
    </div>
  );
}