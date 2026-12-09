import { useEffect, useState } from "react";
import { CheckSquare, Loader2, LogOut } from "lucide-react";
import { apiRequest, clearToken, getToken } from "./api/client";
import { AuthForm } from "./components/AuthForm";
import type { User } from "./types";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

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
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-zinc-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-zinc-900 text-white flex items-center justify-center">
              <CheckSquare className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-sm tracking-tight">Taskflow</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-600">{user.username}</span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <p className="text-sm text-zinc-500">
          Welcome back, <span className="font-medium text-zinc-900">{user.username}</span>. Task board coming next!
        </p>
      </main>
    </div>
  );
}

export default App;