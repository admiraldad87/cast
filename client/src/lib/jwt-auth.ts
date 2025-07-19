// JWT-based authentication client module

/**
 * Simple client-side JWT authentication module
 * This provides a consistent way to authenticate regardless of environment (dev/prod)
 */

// Store token in localStorage
function setToken(token: string) {
  localStorage.setItem('auth_token', token);
}

// Get token from localStorage
function getToken() {
  return localStorage.getItem('auth_token');
}

// Remove token from localStorage
function removeToken() {
  localStorage.removeItem('auth_token');
}

// Simple helper to include token in fetch requests
function getAuthHeaders() {
  const token = getToken();
  if (!token) return {};

  return {
    'Authorization': `Bearer ${token}`
  };
}

// Login function that uses both JWT and traditional cookie-based auth
export async function login(username: string, password: string) {
  try {
    // First try the JWT auth endpoint
    console.log("Making JWT login request to /api/auth/login");

    // Create proper headers
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    };

    let jwtError = null;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: headers,
        credentials: 'include',
        body: JSON.stringify({ username, password })
      });

      // Check if we got a JSON response
      const contentType = response.headers.get('content-type');
      const isJsonResponse = contentType && contentType.includes('application/json');

      // If JSON response and successful
      if (isJsonResponse && response.ok) {
        const data = await response.json();
        console.log("JWT login successful, token received:", !!data.token);

        // Store the token for future requests
        if (data.token) {
          setToken(data.token);
        }

        return data;
      }

      // Try to get error details if it's JSON
      if (isJsonResponse) {
        const errorData = await response.json();
        jwtError = new Error(errorData.message || 'JWT login failed');
      } else {
        // If not JSON, get text
        const errorText = await response.text();
        jwtError = new Error(`JWT login failed with status ${response.status}: ${errorText.substring(0, 100)}`);
      }

      console.error("JWT login error:", jwtError);
    } catch (error) {
      console.error("JWT auth error:", error);
      jwtError = error;
    }

    // If JWT auth fails, try traditional login
    console.log("JWT login failed, falling back to traditional login");

    const fallbackResponse = await fetch('/api/login', {
      method: 'POST',
      headers: headers,
      credentials: 'include',
      body: JSON.stringify({ username, password })
    });

    // Check if fallback has a JSON response
    const fallbackContentType = fallbackResponse.headers.get('content-type');
    const isFallbackJsonResponse = fallbackContentType && fallbackContentType.includes('application/json');

    if (!fallbackResponse.ok) {
      if (isFallbackJsonResponse) {
        const errorData = await fallbackResponse.json();
        throw new Error(errorData.message || 'Login failed');
      } else {
        const errorText = await fallbackResponse.text();
        throw new Error(`Login failed with status ${fallbackResponse.status}: ${errorText.substring(0, 100)}`);
      }
    }

    if (!isFallbackJsonResponse) {
      // Unexpected non-JSON response from login endpoint
      throw new Error('Login endpoint returned non-JSON response');
    }

    // Process successful traditional login
    const data = await fallbackResponse.json();
    console.log("Traditional login successful");
    return data;

  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
}

// Logout function that handles both JWT and cookie-based auth
export async function logout() {
  try {
    console.log("Starting logout process...");
    
    // Set logout flag to prevent immediate re-login
    sessionStorage.setItem('logged_out', 'true');
    
    // Clear localStorage tokens first
    removeToken();
    localStorage.removeItem('fishing-app-jwt-token');
    localStorage.removeItem('auth_token');
    localStorage.clear(); // Clear everything to be thorough

    // Call logout endpoint to clear HTTP-only cookies
    await fetch('/api/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include'
    });

    console.log("Logout complete, redirecting...");
    
    // Clear the logout flag after a delay to allow for page reload
    setTimeout(() => {
      sessionStorage.removeItem('logged_out');
    }, 2000);

    // Force page reload to ensure all state is cleared
    window.location.href = '/';

    return { success: true };
  } catch (error) {
    console.error('Logout error:', error);
    
    // Set logout flag even on error
    sessionStorage.setItem('logged_out', 'true');
    
    // Still remove the token even if the request fails
    removeToken();
    localStorage.removeItem('fishing-app-jwt-token');
    localStorage.removeItem('auth_token');
    localStorage.clear();
    
    // Clear the logout flag after a delay
    setTimeout(() => {
      sessionStorage.removeItem('logged_out');
    }, 2000);
    
    // Force reload even on error
    window.location.href = '/';
    
    return { success: false, error };
  }
}

// Get the current user, using JWT if available
export async function getCurrentUser() {
  try {
    // Create the headers object with required properties
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };

    // Add JWT token if available
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/user', {
      method: 'GET',
      headers: headers,
      credentials: 'include'
    });

    if (response.status === 401) {
      // Not authenticated - return null instead of throwing
      return null;
    }

    if (!response.ok) {
      throw new Error('Failed to get user data');
    }

    return await response.json();
  } catch (error) {
    console.error('Get user error:', error);
    throw error;
  }
}

// Add authorization header to fetch requests
export function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = getToken();

  if (!token) {
    return fetch(url, { 
      ...options, 
      credentials: 'include' 
    });
  }

  // Create proper HeadersInit object
  const headers: HeadersInit = {
    ...(options.headers || {}),
    'Authorization': `Bearer ${token}`
  };

  return fetch(url, {
    ...options,
    headers,
    credentials: 'include'
  });
}

export default {
  login,
  logout,
  getCurrentUser,
  fetchWithAuth,
  getToken,
  setToken,
  removeToken
};
// Get stored token
export const getStoredToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('token');
  console.log('🔑 Retrieved token from localStorage:', token ? 'present' : 'missing');
  return token;
};

// Store token
export const storeToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    console.log('🔑 Storing token to localStorage:', token ? 'token received' : 'no token provided');
    localStorage.setItem('token', token);
  }
};

// Remove token - use the existing removeToken function from above
export const removeStoredToken = (): void => {
  if (typeof window !== 'undefined') {
    console.log('🔑 Removing token from localStorage');
    localStorage.removeItem('token');
  }
};
export const loginWithJWT = async (): Promise<boolean> => {
  try {
    console.log('Making login request using JWT authentication');
    console.log('Making JWT login request to /api/auth/login');

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      console.log('JWT login successful, response:', data);
      console.log('JWT login successful, token received:', !!data.token);

      if (data.token) {
        storeToken(data.token);
        // Verify token was stored correctly
        const storedToken = getStoredToken();
        console.log('Token verification after storage:', storedToken ? 'success' : 'failed');
        return true;
      } else {
        console.error('No token in response:', data);
      }
    } else {
      console.error('JWT login failed with status:', response.status);
      const errorData = await response.text();
      console.error('Error response:', errorData);
    }

    console.log('JWT login failed');
    return false;
  } catch (error) {
    console.error('JWT login error:', error);
    return false;
  }
};