import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from "@db/schema";
import { useLocation } from 'wouter';
import api from '../lib/api';
import axios, { AxiosError } from 'axios';

type LoginResponse = {
  message: string;
  user: User;
};

type RequestResult = {
  ok: true;
} | {
  ok: false;
  message: string;
};

async function handleRequest(
  path: string,
  method: string,
  body?: any
): Promise<RequestResult> {
  try {
    // Use relative API path - it is handled by Express middleware
    console.log(`Making ${method} request to API endpoint:`, path);
    
    const response = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
    });

    // Check for non-JSON response
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      console.error("Non-JSON response from API endpoint", path);
      const content = await response.text();
      console.error("Response content:", content.substring(0, 200)); 
      return { ok: false, message: "Non-JSON response from server" };
    }

    if (!response.ok) {
      if (response.status >= 500) {
        return { ok: false, message: response.statusText };
      }

      const message = await response.text();
      return { ok: false, message };
    }

    return { ok: true };
  } catch (e: any) {
    return { ok: false, message: e.toString() };
  }
}

// Default guest user that matches the schema requirements
const GUEST_USER: User = {
  id: -1,
  username: 'guest',
  isAdmin: false,
  emailVerified: false,
  email: '',
  password: '',
  createdAt: null,
  avatarUrl: null,
  verificationToken: null,
  passwordResetToken: null,
  passwordResetExpires: null,
  firstCollectionBonusReceived: false,
  tiktokId: null,
  tiktokUsername: null,
  tiktokAccessToken: null,
  tiktokRefreshToken: null,
  tiktokProfileUrl: null,
  tiktokVerified: null
};

async function fetchUser(): Promise<User | null> {
  try {
    // Try direct fetch with custom headers first
    console.log("Fetching user from API endpoint: /api/user");
    
    const response = await fetch('/api/user', {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'Content-Type': 'application/json',
        'X-API-Request': 'true'
      }
    });
    
    // Check for non-JSON response
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      console.error("Non-JSON response from /api/user endpoint");
      const content = await response.text();
      console.error("Response content preview:", content.substring(0, 200));
      
      // Return guest user as fallback
      console.log("Returning guest user as fallback due to non-JSON response");
      return GUEST_USER;
    }
    
    if (response.status === 401) {
      console.log("User is not authenticated, returning guest user");
      return GUEST_USER;
    }
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    // Parse and return the JSON data
    const data = await response.json();
    console.log("User data received successfully");
    return data;
  } catch (error) {
    console.error("Error fetching user:", error);
    
    // Return guest user for any error to prevent app crashes
    console.log("Returning guest user due to fetch error");
    return GUEST_USER;
  }
}

export function useUser() {
  const queryClient = useQueryClient();
  const location = useLocation();

  const { data: user, error, isLoading } = useQuery<User | null, Error>({
    queryKey: ['user'],
    queryFn: fetchUser,
    staleTime: Infinity,
    retry: false
  });

  const loginMutation = useMutation({
    mutationFn: async (userData: Pick<User, 'username' | 'password'>) => {
      // Use direct fetch with consistent error handling
      console.log("Making POST request to API endpoint: /api/login");
      
      try {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-API-Request': 'true'
          },
          body: JSON.stringify(userData),
          credentials: 'include'
        });
        
        // Check for non-JSON response
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          console.error("Non-JSON response from login endpoint");
          const content = await response.text();
          console.error("Response content:", content.substring(0, 200)); 
          throw new Error("Server returned non-JSON response. Please try again.");
        }
        
        if (!response.ok) {
          const errorText = await response.text();
          try {
            const errorData = JSON.parse(errorText);
            throw new Error(errorData.message || `Login failed: ${response.status}`);
          } catch (e) {
            throw new Error(`Login failed: ${response.status}`);
          }
        }
        
        const data = await response.json();
        return data;
      } catch (error) {
        console.error("Login error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      const storedRedirect = sessionStorage.getItem('redirectUrl');
      const redirectUrl = storedRedirect || '/';
      sessionStorage.removeItem('redirectUrl');
      window.location.href = redirectUrl;
    },
    onError: (error: any) => {
      console.error('Login error:', error);
      if (error?.response?.status === 401) {
        const currentPath = window.location.pathname;
        window.location.href = `/login?ref=${encodeURIComponent(currentPath)}`;
      }
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      // Use relative API path - it is handled by Express
      console.log("Making POST request to API endpoint: /api/logout");
      
      try {
        const response = await fetch('/api/logout', {
          method: 'POST',
          headers: { 
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          credentials: 'include',
        });
  
        // Check for non-JSON response
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          console.error("Non-JSON response from logout endpoint");
          const content = await response.text();
          console.error("Response content:", content.substring(0, 200)); 
          throw new Error("Non-JSON response from server");
        }
  
        if (!response.ok) {
          const message = await response.text();
          throw new Error(message);
        }
  
        return { ok: true };
      } catch (error) {
        console.error("Logout error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: (userData: Pick<User, 'username' | 'password' | 'email'>) => 
      handleRequest('/api/register', 'POST', userData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  return {
    user,
    isLoading,
    error,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    isLoggedIn: !!user && user.id !== -1,
  };
}