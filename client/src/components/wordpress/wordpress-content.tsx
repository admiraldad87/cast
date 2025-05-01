import React, { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Loader2 } from "lucide-react";
import Container from "@/components/ui/container";

interface WordPressContentProps {
  content: string;
  className?: string;
  isLoading?: boolean;
  error?: string | null;
}

/**
 * Component for displaying WordPress content within the OurCasts design system
 */
const WordPressContent: React.FC<WordPressContentProps> = ({
  content,
  className = "",
  isLoading = false,
  error = null,
}) => {
  const [processedContent, setProcessedContent] = useState<string>("");

  // Process WordPress content to match our styling
  useEffect(() => {
    if (!content || isLoading) return;

    // Process the content to make it compatible with our styling
    let processed = content;
    
    // Replace WordPress image classes with our image classes
    processed = processed.replace(/class="wp-image-\d+"/g, 'class="rounded-md shadow-sm"');
    
    // Handle WordPress embeds
    processed = processed.replace(
      /<figure class="wp-block-embed.+?<\/figure>/g,
      (match) => {
        // Keep iframe but wrap it in our responsive container
        if (match.includes("<iframe")) {
          return `<div class="relative w-full aspect-video rounded-lg overflow-hidden my-4">${
            match.match(/<iframe.+?<\/iframe>/)?.[0] || ""
          }</div>`;
        }
        return match;
      }
    );
    
    setProcessedContent(processed);
  }, [content, isLoading]);

  if (error) {
    return (
      <Alert variant="destructive" className="my-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <Skeleton className="h-8 w-full max-w-md" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!content) {
    return (
      <Alert className="my-4">
        <AlertTitle>No content available</AlertTitle>
        <AlertDescription>
          The requested content could not be found or is empty.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div
      className={`wordpress-content prose prose-slate dark:prose-invert max-w-none ${className}`}
      dangerouslySetInnerHTML={{ __html: processedContent }}
    />
  );
};

export default WordPressContent;