import React from "react";
import { Helmet } from "react-helmet";
import { useQuery } from "@tanstack/react-query";
import Container from "@/components/ui/container";
import WordPressPostsList from "@/components/wordpress/wordpress-posts-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

const BlogPage = () => {
  // Fetch WordPress configuration to check if it's set up
  const { data: config, isLoading } = useQuery({
    queryKey: ["/api/wordpress/config"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/wordpress/config");
        if (!res.ok) throw new Error("Failed to fetch WordPress configuration");
        return res.json();
      } catch (error) {
        console.error("Error fetching WordPress config:", error);
        return null;
      }
    },
  });

  return (
    <>
      <Helmet>
        <title>Blog - OurCasts</title>
        <meta name="description" content="Latest blog posts from OurCasts" />
      </Helmet>

      <main className="py-8 md:py-12">
        <Container maxWidth="2xl">
          {!isLoading && (!config || !config.url) ? (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>WordPress Integration Not Configured</AlertTitle>
              <AlertDescription>
                The WordPress integration has not been set up. Please configure it
                in the admin dashboard to display blog posts.
              </AlertDescription>
            </Alert>
          ) : (
            <WordPressPostsList 
              title="Our Blog" 
              description="Latest news, updates, and insights from the OurCasts team"
              showSearch={true}
              showPagination={true}
            />
          )}
        </Container>
      </main>
    </>
  );
};

export default BlogPage;