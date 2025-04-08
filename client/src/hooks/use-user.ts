import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from "@db/schema";
import { useLocation } from 'wouter';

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
  url: string,
  method: string,
  body?: any
): Promise<RequestResult> {
  try {
    // Use relative URL to avoid CORS issues
    const apiUrl = url;
    
    console.log(`Making ${method} request to:`, apiUrl);
    
    const response = await fetch(apiUrl, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
    });

    if (!response.ok) {
      if (response.status >= 500) {
        return { ok: false, message: response.statusText };
      }

      // Try to get response as JSON first
      try {
        const errorData = await response.json();
        return { ok: false, message: errorData.message || errorData.error || response.statusText };
      } catch (jsonError) {
        // If that fails, get as text
        const message = await response.text();
        return { ok: false, message };
      }
    }

    // Check if the response is JSON
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      try {
        const data = await response.json();
        return { ok: true, ...data };
      } catch (error) {
        console.error("Error parsing JSON response:", error);
        return { ok: true }; // Still return success even if we couldn't parse JSON
      }
    }
    
    return { ok: true };
  } catch (e: any) {
    console.error("Request error:", e);
    return { ok: false, message: e.toString() };
  }
}

async function fetchUser(): Promise<User | null> {
  // Use relative URL to avoid CORS issues
  const apiUrl = '/api/user';
  
  console.log("Fetching user from:", apiUrl);
  
  try {
    const response = await fetch(apiUrl, {
      credentials: 'include'
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Return a default guest user if not logged in
        return {
          id: -1,
          username: 'guest',
          isAdmin: false,
          emailVerified: false,
          // Add any required properties for a guest user
          email: '',
          password: '',
          createdAt: null,
          avatarUrl: null,
          verificationToken: null,
          passwordResetToken: null,
          passwordResetExpires: null,
          firstCollectionBonusReceived: false,
          // TikTok fields
          tiktokId: null,
          tiktokUsername: null,
          tiktokAccessToken: null,
          tiktokRefreshToken: null,
          tiktokProfileUrl: null,
          tiktokVerified: null
        } as User;
      }

      if (response.status >= 500) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }

      try {
        // First attempt to parse as JSON
        const errorData = await response.json();
        throw new Error(errorData.message || errorData.error || `${response.status}: ${response.statusText}`);
      } catch (jsonError) {
        // If JSON parsing fails, get as text
        throw new Error(`${response.status}: ${await response.text()}`);
      }
    }

    // Check if the response is JSON
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return response.json();
    } else {
      console.error("Non-JSON response from /api/user endpoint");
      const text = await response.text();
      console.error("Response content:", text.substring(0, 200));
      throw new Error("Server did not return valid JSON for user data");
    }
  } catch (error) {
    console.error("Error fetching user:", error);
    // Return a guest user as fallback
    return {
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
    } as User;
  }
}

export function useUser() {
  const queryClient = useQueryClient();
  const location = useLocation();

  const { data: user, error, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser
  });

  const loginMutation = useMutation({
    mutationFn: async (userData: Pick<User, 'username' | 'password'>) => {
      // Use relative URL to avoid CORS issues
      const apiUrl = '/api/login';
      
      console.log("Making login request to:", apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
        credentials: 'include',
      });

      if (!response.ok) {
        try {
          // First try to parse as JSON
          const errorData = await response.json();
          throw new Error(errorData.message || errorData.error || response.statusText);
        } catch (jsonError) {
          // If JSON parsing fails, get as text
          try {
            const textData = await response.text();
            throw new Error(textData || response.statusText);
          } catch (textError) {
            // If all else fails, use status text
            throw new Error(response.statusText || "Login failed");
          }
        }
      }

      try {
        console.log("Login response status:", response.status);
        const contentType = response.headers.get('content-type');
        console.log("Content-Type:", contentType);
        
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          return data;
        } else {
          // If the response is not JSON, log the content for debugging
          const text = await response.text();
          console.log("Non-JSON response:", text.substring(0, 200) + "...");
          throw new Error("Server did not return valid JSON. Please try again.");
        }
      } catch (error) {
        console.error("Error parsing login response:", error);
        throw new Error("Invalid response from server. Please try again.");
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
    mutationFn: () => handleRequest('/api/logout', 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: Pick<User, 'username' | 'password' | 'email'>) => {
      // Use relative URL to avoid CORS issues
      const apiUrl = '/api/register';
      
      console.log("Making registration request to:", apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
        credentials: 'include',
      });

      if (!response.ok) {
        try {
          // First try to parse as JSON
          const errorData = await response.json();
          throw new Error(errorData.message || errorData.error || response.statusText);
        } catch (jsonError) {
          // If JSON parsing fails, get as text
          try {
            const textData = await response.text();
            throw new Error(textData || response.statusText);
          } catch (textError) {
            // If all else fails, use status text
            throw new Error(response.statusText || "Registration failed");
          }
        }
      }

      try {
        console.log("Registration response status:", response.status);
        const contentType = response.headers.get('content-type');
        console.log("Content-Type:", contentType);
        
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          return data;
        } else {
          // If the response is not JSON, log the content for debugging
          const text = await response.text();
          console.log("Non-JSON response:", text.substring(0, 200) + "...");
          throw new Error("Server did not return valid JSON. Please try again.");
        }
      } catch (error) {
        console.error("Error parsing registration response:", error);
        throw new Error("Invalid response from server. Please try again.");
      }
    },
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
    isLoggedIn: !!user && (user as any)?.id !== -1,
  };
}