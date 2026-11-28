import React, { createContext, useContext, useState, useEffect } from "react";
import { auth } from "@/services/firebaseService";

export interface UserProfile {
  email: string;
  name: string;
  avatar?: string;
  provider?: "google" | "email" | "ghost";
}

interface AuthContextType {
  isAuthenticated: boolean;
  isMockMode: boolean;
  user: UserProfile | null;
  login: (userData?: Partial<UserProfile>) => void;
  logout: () => void;
  toggleMockMode: () => void;
  setMockMode: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem("brandpilot_auth") === "true";
  });
  const [isMockMode, setIsMockModeState] = useState<boolean>(() => {
    return localStorage.getItem("brandpilot-mock-mode") === "true";
  });
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem("brandpilot_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    localStorage.setItem("brandpilot_auth", String(isAuthenticated));
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem("brandpilot-mock-mode", String(isMockMode));
  }, [isMockMode]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("brandpilot_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("brandpilot_user");
    }
  }, [user]);

  const login = (userData?: Partial<UserProfile>) => {
    setIsAuthenticated(true);
    localStorage.setItem("brandpilot_auth", "true");
    if (userData) {
      const nextEmail = userData.email ?? user?.email ?? "user@example.com";
      const nextName =
        userData.name ?? user?.name ?? (nextEmail ? nextEmail.split("@")[0] : "Creator");
      const newUser: UserProfile = {
        email: nextEmail,
        name: nextName,
        avatar: userData.avatar ?? user?.avatar,
        provider: userData.provider ?? user?.provider ?? "email",
      };
      setUser(newUser);
    } else if (!user) {
      setUser({
        email: "creator@brandpilot.ai",
        name: "Creator",
        provider: "google",
      });
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setIsMockModeState(false);
    setUser(null);
    localStorage.removeItem("brandpilot_auth");
    localStorage.removeItem("brandpilot-mock-mode");
    localStorage.removeItem("brandpilot_user");
    void auth.signOut().catch(() => {});
  };

  const toggleMockMode = () => {
    setIsMockModeState((prev) => {
      const next = !prev;
      localStorage.setItem("brandpilot-mock-mode", String(next));
      if (next && !user) {
        setUser({
          email: "ghost@brandpilot.ai",
          name: "Ghost Creator",
          provider: "ghost",
        });
      }
      return next;
    });
  };

  const setMockMode = (value: boolean) => {
    setIsMockModeState(value);
    localStorage.setItem("brandpilot-mock-mode", String(value));
    if (value && !user) {
      setUser({
        email: "ghost@brandpilot.ai",
        name: "Ghost Creator",
        provider: "ghost",
      });
    }
  };

  const isUserAuthenticated = isAuthenticated || isMockMode;

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: isUserAuthenticated,
        isMockMode,
        user,
        login,
        logout,
        toggleMockMode,
        setMockMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
