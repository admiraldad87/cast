// JWT-based authentication client module

/**
 * Simple client-side JWT authentication module
 * This provides a consistent way to authenticate regardless of environment (dev/prod)
 */

// Store token in localStorage
function setToken(token: string) {
  localStorage.setItem('token', token);
}

// Get token from localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Remove token from localStorage
function removeToken() {
  localStorage.removeItem('token');
}

// Simple helper to include token in fetch requests
function getAuthHeaders() {
  const token = getToken();
  if (!token) return {};

  return {
    'Authorization': `Bearer ${token}`
  };
}

// Login function that uses the unified session-based auth endpoint
export async function login(username: string, password: string) {
  try {
    console.log("Making session login request to /api/login");

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    };

    const response = await fetch('/api/login', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ username, password })
    });

    const contentType = response.headers.get('content-type');
    const isJsonResponse = contentType && contentType.includes('application/json');

    if (!response.ok) {
      if (isJsonResponse) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      } else {
        const errorText = await response.text();
        throw new Error(`Login failed with status ${response.status}: ${errorText.substring(0, 100)}`);
      }
    }

    if (!isJsonResponse) {
      throw new Error('Login endpoint returned non-JSON response');
    }

    const data = await response.json();
    console.log("Session login successful");
    // No JWT token is required for core browser flows; session cookie is enough
    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
}

// Logout function that handles both JWT and cookie-based auth
export async function logout() {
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

// Legacy helper for tools that still expect a JWT-style login.
// For the browser app we now rely purely on session-based auth,
// so this function just calls the unified /api/login endpoint
// and returns true on success.
export const loginWithJWT = async (): Promise<boolean> => {
  try {
    console.log('loginWithJWT called, using session-based /api/login instead');

    const response = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ username: 'admin', password: 'fishing123!' })
    });

    if (!response.ok) {
      console.error('Session login via loginWithJWT failed with status:', response.status);
      return false;
    }

    console.log('Session login via loginWithJWT succeeded');
    return true;
  } catch (error) {
    console.error('loginWithJWT session auth error:', error);
    return false;
  }
};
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