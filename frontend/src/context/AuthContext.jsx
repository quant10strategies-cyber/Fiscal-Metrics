import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api, { formatApiError } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch (e) {
      setUser(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (email, password, mfaCode) => {
    const { data } = await api.post("/auth/login", { email, password, mfa_code: mfaCode || undefined });
    if (data.mfa_required) return data;
    setUser(data);
    return data;
  };

  const mfaLoginVerify = async (tempToken, code) => {
    const { data } = await api.post("/auth/mfa/login-verify", { temp_token: tempToken, code });
    setUser(data);
    return data;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post("/auth/register", { name, email, password });
    setUser(data);
    return data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {}
    setUser(false);
  };

  const isAdminTier = user && user.role && user.role !== "user";

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, mfaLoginVerify, isAdminTier, refresh: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export { formatApiError };
