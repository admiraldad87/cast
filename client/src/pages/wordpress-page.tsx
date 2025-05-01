import React from "react";
import { Helmet } from "react-helmet";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import Container from "@/components/ui/container";
import WordPressContent from "@/components/wordpress/wordpress-content";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface WordPressPage {
  id: number;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  slug: string;
  date: string;
  modified: string;
  parent: number;
  featured_media: number;
  featured_media_url?: string;
}

const WordPressPage: React.FC = () => {
  const [, params] = useRoute<{ slug: string }>("/page/:slug");
  const slug = params?.slug;

  const {
    data: page,
    isLoading,
    error,
  } = useQuery<WordPressPage>({
    queryKey: ["/api/wordpress/page", slug],
    enabled: !!slug,
  });

  if (!slug) {
    return (
      <Container className="py-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Page slug is missing.</AlertDescription>
        </Alert>
      </Container>
    );
  }

  if (isLoading) {
    return (
      <Container className="py-8 space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <Skeleton className="h-4 w-24" />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
        </div>

        <Separator />

        <div className="space-y-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </Container>
    );
  }

  if (error || !page) {
    return (
      <Container className="py-8">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Alert variant="destructive" className="mt-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Loading Page</AlertTitle>
          <AlertDescription>
            {error instanceof Error
              ? error.message
              : "The requested page could not be found or is no longer available."}
          </AlertDescription>
        </Alert>
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>{page.title.rendered.replace(/<[^>]*>/g, "")} | OurCasts</title>
        <meta
          name="description"
          content={page.content.rendered
            .replace(/<[^>]*>/g, "")
            .substring(0, 160)}
        />
      </Helmet>

      <Container className="py-8 space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span
                dangerouslySetInnerHTML={{
                  __html: page.title.rendered,
                }}
              />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="space-y-4">
          <h1
            className="text-3xl font-bold tracking-tight"
            dangerouslySetInnerHTML={{
              __html: page.title.rendered,
            }}
          />
        </div>

        <Separator />

        {page.featured_media_url && (
          <div className="relative w-full overflow-hidden rounded-lg shadow-md aspect-video max-h-[500px]">
            <img
              src={page.featured_media_url}
              alt={page.title.rendered.replace(/<[^>]*>/g, "")}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <WordPressContent
          content={page.content.rendered}
          className="max-w-none"
        />
      </Container>
    </>
  );
};

export default WordPressPage;