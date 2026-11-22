"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api, getAuthToken, setAuthToken, removeAuthToken } from "@/lib/api";

export interface User {
  id: number;
  email: string;
  full_name?: string;
  role: "user" | "admin";
  created_at?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = getAuthToken();
    if (savedToken) {
      setToken(savedToken);
      const savedUser = localStorage.getItem("medicheck_user");
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          // ignore
        }
      }
      // Revalidate in background
      api.auth
        .me()
        .then((u) => {
          setUser(u);
          localStorage.setItem("medicheck_user", JSON.stringify(u));
        })
        .catch(() => {
          // If expired or network offline, keep cached demo user or clear
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      // Auto-initialize real JWT session for demo researcher
      api.auth
        .login({ email: "demo@medicheck.ai", password: "Demo@123" })
        .then((res) => {
          setAuthToken(res.access_token);
          setToken(res.access_token);
          setUser(res.user);
          localStorage.setItem("medicheck_user", JSON.stringify(res.user));
        })
        .catch(() => {
          const defaultDemoUser: User = {
            id: 2,
            email: "demo@medicheck.ai",
            full_name: "Demo Researcher",
            role: "user",
          };
          setUser(defaultDemoUser);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.login({ email, password: pass });
      setAuthToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      localStorage.setItem("medicheck_user", JSON.stringify(res.user));
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, pass: string, name?: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.register({ email, password: pass, full_name: name });
      setAuthToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      localStorage.setItem("medicheck_user", JSON.stringify(res.user));
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    removeAuthToken();
    setToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token || !!user,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
