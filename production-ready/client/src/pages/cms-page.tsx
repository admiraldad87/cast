import { useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PageRenderer } from "@/components/cms/PageRenderer";
import { Block } from "@/components/cms/types";
import { Loader2 } from "lucide-react";

interface CMSPageResponse {
  id: number;
  title: string;
  slug: string;
  pageBlocks: string | null; // This is stored as a JSON string in the database
  content: string | null;
  status: "draft" | "published" | "archived";
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  expiresAt: string | null;
  metadata: {
    metaTitle: string | null;
    metaDescription: string | null;
    metaKeywords: string | null;
    ogTitle: string | null;
    ogDescription: string | null;
    ogImage: string | null;
    twitterTitle: string | null;
    twitterDescription: string | null;
    twitterImage: string | null;
    canonicalUrl: string | null;
    structuredData: string | null;
  };
}

// Transform the API response to the format expected by PageRenderer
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
  const [, params] = useRoute<{ slug: string }>("/p/:slug");
  const slug = params?.slug;

  // Using the /:slug style url for better REST convention
  const { data: pageResponse, isLoading, error } = useQuery<CMSPageResponse>({
    queryKey: [`/api/cms/slug/${slug}`],
    enabled: !!slug,
  });
  
  // Transform the API response to the format expected by PageRenderer
  const page: CMSPage | undefined = pageResponse ? {
    id: pageResponse.id,
    title: pageResponse.title,
    slug: pageResponse.slug,
    // Handle both string and object formats for pageBlocks
    blocks: pageResponse.pageBlocks 
      ? (typeof pageResponse.pageBlocks === 'string' 
          ? JSON.parse(pageResponse.pageBlocks) 
          : pageResponse.pageBlocks)
      : [],
    status: pageResponse.status,
    createdAt: pageResponse.createdAt,
    updatedAt: pageResponse.updatedAt,
    publishedAt: pageResponse.publishedAt,
    expiresAt: pageResponse.expiresAt,
    metadata: {
      description: pageResponse.metadata?.metaDescription || '',
      keywords: pageResponse.metadata?.metaKeywords || '',
      ogTitle: pageResponse.metadata?.ogTitle || pageResponse.title,
      ogDescription: pageResponse.metadata?.ogDescription || pageResponse.metadata?.metaDescription || '',
      ogImage: pageResponse.metadata?.ogImage || '',
    }
  } : undefined;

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