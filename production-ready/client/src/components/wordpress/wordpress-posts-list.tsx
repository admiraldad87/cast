import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, Tags } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import Container from "@/components/ui/container";

interface WordPressPost {
  id: number;
  title: {
    rendered: string;
  };
  slug: string;
  excerpt: {
    rendered: string;
  };
  date: string;
  modified: string;
  featured_media: number;
  featured_media_url?: string;
  categories: number[];
  category_names?: string[];
}

interface WordPressPostsListProps {
  category?: number;
  limit?: number;
  showPagination?: boolean;
  className?: string;
}

/**
 * Component for displaying a list of WordPress posts
 */
const WordPressPostsList: React.FC<WordPressPostsListProps> = ({
  category,
  limit = 10,
  showPagination = true,
  className = "",
}) => {
  const [page, setPage] = React.useState(1);
  const queryKey = category
    ? ["/api/wordpress/posts", { category, page, limit }]
    : ["/api/wordpress/posts", { page, limit }];

  const { data, isLoading, error } = useQuery<{
    posts: WordPressPost[];
    totalPages: number;
  }>({
    queryKey,
  });

  const renderPostExcerpt = (html: string) => {
    // Strip HTML tags and truncate to reasonable length
    const text = html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/\[\&hellip;\]/g, "...")
      .trim();
    return text.length > 160 ? text.substring(0, 160) + "..." : text;
  };

  if (isLoading) {
    return (
      <div className={`space-y-6 ${className}`}>
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <CardHeader className="space-y-2">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
            <CardFooter>
              <Skeleton className="h-4 w-24" />
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-destructive/10 border-destructive">
        <CardHeader>
          <CardTitle>Error Loading Posts</CardTitle>
        </CardHeader>
        <CardContent>
          <p>
            {error instanceof Error
              ? error.message
              : "An error occurred while loading blog posts."}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!data?.posts || data.posts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Posts Found</CardTitle>
        </CardHeader>
        <CardContent>
          <p>
            No blog posts were found. Check back later for new content.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-8 ${className}`}>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.posts.map((post) => (
          <Link key={post.id} href={`/blog/${post.slug}`}>
            <Card className="h-full cursor-pointer transition-all hover:bg-accent/50 hover:shadow-md">
              {post.featured_media_url && (
                <div className="relative w-full h-48 overflow-hidden">
                  <img
                    src={post.featured_media_url}
                    alt={post.title.rendered}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <CardHeader>
                <CardTitle
                  dangerouslySetInnerHTML={{ __html: post.title.rendered }}
                />
                <CardDescription className="flex items-center text-xs gap-1">
                  <Clock className="h-3 w-3" />
                  {format(new Date(post.date), "PPP")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {renderPostExcerpt(post.excerpt.rendered)}
                </p>
              </CardContent>
              <CardFooter>
                {post.category_names && post.category_names.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Tags className="h-4 w-4 text-muted-foreground" />
                    <div className="flex flex-wrap gap-1">
                      {post.category_names.slice(0, 3).map((name, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {name}
                        </Badge>
                      ))}
                      {post.category_names.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{post.category_names.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>

      {showPagination && data.totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <div className="flex items-center text-sm">
            Page {page} of {data.totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            disabled={page === data.totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default WordPressPostsList;