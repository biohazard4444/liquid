import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { validateToken, clearAuthSession, logout } from "@/lib/admin/auth";
import { setUserRole } from "@/lib/api/client";
import { STORAGE_KEYS } from "@/constants/storage-keys";

interface UseAuthCheckOptions {
  allowedRoles?: string[];
  redirectIfRole?: string;
  redirectTo?: string;
}

interface UseAuthCheckResult {
  isAuth: boolean;
  checking: boolean;
  userRole: string | null;
  handleLogin: () => void;
  handleLogout: () => void;
}

/**
 * Shared auth check hook for admin and worker pages.
 * Validates token via httpOnly cookie and manages auth state.
 */
export function useAuthCheck(options: UseAuthCheckOptions = {}): UseAuthCheckResult {
  const { allowedRoles, redirectIfRole, redirectTo } = options;
  const router = useRouter();
  const [isAuth, setIsAuth] = useState(false);
  const [checking, setChecking] = useState(true);
  const [userRole, setUserRoleState] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const auth = sessionStorage.getItem(STORAGE_KEYS.AUTH);
    const role = sessionStorage.getItem(STORAGE_KEYS.ROLE);

    // Redirect if role matches redirectIfRole (e.g., WORKER → /worker)
    if (auth === "true" && redirectIfRole && role === redirectIfRole) {
      setChecking(false);
      router.replace(redirectTo || "/");
      return;
    }

    // Redirect if role is not in allowedRoles (e.g., non-WORKER → /admin)
    // Clear client state — server tokens will expire naturally (15 min access, 7 days refresh).
    // Do NOT call logout() here: it's async and can race with the next login,
    // clearing freshly-set cookies from the new session.
    if (auth === "true" && allowedRoles && !allowedRoles.includes(role || "")) {
      clearAuthSession();
      setChecking(false);
      router.replace("/login");
      return;
    }

    if (auth === "true") {
      // Token is in httpOnly cookie — validate via API
      validateToken(role ?? undefined).then((valid) => {
        if (cancelled) return;
        if (!valid) {
          setUserRole(null);
          clearAuthSession();
        }
        setIsAuth(valid);
        setUserRoleState(valid ? role : null);
        setChecking(false);
      });
    } else {
      setIsAuth(false);
      setChecking(false);
    }

    return () => { cancelled = true; };
  }, [router]);

  const handleLogin = () => {
    const role = sessionStorage.getItem(STORAGE_KEYS.ROLE);
    setUserRoleState(role);
    setIsAuth(true);

    // Re-check role after login — redirect if role doesn't belong here
    if (redirectIfRole && role === redirectIfRole) {
      router.replace(redirectTo || "/");
    } else if (allowedRoles && !allowedRoles.includes(role || "")) {
      router.replace(redirectTo || "/");
    }
  };

  const handleLogout = async () => {
    await logout();
    setIsAuth(false);
  };

  return { isAuth, checking, userRole, handleLogin, handleLogout };
}
