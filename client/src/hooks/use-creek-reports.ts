import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { z } from 'zod';

// Define the interfaces for creek reports based on the database schema
export interface CreekReport {
  id: number;
  userId: number;
  creekId: number;
  createdAt: string;
  updatedAt?: string;
  imageUrl: string;
  waterLevel: 'very_low' | 'low' | 'normal' | 'high' | 'very_high' | 'flooding';
  waterClarity: 'crystal_clear' | 'clear' | 'slightly_murky' | 'murky' | 'very_murky' | 'opaque';
  flowRate: 'stagnant' | 'very_slow' | 'slow' | 'moderate' | 'fast' | 'very_fast' | 'rapid';
  debris: 'none' | 'minimal' | 'moderate' | 'significant' | 'heavy';
  fishActivity?: 'none' | 'low' | 'moderate' | 'high' | 'jumping';
  wildlifePresence?: 'none' | 'birds' | 'small_mammals' | 'large_mammals' | 'reptiles' | 'multiple';
  pollutionObserved?: 'none' | 'trash' | 'chemical' | 'algae_bloom' | 'other';
  notes?: string;
  locationData?: { latitude?: string; longitude?: string };
  status: 'pending' | 'verified' | 'rejected' | 'disputed';
  verificationDetails?: Record<string, any>;
  accuracyScore?: number;
  rewardGranted?: boolean;
  rewardAmount?: number;
  rewardDate?: string;
  reactionCount?: number;
  helpfulCount?: number;
  username?: string; // From join with users table
  creekName?: string; // From join with creeks table
}

// Interface for submitting a report
export interface SubmitReportData {
  creekId: number;
  waterLevel: CreekReport['waterLevel'];
  waterClarity: CreekReport['waterClarity'];
  flowRate: CreekReport['flowRate'];
  debris: CreekReport['debris'];
  fishActivity?: CreekReport['fishActivity'];
  wildlifePresence?: CreekReport['wildlifePresence'];
  pollutionObserved?: CreekReport['pollutionObserved'];
  notes?: string;
  locationData?: { latitude?: string; longitude?: string };
}

// Interface for adding reactions
export interface AddReactionData {
  reportId: number;
  reactionType: 'like' | 'helpful' | 'accurate' | 'inaccurate';
}

/**
 * Hook to fetch creek reports for a specific creek
 */
export function useCreekReports(creekId: number | null) {
  return useQuery({
    queryKey: ['/api/creek-reports/creek', creekId],
    queryFn: async () => {
      if (!creekId) return [];
      const response = await fetch(`/api/creek-reports/creek/${creekId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch creek reports');
      }
      const data = await response.json();
      return data;
    },
    enabled: !!creekId,
  });
}

/**
 * Hook to fetch a single creek report
 */
export function useCreekReport(reportId: number | null) {
  return useQuery({
    queryKey: ['/api/creek-reports', reportId],
    queryFn: async () => {
      if (!reportId) return null;
      const response = await fetch(`/api/creek-reports/${reportId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch creek report');
      }
      const data = await response.json();
      return data;
    },
    enabled: !!reportId,
  });
}

/**
 * Hook to submit a new creek report
 */
export function useSubmitCreekReport() {
  return useMutation({
    mutationFn: async (formData: FormData) => {
      // Get the JWT token from localStorage
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch('/api/creek-reports', {
        method: 'POST',
        headers: {
          // Include authorization header for JWT authentication
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: formData,
        // Don't set Content-Type here - the browser will set it with correct boundary for multipart/form-data
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || 'Failed to submit creek report');
      }
      
      return await response.json();
    },
    onSuccess: (data, variables) => {
      const creekId = Number(variables.get('creekId'));
      if (!isNaN(creekId)) {
        queryClient.invalidateQueries({
          queryKey: ['/api/creek-reports/creek', creekId],
        });
      }
    },
  });
}

/**
 * Hook to react to a creek report
 */
export function useReactToCreekReport() {
  return useMutation({
    mutationFn: async (data: AddReactionData) => {
      const response = await fetch(`/api/creek-reports/${data.reportId}/react`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      return await response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['/api/creek-reports', variables.reportId],
      });
      queryClient.invalidateQueries({
        queryKey: ['/api/creek-reports/creek'],
      });
    },
  });
}

/**
 * Hook to get user's badge progress
 */
export function useCreekReportBadgeProgress(userId: number | undefined) {
  return useQuery({
    queryKey: ['/api/creek-reports/badges/progress', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const response = await fetch(`/api/creek-reports/badges/progress/${userId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch badge progress');
      }
      
      return await response.json();
    },
    enabled: !!userId,
  });
}

/**
 * Hook to get recent verified reports
 */
export function useRecentVerifiedReports(limit: number = 5) {
  return useQuery({
    queryKey: ['/api/creek-reports/recent-verified', limit],
    queryFn: async () => {
      const response = await fetch(`/api/creek-reports/recent-verified?limit=${limit}`);
      if (!response.ok) {
        throw new Error('Failed to fetch recent verified reports');
      }
      
      return await response.json();
    },
  });
}