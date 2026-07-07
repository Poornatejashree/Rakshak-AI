import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: "Admin" | "Investigator" | "Analyst" | "Supervisor";
  is_active: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<UserProfile>;
  logout: () => void;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const response = await api.get<any>("/auth/me");
      const mappedUser: UserProfile = {
        id: response.data.user_id,
        username: response.data.full_name,
        email: response.data.email,
        role: response.data.role,
        is_active: response.data.is_active
      };
      setUser(mappedUser);
      localStorage.setItem("user", JSON.stringify(mappedUser));
    } catch (err) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const cachedUser = localStorage.getItem("user");
    
    if (token) {
      if (cachedUser) {
        setUser(JSON.parse(cachedUser));
        setLoading(false);
        // Refresh profile in background
        fetchProfile();
      } else {
        fetchProfile();
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (username: string, password: string): Promise<UserProfile> => {
    setLoading(true);
    try {
      const response = await api.post("/auth/login", { username, password });
      const { access_token } = response.data;
      
      localStorage.setItem("token", access_token);
      
      // Fetch profile details to fully hydrate user state
      const profileResponse = await api.get<any>("/auth/me");
      const userProfile: UserProfile = {
        id: profileResponse.data.user_id,
        username: profileResponse.data.full_name,
        email: profileResponse.data.email,
        role: profileResponse.data.role,
        is_active: profileResponse.data.is_active
      };
      
      setUser(userProfile);
      localStorage.setItem("user", JSON.stringify(userProfile));
      return userProfile;
    } catch (err: any) {
      logout();
      throw new Error(err.response?.data?.detail || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };


  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setLoading(false);
  };

  const hasRole = (roles: string[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
