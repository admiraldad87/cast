import { QueryClient } from "@tanstack/react-query";

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  data?: any;
  credentials?: RequestCredentials;
}

/**
 * Make an API request to the server
 * @param url The URL to make the request to
 * @param options Request options
 * @returns The response JSON
 */
export async function apiRequest(url: string, options: ApiRequestOptions = {}) {
  const { 
    method = 'GET', 
    headers = {}, 
    data = undefined, 
    credentials = 'include' 
  } = options;

  // Get token from localStorage if available
  const token = localStorage.getItem('auth_token');
  
  const requestOptions: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-API-Request': 'true',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...headers,
    },
    credentials,
    ...(data !== undefined && { body: JSON.stringify(data) }),
  };

  const response = await fetch(url, requestOptions);

  if (!response.ok) {
    // Try to get detailed error message from response
    let errorMessage;
    try {
      // Clone the response before reading it
      const responseClone = response.clone();
      const errorData = await responseClone.json();
      errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
    } catch (e) {
      errorMessage = `${response.status}: ${response.statusText}`;
    }

    if (response.status === 401) {
      const currentPath = window.location.pathname;
      window.location.href = `/login?ref=${encodeURIComponent(currentPath)}`;
    }

    throw new Error(errorMessage);
  }

  // For DELETE requests that don't return content
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null;
  }

  return response.json();
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }) => {
        // Handle query parameters if they exist in the second element of the queryKey
        let url = queryKey[0] as string;

        if (queryKey.length > 1 && typeof queryKey[1] === 'object') {
          const params = queryKey[1] as Record<string, any>;
          const searchParams = new URLSearchParams();

          // Convert the object to URL search parameters
          Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
              searchParams.append(key, String(value));
            }
          });

          const queryString = searchParams.toString();
          if (queryString) {
            url = `${url}?${queryString}`;
          }

          console.log('Fetching with URL:', url);
        }

        return apiRequest(url);
      },
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: (failureCount, error: any) => {
        if (error?.response?.status === 401) {
          const currentPath = window.location.pathname;
          window.location.href = `/login?ref=${encodeURIComponent(currentPath)}`;
          return false;
        }
        return failureCount < 3;
      },
    },
    mutations: {
      retry: false,
    }
  },
});