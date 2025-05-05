import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

const REFRESH_INTERVAL = 70000; // 70 seconds in milliseconds

/**
 * BackgroundRefresher component that handles background page refreshing
 * without disrupting the user experience
 */
export function BackgroundRefresher() {
  const queryClient = useQueryClient();
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Function to perform the actual refresh
  const performRefresh = () => {
    // Silently invalidate all queries to fetch fresh data
    queryClient.invalidateQueries();
    
    // Update the last refresh timestamp
    setLastRefresh(new Date());
    
    // Log the refresh for debugging (can be removed in production)
    console.log("Background refresh performed:", new Date().toLocaleTimeString());
  };

  // Setup the refresh interval
  useEffect(() => {
    // Clear any existing timer first
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current);
    }

    // Set up the new timer
    refreshTimerRef.current = setInterval(performRefresh, REFRESH_INTERVAL);

    // Cleanup on component unmount
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, [queryClient]);

  // Add event listeners to pause refreshing when tab is not visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Page is hidden (user switched tabs, etc.)
        if (refreshTimerRef.current) {
          clearInterval(refreshTimerRef.current);
          refreshTimerRef.current = null;
        }
      } else {
        // Page is visible again - refresh immediately and restart timer
        performRefresh();
        refreshTimerRef.current = setInterval(performRefresh, REFRESH_INTERVAL);
      }
    };

    // Listen for visibility changes
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Cleanup
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient]);

  // This component doesn't render anything visible
  return null;
}