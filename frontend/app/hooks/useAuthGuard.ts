"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { clearToken, decodeToken, getToken, homeForRole, setFlash } from "../lib/auth";

const noSubscribe = () => () => {};

// Jaga halaman per role. Token berlaku 5 menit; saat habis -> logout otomatis.
export function useAuthGuard(requiredRole: "admin" | "customer", expiredMessage: string) {
  const router = useRouter();
  // Token ada di memori; server/hydration selalu null (lalu redirect ke login).
  const token = useSyncExternalStore(noSubscribe, getToken, () => null);
  const payload = useMemo(() => decodeToken(token), [token]);
  const user = payload && payload.role === requiredRole ? payload : null;

  const logout = useCallback(() => {
    clearToken();
    router.replace("/");
  }, [router]);

  const expire = useCallback(() => {
    clearToken();
    setFlash(expiredMessage);
    router.replace("/");
  }, [router, expiredMessage]);

  useEffect(() => {
    if (!payload) {
      router.replace("/");
      return;
    }
    if (payload.role !== requiredRole) {
      router.replace(homeForRole(payload.role));
      return;
    }
    const remaining = payload.exp * 1000 - Date.now();
    if (remaining <= 0) {
      expire();
      return;
    }
    const timer = setTimeout(expire, Math.min(remaining, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [payload, requiredRole, expire, router]);

  return { user, logout, expire };
}
