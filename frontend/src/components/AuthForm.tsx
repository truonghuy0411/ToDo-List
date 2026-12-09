import { useState, type FormEvent } from "react";
import { CheckSquare, Loader2 } from "lucide-react";
import { apiRequest, setToken } from "../api/client";
import type { User } from "../types";

interface AuthFormProps {
    onAuthSuccess: (user: User) => void;
}

export function AuthForm({ onAuthSuccess }: AuthFormProps) {
    const [mode, setMode] = useState<"login" | "register">("login");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            if (mode === "register") {
                await apiRequest("/auth/register", {
                    method: "POST",
                    body: JSON.stringify({ username, email, password }),
                });
            }

            const data = await apiRequest<{ token: string; user: User }>("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });

            setToken(data.token);
            onAuthSuccess(data.user);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Authentication failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-zinc-50">
            <div className="w-full max-w-sm">
                <div className="flex items-center gap-2.5 mb-8 justify-center">
                    <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center">
                        <CheckSquare className="w-4 h-4" />
                    </div>
                    <span className="text-lg font-semibold tracking-tight text-zinc-900">
                        Taskflow
                    </span>
                </div>

                <div className="bg-white border border-zinc-200/80 rounded-xl p-6 shadow-xs">
                    <div className="mb-6">
                        <h1 className="text-lg font-semibold text-zinc-900">
                            {mode === "login" ? "Sign in to your account" : "Create an account"}
                        </h1>
                        <p className="text-sm text-zinc-500 mt-1">
                            {mode === "login"
                                ? "Enter your credentials to manage your tasks."
                                : "Get started with your personal workspace."}
                        </p>
                    </div>

                    {error && (
                        <div className="mb-4 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === "register" && (
                            <div>
                                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                    Username
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="truonghuy"
                                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition"
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                Email
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@example.com"
                                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                Password
                            </label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {mode === "login" ? "Sign in" : "Create account"}
                        </button>
                    </form>

                    <div className="mt-5 pt-5 border-t border-zinc-100 text-center text-sm text-zinc-500">
                        {mode === "login" ? (
                            <>
                                Don&apos;t have an account?{" "}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMode("register");
                                        setError(null);
                                    }}
                                    className="font-medium text-zinc-900 hover:underline cursor-pointer"
                                >
                                    Sign up
                                </button>
                            </>
                        ) : (
                            <>
                                Already have an account?{" "}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMode("login");
                                        setError(null);
                                    }}
                                    className="font-medium text-zinc-900 hover:underline cursor-pointer"
                                >
                                    Sign in
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}