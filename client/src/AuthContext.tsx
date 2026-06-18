import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";
import type { Profile, User } from "./types";

type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    if (!getToken()) {
      setLoading(false);
      return;
    }

    try {
      const data = await api<{ user: User; profile: Profile | null }>("/auth/me");
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      clearToken();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function login(email: string, password: string) {
    const data = await api<{ token: string; user: User; profile: Profile | null }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    setToken(data.token);
    setUser(data.user);
    setProfile(data.profile);
  }

  async function register(name: string, email: string, password: string) {
    const data = await api<{ token: string; user: User; profile: Profile | null }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password })
    });
    setToken(data.token);
    setUser(data.user);
    setProfile(data.profile);
  }

  function logout() {
    clearToken();
    setUser(null);
    setProfile(null);
  }

  const value = useMemo(() => ({ user, profile, loading, login, register, logout, refresh }), [user, profile, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
