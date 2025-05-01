import React from "react";
import { useRoute, Link } from "wouter";
import { Helmet } from "react-helmet";
import { useQuery } from "@tanstack/react-query";
import Container from "@/components/ui/container";
import WordPressContent from "@/components/wordpress/wordpress-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { ArrowLeft, ChevronRight, Loader2, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const WordPressPage = () => {
  const [, params] = useRoute("/page/:slug");
  const slug = params?.slug || "";

  // Fetch page data
  const { data: page, isLoading, error } = useQuery({
    queryKey: ["/api/wordpress/pages", slug],
    queryFn: async () => {
      const res = await fetch(`/api/wordpress/pages/${slug}`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("Page not found");
        }
        throw new Error("Failed to fetch page");
      }
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <Container maxWidth="xl" className="py-12">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      </Container>
    );
  }

  if (error || !page) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Alert variant="destructive" className="my-8">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {error instanceof Error ? error.message : "Failed to load page"}
          </AlertDescription>
        </Alert>
        <div className="mt-8">
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>{page.title} - OurCasts</title>
        <meta 
          name="description" 
          content={page.excerpt ? page.excerpt.replace(/<[^>]*>/g, '').substring(0, 160) : `${page.title} - OurCasts`} 
        />
        {page.ogImage && <meta property="og:image" content={page.ogImage} />}
      </Helmet>

      <main className="py-8 md:py-12">
        <Container maxWidth="xl">
          {/* Breadcrumbs */}
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator>
                <ChevronRight className="h-4 w-4" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbLink>{page.title}</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Page header */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-6">{page.title}</h1>
          </div>

          {/* Featured image */}
          {page.featuredImage && (
            <div className="mb-8 overflow-hidden rounded-lg">
              <img
                src={page.featuredImage}
                alt={page.title}
                className="w-full h-auto object-cover max-h-[500px]"
              />
            </div>
          )}

          {/* Page content */}
          <Card>
            <CardContent className="pt-6">
              <WordPressContent content={page.content} />
            </CardContent>
          </Card>

          <div className="mt-8 flex justify-center">
            <Link href="/">
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </div>
        </Container>
      </main>
    </>
  );
};

export default WordPressPage;