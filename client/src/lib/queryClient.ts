import { QueryClient } from "@tanstack/react-query";

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  data?: any;
  credentials?: RequestCredentials;
}

/**
 * Make an API request to the server
 * @param methodOrUrl The HTTP method or URL
 * @param urlOrData The URL (if method specified) or request data
 * @param dataOrOptions The request data (if method and URL specified) or options
 * @returns The response or response JSON
 */
export async function apiRequest(
  methodOrUrl: string, 
  urlOrData?: string | ApiRequestOptions | any,
  dataOrOptions?: ApiRequestOptions | any
): Promise<Response | any> {
  let method: string = 'GET';
  let url: string = '';
  let options: ApiRequestOptions = {};
  let data: any = undefined;
  
  // Handle different function signatures:
  // 1. apiRequest(url, options)
  // 2. apiRequest(method, url, data)
  // 3. apiRequest(method, url, options)
  
  // If first parameter is a valid HTTP method
  if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(methodOrUrl.toUpperCase())) {
    method = methodOrUrl.toUpperCase();
    url = urlOrData as string;
    
    // Check if third parameter is options object or data
    if (dataOrOptions && typeof dataOrOptions === 'object') {
      if ('headers' in dataOrOptions || 'credentials' in dataOrOptions) {
        // It's options with possibly data included
        options = dataOrOptions;
        data = dataOrOptions.data;
      } else {
        // It's just data
        data = dataOrOptions;
        options = {};
      }
    }
  } else {
    // First parameter is URL
    url = methodOrUrl;
    options = (urlOrData as ApiRequestOptions) || {};
    method = options.method || 'GET';
    data = options.data;
  }
  
  // Extract options
  const { 
    headers = {}, 
    credentials = 'include' 
  } = options;

  // Get token from localStorage if available
  const token = localStorage.getItem('auth_token');
  
  // Make sure we include the token in all requests
  const requestOptions: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-API-Request': 'true',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...headers,
    },
    credentials,
    ...(data !== undefined && { body: JSON.stringify(data) }),
  };
  
  // Log request info for debugging
  console.log(`API Request: ${method} ${url}`);
  console.log('Token available:', !!token);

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

    if (response.status === 401 || response.status === 403) {
      // Check if user has explicitly logged out - if so, don't try to refresh
      const loggedOut = sessionStorage.getItem('logged_out');
      if (loggedOut) {
        console.log('User logged out, skipping token refresh');
        throw new Error(errorMessage);
      }
      
      // Try to refresh token automatically only if user hasn't logged out
      try {
        const refreshResponse = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          }
        });
        
        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          if (refreshData.token) {
            localStorage.setItem('auth_token', refreshData.token);
            // Retry the original request with new token
            const retryResponse = await fetch(url, {
              ...requestOptions,
              headers: {
                ...requestOptions.headers,
                'Authorization': `Bearer ${refreshData.token}`
              }
            });
            if (retryResponse.ok) {
              return retryResponse.json();
            }
          }
        }
      } catch (refreshError) {
        console.log('Token refresh failed:', refreshError);
      }
      
      // Don't use hard redirects - they cause refresh loops
      console.log('Authentication error detected, but not redirecting to prevent loops');
    }

    throw new Error(errorMessage);
  }

  // Try to parse JSON response if content-type indicates JSON
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }
  
  // For non-JSON responses, return the Response object
  return response;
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

        const response = await apiRequest(url);
        
        // If the response is a Response object, parse its JSON
        if (response instanceof Response) {
          if (response.status === 204 || response.headers.get('content-length') === '0') {
            return null;
          }
          return await response.json();
        }
        
        return response;
      },
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: (failureCount, error: any) => {
        if (error?.response?.status === 401) {
          // Don't use hard redirects - they cause refresh loops
          console.log('Query retry: Authentication error detected, not redirecting');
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