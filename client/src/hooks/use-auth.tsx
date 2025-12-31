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
      const response = await fetch("/api/user", {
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

    // For session-based auth, simply ask the server who we are
    fetchUser();
  }, []);

  // JWT-specific login method
  const loginWithJWT = async (token: string) => {
    // Legacy helper kept for compatibility; with session auth,
    // we just refresh the user state from the server.
    console.log("loginWithJWT called, using session-based auth instead");
    await fetchUser();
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

      const data = await response.json();
      const userData = data.user ?? data;
      setUser(userData);
      console.log("Login successful, user authenticated:", userData.username);

      // Fetch fresh user data to ensure all components see updated state
      await fetchUser();

      return userData;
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
      
      // Clear any legacy localStorage tokens used by JWT auth
      localStorage.removeItem('auth_token');
      localStorage.removeItem('fishing-app-jwt-token');
      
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