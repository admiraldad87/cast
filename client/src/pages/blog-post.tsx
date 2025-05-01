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
import { AlertTriangle, Clock, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

interface WordPressPost {
  id: number;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  date: string;
  modified: string;
  author: number;
  author_name?: string;
  featured_media: number;
  featured_media_url?: string;
  categories: number[];
  category_names?: string[];
}

const BlogPostPage: React.FC = () => {
  const [, params] = useRoute<{ slug: string }>("/blog/:slug");
  const slug = params?.slug;

  const {
    data: post,
    isLoading,
    error,
  } = useQuery<WordPressPost>({
    queryKey: ["/api/wordpress/post", slug],
    enabled: !!slug,
  });

  if (!slug) {
    return (
      <Container className="py-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Post slug is missing.</AlertDescription>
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
              <BreadcrumbLink href="/blog">Blog</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <Skeleton className="h-4 w-24" />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-36" />
          </div>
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

  if (error || !post) {
    return (
      <Container className="py-8">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/blog">Blog</BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Alert variant="destructive" className="mt-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Loading Post</AlertTitle>
          <AlertDescription>
            {error instanceof Error
              ? error.message
              : "The requested blog post could not be found or is no longer available."}
          </AlertDescription>
        </Alert>
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>{post.title.rendered.replace(/<[^>]*>/g, "")} | OurCasts Blog</title>
        <meta
          name="description"
          content={post.content.rendered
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
              <BreadcrumbLink href="/blog">Blog</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span
                dangerouslySetInnerHTML={{
                  __html: post.title.rendered,
                }}
              />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="space-y-4">
          <h1
            className="text-3xl font-bold tracking-tight"
            dangerouslySetInnerHTML={{
              __html: post.title.rendered,
            }}
          />

          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>Published: {format(new Date(post.date), "PPP")}</span>
            </div>

            {post.category_names && post.category_names.length > 0 && (
              <div className="flex items-center gap-1">
                <Tag className="h-4 w-4" />
                <div className="flex flex-wrap gap-1">
                  {post.category_names.map((name, i) => (
                    <Badge key={i} variant="outline">
                      {name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {post.author_name && (
              <div>
                By: <span className="font-medium">{post.author_name}</span>
              </div>
            )}
          </div>
        </div>

        <Separator />

        {post.featured_media_url && (
          <div className="relative w-full overflow-hidden rounded-lg shadow-md aspect-video max-h-[500px]">
            <img
              src={post.featured_media_url}
              alt={post.title.rendered.replace(/<[^>]*>/g, "")}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <WordPressContent
          content={post.content.rendered}
          className="max-w-none"
        />
      </Container>
    </>
  );
};

export default BlogPostPage;