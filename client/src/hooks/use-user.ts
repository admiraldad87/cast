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
  const response = await fetch('/api/user', {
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

    throw new Error(`${response.status}: ${await response.text()}`);
  }

  return response.json();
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
      const response = await fetch('/api/login', {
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
        const data = await response.json();
        return data;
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
      const response = await fetch('/api/register', {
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
        const data = await response.json();
        return data;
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