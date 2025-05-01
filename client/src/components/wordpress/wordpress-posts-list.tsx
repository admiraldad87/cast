import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Search, Calendar, User, AlertTriangle } from "lucide-react";
import Container from "@/components/ui/container";
import { format } from "date-fns";

interface Post {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  featuredImage: string | null;
  author: {
    name: string;
    avatar: string;
  } | null;
}

interface WordPressPostsListProps {
  categoryId?: number;
  tagId?: number;
  limit?: number;
  showSearch?: boolean;
  showPagination?: boolean;
  title?: string;
  description?: string;
}

const WordPressPostsList: React.FC<WordPressPostsListProps> = ({
  categoryId,
  tagId,
  limit = 10,
  showSearch = true,
  showPagination = true,
  title = "Blog Posts",
  description,
}) => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch WordPress posts
  const {
    data,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/wordpress/posts", page, searchQuery, categoryId, tagId, limit],
    queryFn: () => fetch(
      `/api/wordpress/posts?page=${page}&perPage=${limit}${
        searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : ""
      }${categoryId ? `&categoryId=${categoryId}` : ""}${
        tagId ? `&tagId=${tagId}` : ""
      }`
    ).then(res => {
      if (!res.ok) throw new Error("Failed to fetch posts");
      return res.json();
    }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(search);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch("");
    setSearchQuery("");
    setPage(1);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-8">
        {title && <Skeleton className="h-10 w-48" />}
        {showSearch && <Skeleton className="h-10 w-full" />}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-48 w-full" />
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6 mt-2" />
                <Skeleton className="h-4 w-4/6 mt-2" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-4 w-32" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          {error instanceof Error ? error.message : "An error occurred loading blog posts"}
        </AlertDescription>
      </Alert>
    );
  }

  const posts = data?.posts || [];
  const totalPages = data?.totalPages || 1;

  // Empty state
  if (posts.length === 0) {
    return (
      <div className="space-y-6">
        {title && <h1 className="text-3xl font-bold">{title}</h1>}
        {description && <p className="text-muted-foreground">{description}</p>}
        
        {showSearch && (
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              type="search"
              placeholder="Search posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md"
            />
            <Button type="submit" size="sm">
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
            {searchQuery && (
              <Button variant="outline" size="sm" onClick={handleClearSearch}>
                Clear
              </Button>
            )}
          </form>
        )}
        
        <Alert>
          <AlertDescription>
            {searchQuery
              ? `No posts found matching "${searchQuery}"`
              : "No posts available at the moment"}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {title && <h1 className="text-3xl font-bold">{title}</h1>}
      {description && <p className="text-muted-foreground">{description}</p>}
      
      {showSearch && (
        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            type="search"
            placeholder="Search posts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md"
          />
          <Button type="submit" size="sm">
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
          {searchQuery && (
            <Button variant="outline" size="sm" onClick={handleClearSearch}>
              Clear
            </Button>
          )}
        </form>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post: Post) => (
          <Card key={post.id} className="overflow-hidden flex flex-col h-full">
            {post.featuredImage && (
              <div className="h-48 overflow-hidden">
                <img
                  src={post.featuredImage}
                  alt={post.title}
                  className="w-full h-full object-cover transition-transform hover:scale-105"
                />
              </div>
            )}
            <CardHeader>
              <CardTitle className="line-clamp-2">
                <Link href={`/blog/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </CardTitle>
              {post.author && (
                <CardDescription className="flex items-center gap-2">
                  <User className="h-3 w-3" />
                  {post.author.name}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent className="flex-grow">
              <div 
                dangerouslySetInnerHTML={{ __html: post.excerpt }}
                className="line-clamp-3 text-sm text-muted-foreground"
              />
            </CardContent>
            <CardFooter className="flex justify-between items-center">
              <div className="flex items-center text-sm text-muted-foreground">
                <Calendar className="h-3 w-3 mr-1" />
                {format(new Date(post.date), "MMM d, yyyy")}
              </div>
              <Link href={`/blog/${post.slug}`}>
                <Button variant="ghost" size="sm">
                  Read More
                </Button>
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
      
      {showPagination && totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(prev => Math.max(prev - 1, 1))}
          >
            Previous
          </Button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              // Calculate which page numbers to show
              let pageNum = i + 1;
              if (totalPages > 5) {
                if (page > 3 && page < totalPages - 1) {
                  pageNum = page - 2 + i;
                } else if (page >= totalPages - 1) {
                  pageNum = totalPages - 4 + i;
                }
              }
              
              return (
                <Button
                  key={i}
                  variant={page === pageNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(pageNum)}
                  className="w-9"
                >
                  {pageNum}
                </Button>
              );
            })}
            
            {totalPages > 5 && page < totalPages - 2 && (
              <>
                <span className="mx-1">...</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(totalPages)}
                  className="w-9"
                >
                  {totalPages}
                </Button>
              </>
            )}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default WordPressPostsList;