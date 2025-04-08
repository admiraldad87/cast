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
    const response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
    });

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

async function fetchUser(): Promise<User | null> {
  try {
    // Get the current origin - this should normally be the Vite dev server
    const origin = window.location.origin;
    
    // Build API URL explicitly with the port used by the API server
    // Directly use port 5000 which is what our Express server should be running on
    const apiUrl = `${origin}/api/user`;
    
    console.log("Fetching user from:", apiUrl);
    const response = await fetch(apiUrl, {
      credentials: 'include',
      headers: {
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest' // Some servers use this to detect AJAX
      }
    });

    // Check for non-JSON response
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      console.error("Non-JSON response from /api/user endpoint");
      const content = await response.text();
      console.error("Response content:", content.substring(0, 200)); // Log first 200 chars
      throw new Error("Non-JSON response from server");
    }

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
          firstCollectionBonusReceived: false
        };
      }

      if (response.status >= 500) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }

      throw new Error(`${response.status}: ${await response.text()}`);
    }

    return response.json();
  } catch (error) {
    console.error("Error fetching user:", error);
    throw error;
  }
}

export function useUser() {
  const queryClient = useQueryClient();
  const location = useLocation();

  const { data: user, error, isLoading } = useQuery<User | null, Error>({
    queryKey: ['user'],
    queryFn: fetchUser,
    staleTime: Infinity,
    retry: false,
    onError: (error: any) => {
      console.error('Data fetching error:', error);
      if (error?.response?.status === 401) {
        const currentPath = location[0] || window.location.pathname;
        window.location.href = `/login?ref=${encodeURIComponent(currentPath)}`;
      }
    }
  });

  const loginMutation = useMutation({
    mutationFn: async (userData: Pick<User, 'username' | 'password'>) => {
      console.log("Making POST request to:", '/api/login');
      
      try {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest' // Some servers use this to detect AJAX
          },
          body: JSON.stringify(userData),
          credentials: 'include',
        });
  
        // Check for non-JSON response
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          console.error("Non-JSON response from login endpoint");
          const content = await response.text();
          console.error("Response content:", content.substring(0, 200)); 
          throw new Error("Non-JSON response from server");
        }
  
        if (!response.ok) {
          const message = await response.text();
          throw new Error(message);
        }
  
        const data: LoginResponse = await response.json();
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
      console.log("Making POST request to:", '/api/logout');
      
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