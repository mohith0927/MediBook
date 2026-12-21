import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("token")));

  const persistSession = useCallback((response) => {
    const nextToken = response.data.token;
    localStorage.setItem("token", nextToken);
    setToken(nextToken);
    setUser(response.data.user);
    return response.data;
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return persistSession(response);
  }, [persistSession]);

  const register = useCallback(async (details) => {
    const response = await api.post("/auth/register", details);
    return persistSession(response);
  }, [persistSession]);

  const registerClinic = useCallback(async (details) => {
    const response = await api.post("/auth/register-clinic", details);
    return persistSession(response);
  }, [persistSession]);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) {
      return () => {
        active = false;
      };
    }

    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, logout]);

  const value = useMemo(
    () => ({ user, token, loading, login, register, registerClinic, logout, setUser }),
    [user, token, loading, login, register, registerClinic, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
