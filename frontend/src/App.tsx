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

  function handleLogout() {
    clearToken();
    setUser(null);
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center workspace-bg">
        <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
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