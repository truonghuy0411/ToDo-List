import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiRequest, clearToken, getToken } from "./api/client";
import { AuthForm } from "./components/AuthForm";
import { TaskBoard } from "./components/TaskBoard";
import { ThemeTransitionOverlay } from "./components/ThemeTransitionOverlay";
import { I18nProvider } from "./i18n";
import type { User } from "./types";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [wakingUp, setWakingUp] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem("goldiedo_theme") === "dark";
  });
  const [transitionTarget, setTransitionTarget] = useState<
    "dark" | "light" | null
  >(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("goldiedo_theme", isDark ? "dark" : "light");
  }, [isDark]);

  function handleToggleTheme() {
    if (transitionTarget) return;
    const nextDark = !isDark;

    // Respect reduced motion preference
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) {
      setIsDark(nextDark);
      return;
    }

    setTransitionTarget(nextDark ? "dark" : "light");
    // Flip theme right at peak overlay opacity for a flicker-free morph
    window.setTimeout(() => {
      setIsDark(nextDark);
    }, 420);
    window.setTimeout(() => {
      setTransitionTarget(null);
    }, 980);
  }

  useEffect(() => {
    async function checkSession() {
      const token = getToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const data = await apiRequest<{ user: User }>("/auth/me");
        setUser(data.user);
      } catch {
        clearToken();
      } finally {
        setCheckingAuth(false);
      }
    }

    checkSession();
  }, []);

  useEffect(() => {
    if (!checkingAuth) {
      setWakingUp(false);
      return;
    }
    const timer = window.setTimeout(() => setWakingUp(true), 3500);
    return () => window.clearTimeout(timer);
  }, [checkingAuth]);

  function handleLogout() {
    clearToken();
    setUser(null);
  }

  if (checkingAuth) {
    const isVi = localStorage.getItem("goldiedo_lang") === "vi";
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-4 workspace-bg">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        {wakingUp && (
          <p className="text-xs text-center text-zinc-500 dark:text-zinc-400 max-w-xs">
            {isVi
              ? "Đang đánh thức server (lần đầu mở sau khi nghỉ mất ~30–50s)..."
              : "Waking up the server (first visit after idle takes ~30–50s)..."}
          </p>
        )}
      </div>
    );
  }

  return (
    <I18nProvider>
      {!user ? (
        <AuthForm
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onAuthSuccess={(loggedInUser) => setUser(loggedInUser)}
        />
      ) : (
        <TaskBoard
          user={user}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onLogout={handleLogout}
        />
      )}
      {transitionTarget && (
        <ThemeTransitionOverlay targetMode={transitionTarget} />
      )}
    </I18nProvider>
  );
}

export default App;