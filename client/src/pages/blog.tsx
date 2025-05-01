import React from "react";
import { Helmet } from "react-helmet";
import { useQuery } from "@tanstack/react-query";
import Container from "@/components/ui/container";
import WordPressPostsList from "@/components/wordpress/wordpress-posts-list";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
}

const BlogPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = React.useState<number | null>(
    null
  );

  // Fetch categories
  const { data: categories, isLoading: categoriesLoading } = useQuery<
    WordPressCategory[]
  >({
    queryKey: ["/api/wordpress/categories"],
  });

  return (
    <>
      <Helmet>
        <title>Blog | OurCasts</title>
        <meta
          name="description"
          content="Latest news, guides, and updates from the OurCasts community."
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
          </BreadcrumbList>
        </Breadcrumb>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">OurCasts Blog</h1>
          <p className="text-muted-foreground">
            Latest news, guides, and updates from the OurCasts community
          </p>
        </div>

        {categories && categories.length > 0 ? (
          <Tabs
            defaultValue="all"
            onValueChange={(value) =>
              setSelectedCategory(value === "all" ? null : parseInt(value))
            }
          >
            <TabsList className="w-full flex-wrap h-auto p-1">
              <TabsTrigger value="all" className="rounded-md">
                All Posts
              </TabsTrigger>
              {categories.map((category) => (
                <TabsTrigger
                  key={category.id}
                  value={category.id.toString()}
                  className="rounded-md"
                  disabled={category.count === 0}
                >
                  {category.name} ({category.count})
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="all">
              <WordPressPostsList />
            </TabsContent>
            {categories.map((category) => (
              <TabsContent key={category.id} value={category.id.toString()}>
                <WordPressPostsList category={category.id} />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <WordPressPostsList />
        )}
      </Container>
    </>
  );
};

export default BlogPage;