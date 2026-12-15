import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, Moon, Sun } from "lucide-react";
import { API_BASE_URL, apiRequest, setToken } from "../api/client";
import { useI18n } from "../i18n";
import type { User } from "../types";
import { AmbientGoldfishBg } from "./AmbientGoldfishBg";
import { GoldieMascot } from "./GoldieMascot";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

declare global {
    interface Window {
        google?: {
            accounts: {
                id: {
                    initialize: (config: {
                        client_id: string;
                        callback: (response: { credential?: string }) => void;
                    }) => void;
                    renderButton: (
                        parent: HTMLElement,
                        options: Record<string, unknown>
                    ) => void;
                };
            };
        };
    }
}

interface AuthFormProps {
    isDark: boolean;
    onToggleTheme: () => void;
    onAuthSuccess: (user: User) => void;
}

export function AuthForm({ isDark, onToggleTheme, onAuthSuccess }: AuthFormProps) {
    const { lang, t, toggleLang } = useI18n();
    const [mode, setMode] = useState<"login" | "register">("login");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [wakingUp, setWakingUp] = useState(false);
    const googleBtnRef = useRef<HTMLDivElement | null>(null);

    // Pre-warm the cloud backend as soon as the user lands on the auth screen
    useEffect(() => {
        fetch(`${API_BASE_URL}/ping`).catch(() => {});
    }, []);

    // Show a helpful notice if cold-start wake-up takes longer than 3.5s
    useEffect(() => {
        if (!loading) {
            setWakingUp(false);
            return;
        }
        const timer = window.setTimeout(() => setWakingUp(true), 3500);
        return () => window.clearTimeout(timer);
    }, [loading]);

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return;

        let cancelled = false;

        async function handleGoogleCredential(credential: string) {
            setError(null);
            setLoading(true);
            try {
                const data = await apiRequest<{ token: string; user: User }>(
                    "/auth/google",
                    {
                        method: "POST",
                        body: JSON.stringify({ credential }),
                    }
                );
                setToken(data.token);
                onAuthSuccess(data.user);
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : "Google sign-in failed"
                );
            } finally {
                setLoading(false);
            }
        }

        function initButton() {
            if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) {
                return;
            }
            googleBtnRef.current.innerHTML = "";
            window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID!,
                callback: (response) => {
                    if (response.credential) {
                        void handleGoogleCredential(response.credential);
                    }
                },
            });
            window.google.accounts.id.renderButton(googleBtnRef.current, {
                type: "standard",
                theme: isDark ? "filled_black" : "outline",
                size: "large",
                text: "continue_with",
                shape: "pill",
                width: 320,
                locale: lang,
            });
        }

        if (window.google?.accounts?.id) {
            initButton();
        } else {
            const existingScript = document.querySelector<HTMLScriptElement>(
                'script[src="https://accounts.google.com/gsi/client"]'
            );
            if (existingScript) {
                existingScript.addEventListener("load", initButton);
            } else {
                const script = document.createElement("script");
                script.src = "https://accounts.google.com/gsi/client";
                script.async = true;
                script.defer = true;
                script.onload = initButton;
                document.head.appendChild(script);
            }
        }

        return () => {
            cancelled = true;
        };
    }, [isDark, lang, onAuthSuccess]);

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
                body: JSON.stringify({ identifier: email.trim(), password }),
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
        <div className="relative min-h-screen flex items-center justify-center px-4 py-10 workspace-bg overflow-hidden">
            {/* Live aquarium background */}
            <AmbientGoldfishBg />

            {/* Top-right language + theme controls */}
            <div className="fixed top-5 right-5 z-20 inline-flex items-center gap-1 p-1 rounded-full bg-white/85 dark:bg-zinc-900/85 border border-zinc-200/80 dark:border-zinc-800 shadow-sm backdrop-blur-md">
                <button
                    type="button"
                    onClick={toggleLang}
                    title={lang === "en" ? "Chuyển sang Tiếng Việt" : "Switch to English"}
                    aria-label="Toggle language"
                    className="px-2.5 py-1.5 rounded-full text-xs font-bold tracking-wide text-zinc-700 dark:text-zinc-200 hover:bg-amber-50 dark:hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-400 transition cursor-pointer"
                >
                    {lang === "vi" ? "VI" : "EN"}
                </button>
                <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-800" />
                <button
                    type="button"
                    onClick={onToggleTheme}
                    title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                    aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                    className="p-2 rounded-full text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                    {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                </button>
            </div>

            <div className="relative z-10 w-full max-w-sm">
                {/* Brand header with animated Goldie as logo */}
                <div className="flex flex-col items-center mb-6">
                    <div className="flex items-center gap-2">
                        <GoldieMascot mood={error ? "angry" : "happy"} size="sm" />
                        <span className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                            GoldieDo
                        </span>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {t.tagline}
                    </p>
                </div>

                {/* Glassmorphism auth card */}
                <div className="bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 shadow-xl shadow-zinc-900/5 dark:shadow-black/30">
                    <div className="mb-5">
                        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                            {mode === "login" ? t.welcomeBack : t.createPond}
                        </h1>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {mode === "login" ? t.loginSubtitle : t.registerSubtitle}
                        </p>
                    </div>

                    {error && (
                        <div
                            role="alert"
                            className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300"
                        >
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === "register" && (
                            <div>
                                <label
                                    htmlFor="auth-username"
                                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                                >
                                    {t.username}
                                </label>
                                <input
                                    id="auth-username"
                                    type="text"
                                    required
                                    autoComplete="username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="truonghuy"
                                    className="w-full px-3.5 py-2.5 text-sm bg-white/90 dark:bg-zinc-950/80 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-200 dark:border-zinc-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500 transition"
                                />
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="auth-email"
                                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                            >
                                {mode === "login" ? t.emailOrUsername : t.email}
                            </label>
                            <input
                                id="auth-email"
                                type={mode === "login" ? "text" : "email"}
                                required
                                autoComplete={mode === "login" ? "username" : "email"}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder={
                                    mode === "login"
                                        ? t.emailOrUsernamePlaceholder
                                        : "name@example.com"
                                }
                                className="w-full px-3.5 py-2.5 text-sm bg-white/90 dark:bg-zinc-950/80 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-200 dark:border-zinc-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500 transition"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="auth-password"
                                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                            >
                                {t.password}
                            </label>
                            <div className="relative">
                                <input
                                    id="auth-password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    minLength={6}
                                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white/90 dark:bg-zinc-950/80 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-200 dark:border-zinc-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500 transition"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-md transition cursor-pointer"
                                >
                                    {showPassword ? (
                                        <EyeOff className="w-4 h-4" />
                                    ) : (
                                        <Eye className="w-4 h-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-sm shadow-amber-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {mode === "login" ? t.signIn : t.createAccount}
                        </button>

                        {wakingUp && (
                            <p className="text-xs text-center text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/25 rounded-lg px-3 py-2">
                                {t.wakingServer}
                            </p>
                        )}
                    </form>

                    {GOOGLE_CLIENT_ID && (
                        <>
                            <div className="my-4 flex items-center gap-3">
                                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                                <span className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                                    {t.orContinueWith}
                                </span>
                                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                            </div>
                            <div className="flex justify-center">
                                <div ref={googleBtnRef} />
                            </div>
                        </>
                    )}

                    <div className="mt-5 pt-4 border-t border-zinc-200/70 dark:border-zinc-800 text-center text-sm text-zinc-500 dark:text-zinc-400">
                        {mode === "login" ? (
                            <>
                                {t.noAccount}{" "}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMode("register");
                                        setError(null);
                                    }}
                                    className="font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                                >
                                    {t.signUp}
                                </button>
                            </>
                        ) : (
                            <>
                                {t.haveAccount}{" "}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMode("login");
                                        setError(null);
                                    }}
                                    className="font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                                >
                                    {t.signIn}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
