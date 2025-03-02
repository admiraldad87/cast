import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from "@db/schema";
import { useLocation } from 'wouter';

// Extended user type with role property
export type ExtendedUser = User & {
  role?: 'guest' | 'user' | 'creator' | 'admin';
};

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

async function fetchUser(): Promise<ExtendedUser | null> {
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
        role: 'guest',
        emailVerified: false
      } as ExtendedUser;
    }

    if (response.status >= 500) {
      throw new Error(`${response.status}: ${response.statusText}`);
    }

    throw new Error(`${response.status}: ${await response.text()}`);
  }

  // Add role information to the user object
  const userData = await response.json();
  const userWithRole: ExtendedUser = {
    ...userData,
    role: userData.isAdmin ? 'admin' : 'user'
  };
  
  return userWithRole;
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
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
        credentials: 'include',
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message);
      }

      const data: LoginResponse = await response.json();
      return data;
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
  };
}