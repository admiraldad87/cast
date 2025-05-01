import React from "react";
import { useRoute, Link } from "wouter";
import { Helmet } from "react-helmet";
import { useQuery } from "@tanstack/react-query";
import Container from "@/components/ui/container";
import WordPressContent from "@/components/wordpress/wordpress-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar, User, Clock, Tag, ChevronRight, Loader2, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { Alert, AlertDescription } from "@/components/ui/alert";

const BlogPostPage = () => {
  const [, params] = useRoute("/blog/:slug");
  const slug = params?.slug || "";

  // Fetch post data
  const { data: post, isLoading, error } = useQuery({
    queryKey: ["/api/wordpress/posts", slug],
    queryFn: async () => {
      const res = await fetch(`/api/wordpress/posts/${slug}`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("Post not found");
        }
        throw new Error("Failed to fetch post");
      }
      return res.json();
    },
  });

  // Fetch related posts based on categories
  const { data: relatedPosts } = useQuery({
    queryKey: ["/api/wordpress/posts/related", slug],
    queryFn: async () => {
      if (!post || !post.categories || post.categories.length === 0) return [];
      
      // Get first category ID to fetch related posts
      const categoryId = post.categories[0].id;
      const res = await fetch(`/api/wordpress/posts?categoryId=${categoryId}&perPage=3`);
      if (!res.ok) return [];
      
      const data = await res.json();
      // Filter out the current post
      return data.posts.filter((p: any) => p.id !== post.id).slice(0, 3);
    },
    enabled: !!post && !!post.categories && post.categories.length > 0,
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

  if (error || !post) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Alert variant="destructive" className="my-8">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {error instanceof Error ? error.message : "Failed to load blog post"}
          </AlertDescription>
        </Alert>
        <div className="mt-8">
          <Link href="/blog">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Blog
            </Button>
          </Link>
        </div>
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>{post.title} - OurCasts Blog</title>
        <meta name="description" content={post.excerpt.replace(/<[^>]*>/g, '').substring(0, 160)} />
        {post.ogImage && <meta property="og:image" content={post.ogImage} />}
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
                <BreadcrumbLink href="/blog">Blog</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator>
                <ChevronRight className="h-4 w-4" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbLink>{post.title}</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Post header */}
          <div className="mb-8">
            <Link href="/blog">
              <Button variant="outline" size="sm" className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Blog
              </Button>
            </Link>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{post.title}</h1>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
              {post.date && (
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {format(new Date(post.date), "MMMM d, yyyy")}
                </div>
              )}
              
              {post.author && (
                <div className="flex items-center">
                  <User className="h-4 w-4 mr-1" />
                  {post.author.name}
                </div>
              )}
              
              {post.readingTime && (
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  {post.readingTime} min read
                </div>
              )}
            </div>
            
            {post.categories && post.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {post.categories.map((category: any) => (
                  <Link key={category.id} href={`/blog?categoryId=${category.id}`}>
                    <Badge variant="secondary" className="cursor-pointer">
                      {category.name}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Featured image */}
          {post.featuredImage && (
            <div className="mb-8 overflow-hidden rounded-lg">
              <img
                src={post.featuredImage}
                alt={post.title}
                className="w-full h-auto object-cover max-h-[500px]"
              />
            </div>
          )}

          {/* Post content */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">
              <Card>
                <CardContent className="pt-6">
                  <WordPressContent content={post.content} />
                </CardContent>
              </Card>

              {/* Tags */}
              {post.tags && post.tags.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-2 flex items-center">
                    <Tag className="h-4 w-4 mr-2" />
                    Tags
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag: any) => (
                      <Link key={tag.id} href={`/blog?tagId=${tag.id}`}>
                        <Badge variant="outline" className="cursor-pointer">
                          {tag.name}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              {relatedPosts && relatedPosts.length > 0 && (
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="text-lg font-semibold mb-4">Related Articles</h3>
                    <div className="space-y-4">
                      {relatedPosts.map((relatedPost: any) => (
                        <div key={relatedPost.id} className="border-b pb-4 last:border-b-0 last:pb-0">
                          <Link href={`/blog/${relatedPost.slug}`}>
                            <h4 className="font-medium hover:text-primary transition-colors line-clamp-2">
                              {relatedPost.title}
                            </h4>
                          </Link>
                          {relatedPost.date && (
                            <div className="text-xs text-muted-foreground flex items-center mt-1">
                              <Calendar className="h-3 w-3 mr-1" />
                              {format(new Date(relatedPost.date), "MMM d, yyyy")}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <Separator className="my-12" />

          {/* Post navigation */}
          <div className="flex justify-center">
            <Link href="/blog">
              <Button>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Posts
              </Button>
            </Link>
          </div>
        </Container>
      </main>
    </>
  );
};

export default BlogPostPage;