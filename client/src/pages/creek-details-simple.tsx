import { useState, useEffect, useMemo } from 'react';
import { useRoute } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useCreek } from '@/hooks/use-creeks';
import { useQueryClient } from '@tanstack/react-query';

export default function CreekDetailsSimplePage() {
  const [, legacyParams] = useRoute('/creek/:id');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get creek ID from URL
  const creekId = useMemo(() => {
    if (legacyParams?.id) {
      return parseInt(legacyParams.id);
    }
    return null;
  }, [legacyParams?.id]);

  // Force refresh creek data on component mount
  useEffect(() => {
    if (creekId) {
      console.log('Force refreshing creek data for creek:', creekId);
      
      // Invalidate cache
      queryClient.removeQueries({ 
        queryKey: ['/api/creeks', creekId]
      });
      
      toast({
        title: "Refreshing Creek Data",
        description: "Loading latest water conditions...",
        variant: "default",
      });
    }
  }, [creekId, queryClient, toast]);

  // Fetch creek data with force refresh
  const { 
    data: creek, 
    isLoading, 
    error 
  } = useCreek(creekId || 0, false, true);

  if (!creekId) {
    return <div className="p-8">Creek not found</div>;
  }

  if (isLoading) {
    return <div className="p-8">Loading creek data...</div>;
  }

  if (error) {
    return <div className="p-8">Error loading creek: {error.message}</div>;
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">{creek?.name || 'Creek Details'}</h1>
      <p className="mt-4">Creek data refreshed successfully!</p>
      <p className="mt-2">Current depth: {creek?.currentDepth || 'N/A'}</p>
      <p className="mt-2">Current flow: {creek?.currentFlow || 'N/A'}</p>
      <p className="mt-2">USGS ID: {creek?.usgsId || 'N/A'}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Data last updated: {creek?.lastUpdated ? new Date(creek.lastUpdated).toLocaleString() : 'Unknown'}
      </p>
    </div>
  );
}