import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from "@db/schema";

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
    const response = await fetch('/api/user', {
      credentials: 'include'
    });

    if (!response.ok) {
      if (response.status === 401) {
        return null;
      }

      const errorText = await response.text();
      throw new Error(`${response.status}: ${errorText}`);
    }

    return response.json();
  } catch (error) {
    console.error("Error fetching user:", error); //Added logging for debugging
    return null; //Return null on error to avoid crashing the app
  }
}

export function useUser() {
  const queryClient = useQueryClient();

  const { data: user, error, isLoading } = useQuery<User | null, Error>({
    retry: (failureCount, error) => {
      return failureCount < 3 && error.message !== 'Not logged in';
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    queryKey: ['user'],
    queryFn: fetchUser,
    staleTime: Infinity,
    retry: false,
    onError: (err) => {
      console.error("Query error:", err); //Added error logging for debugging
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
    onError: (err) => {
      console.error("Login mutation error:", err); //Added error logging for debugging
    }
  });

  const logoutMutation = useMutation({
    mutationFn: () => handleRequest('/api/logout', 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (err) => {
      console.error("Logout mutation error:", err); //Added error logging for debugging
    }
  });

  const registerMutation = useMutation({
    mutationFn: (userData: Pick<User, 'username' | 'password' | 'email'>) => 
      handleRequest('/api/register', 'POST', userData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (err) => {
      console.error("Register mutation error:", err); //Added error logging for debugging
    }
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