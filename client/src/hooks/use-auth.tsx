import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface User {
  id: number;
  username: string;
  email: string;
  isAdmin: boolean;
  avatarUrl: string | null;
  emailVerified: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  loginWithJWT: (token: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  loginWithJWT: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = async () => {
    try {
      console.log("Fetching user from API endpoint: /api/user");
      
      // Include JWT token in the request if it exists
      const token = localStorage.getItem('auth_token');
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch("/api/user", {
        headers,
        credentials: "include",
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          console.log("User authentication failed (401), clearing user state");
          setUser(null);
          return null;
        }
        throw new Error("Failed to fetch user data");
      }

      const userData = await response.json();
      console.log("User data received successfully");
      setUser(userData);
      return userData;
    } catch (error) {
      console.error("Error fetching user:", error);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Check for JWT token on startup and load user if present
  useEffect(() => {
    // Check if user was recently logged out (prevent immediate re-login)
    const loggedOut = sessionStorage.getItem('logged_out');
    if (loggedOut) {
      console.log("User recently logged out, skipping auto-authentication");
      setIsLoading(false);
      return;
    }
    
    const token = localStorage.getItem('auth_token');
    
    if (token) {
      console.log("Found JWT token on startup, attempting to authenticate");
      // Use loginWithJWT instead of fetchUser for more reliable token-based auth
      loginWithJWT(token).catch(error => {
        console.error("Auto-login failed:", error);
        setIsLoading(false);
      });
    } else {
      console.log("No JWT token found on startup");
      setIsLoading(false);
    }
  }, []);

  // JWT-specific login method
  const loginWithJWT = async (token: string) => {
    console.log("Making login request using JWT authentication");
    setIsLoading(true);
    
    try {
      console.log("Making JWT login request to /api/auth/login");
      // Store the token in localStorage
      localStorage.setItem('auth_token', token);
      
      // Make a direct request with the token header to get user data
      const response = await fetch("/api/user", {
        headers: {
          "Authorization": `Bearer ${token}`
        },
        credentials: "include"
      });
      
      if (!response.ok) {
        throw new Error("Failed to authenticate with token");
      }
      
      const userData = await response.json();
      if (!userData) {
        throw new Error("No user data returned from authentication");
      }
      
      // Directly set the user in state
      setUser(userData);
      console.log("JWT login successful, user authenticated:", userData.username);
      return userData;
    } catch (error) {
      console.error("JWT login error:", error);
      // Clean up on failure
      localStorage.removeItem('auth_token');
      setUser(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: { username: string; password: string }) => {
    setIsLoading(true);
    try {
      // Try main login endpoint first
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: credentials.username,
          password: credentials.password,
          rememberMe: false
        }),
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Login failed");
      }

      // Get token from the response
      const data = await response.json();
      if (data.token) {
        // Store token and authenticate user immediately
        localStorage.setItem('auth_token', data.token);
        setUser(data.user);
        console.log("Login successful, user authenticated:", data.user.username);
        
        // Fetch fresh user data to ensure all components see updated state
        await fetchUser();
        
        return data.user;
      } else {
        throw new Error("No authentication token received");
      }
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      console.log("Starting logout process...");
      
      // Set logout flag to prevent immediate re-login
      sessionStorage.setItem('logged_out', 'true');
      
      // Clear ALL localStorage tokens
      localStorage.removeItem('auth_token');
      localStorage.removeItem('fishing-app-jwt-token');
      localStorage.clear(); // Clear everything to be thorough
      
      // Clear user state immediately
      setUser(null);
      
      // Call logout endpoint to clear HTTP-only cookies
      await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log("Logout complete, redirecting...");
      
      // Clear the logout flag after a delay to allow for page reload
      setTimeout(() => {
        sessionStorage.removeItem('logged_out');
      }, 2000);
      
      // Force reload to ensure all state is cleared
      window.location.href = '/';
      
    } catch (error) {
      console.error("Logout error:", error);
      // Even if the server request fails, clear local state
      setUser(null);
      // Force reload to ensure clean state
      window.location.href = '/';
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    setIsLoading(true);
    await fetchUser();
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
        loginWithJWT,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

export default useAuth;