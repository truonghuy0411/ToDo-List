interface ThemeTransitionOverlayProps {
    targetMode: "dark" | "light";
}

export function ThemeTransitionOverlay({
    targetMode,
}: ThemeTransitionOverlayProps) {
    const toDark = targetMode === "dark";

    return (
        <div
            aria-hidden="true"
            className={`fixed inset-0 z-[100] pointer-events-none flex flex-col items-center justify-center animate-theme-overlay ${
                toDark
                    ? "bg-gradient-to-b from-zinc-950 via-[#101322] to-zinc-950"
                    : "bg-gradient-to-b from-amber-50 via-[#fffbf0] to-sky-50"
            }`}
        >
            {/* Subtle twinkling stars during night transition */}
            {toDark && (
                <div className="absolute inset-0 overflow-hidden">
                    {[
                        { top: "22%", left: "26%", size: 4, delay: "0s" },
                        { top: "30%", left: "72%", size: 5, delay: "0.2s" },
                        { top: "64%", left: "22%", size: 3, delay: "0.35s" },
                        { top: "68%", left: "76%", size: 4, delay: "0.15s" },
                        { top: "18%", left: "58%", size: 3, delay: "0.4s" },
                        { top: "75%", left: "46%", size: 4, delay: "0.25s" },
                    ].map((star, idx) => (
                        <span
                            key={idx}
                            style={{
                                top: star.top,
                                left: star.left,
                                width: star.size,
                                height: star.size,
                                animationDelay: star.delay,
                            }}
                            className="absolute rounded-full bg-amber-200 animate-twinkle"
                        />
                    ))}
                </div>
            )}

            {/* Centerpiece Sun <-> Moon morphing SVG */}
            <div className="animate-celestial flex flex-col items-center gap-4">
                <svg
                    width="160"
                    height="160"
                    viewBox="0 0 160 160"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="drop-shadow-[0_0_40px_rgba(245,158,11,0.35)]"
                >
                    <defs>
                        <mask id="celestial-crescent-mask">
                            <rect width="160" height="160" fill="white" />
                            <circle
                                cx="98"
                                cy="62"
                                r="32"
                                fill="black"
                                className={
                                    toDark ? "animate-crescent-in" : "animate-crescent-out"
                                }
                            />
                        </mask>
                        <radialGradient id="sunMoonGrad" cx="40%" cy="35%" r="65%">
                            <stop offset="0%" stopColor="#fef08a" />
                            <stop offset="55%" stopColor="#fbbf24" />
                            <stop offset="100%" stopColor="#f59e0b" />
                        </radialGradient>
                    </defs>

                    {/* Sun rays (retract when going dark, bloom when going light) */}
                    <g
                        stroke="#f59e0b"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        className={toDark ? "animate-rays-out" : "animate-rays-in"}
                    >
                        <line x1="80" y1="14" x2="80" y2="28" />
                        <line x1="80" y1="132" x2="80" y2="146" />
                        <line x1="14" y1="80" x2="28" y2="80" />
                        <line x1="132" y1="80" x2="146" y2="80" />
                        <line x1="33" y1="33" x2="43" y2="43" />
                        <line x1="117" y1="117" x2="127" y2="127" />
                        <line x1="127" y1="33" x2="117" y2="43" />
                        <line x1="43" y1="117" x2="33" y2="127" />
                    </g>

                    {/* Main disc with animated crescent cutout mask */}
                    <circle
                        cx="80"
                        cy="80"
                        r="40"
                        fill="url(#sunMoonGrad)"
                        mask="url(#celestial-crescent-mask)"
                    />

                    {/* Expressive eyes & gentle smile on the sunlit/moonlit side */}
                    <g mask="url(#celestial-crescent-mask)">
                        {/* Awake eyes */}
                        <g
                            className={
                                toDark ? "animate-eye-close" : "animate-eye-open"
                            }
                        >
                            <circle cx="66" cy="76" r="3.6" fill="#78350f" />
                            <circle cx="90" cy="76" r="3.6" fill="#78350f" />
                            <circle cx="67.2" cy="74.8" r="1.2" fill="#ffffff" />
                            <circle cx="91.2" cy="74.8" r="1.2" fill="#ffffff" />
                        </g>

                        {/* Sleeping closed-eyelid curves */}
                        <g
                            stroke="#78350f"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            fill="none"
                            className={
                                toDark ? "animate-eye-sleep-in" : "animate-eye-sleep-out"
                            }
                        >
                            <path d="M61 77 Q66 82 71 77" />
                            <path d="M85 77 Q90 82 95 77" />
                        </g>

                        {/* Gentle peaceful smile */}
                        <path
                            d="M71 89 Q78 95 85 89"
                            stroke="#78350f"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            fill="none"
                        />
                    </g>
                </svg>

                <p
                    className={`text-xs font-medium tracking-widest uppercase ${
                        toDark ? "text-amber-200/80" : "text-amber-700/80"
                    }`}
                >
                    {toDark ? "Night Pond" : "Morning Light"}
                </p>
            </div>
        </div>
    );
}
