import {
  ApiError,
  clearStoredToken,
  getMe,
  loadStoredToken,
  loginAccount,
  logoutAccount,
  persistToken,
  registerAccount,
  type ApiUser,
} from "@/lib/api";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

export type AuthSession = {
  user: ApiUser;
};

type AuthContextType = {
  session: AuthSession | null;
  user: ApiUser | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<ApiUser>;
  register: (name: string, email: string, password: string) => Promise<ApiUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<ApiUser | null>;
  updateUser: (user: ApiUser) => void;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  isAdmin: false,
  login: async () => {
    throw new Error("AuthProvider tidak ditemukan.");
  },
  register: async () => {
    throw new Error("AuthProvider tidak ditemukan.");
  },
  logout: async () => {},
  refreshUser: async () => null,
  updateUser: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const token = await loadStoredToken();
        if (!token) return;

        const me = await getMe();
        if (active) setUser(me);
      } catch {
        await clearStoredToken();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginAccount(email, password);
    await persistToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await registerAccount({ name, email, password });
    await persistToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Token mungkin sudah kedaluwarsa; tetap bersihkan sesi lokal.
    } finally {
      await clearStoredToken();
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<ApiUser | null> => {
    const token = await loadStoredToken();
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const me = await getMe();
      setUser(me);
      return me;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearStoredToken();
        setUser(null);
      }
      throw error;
    }
  }, []);

  const updateUser = useCallback((nextUser: ApiUser) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session: user ? { user } : null,
        user,
        loading,
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
