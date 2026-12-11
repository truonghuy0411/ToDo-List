export type GoldieMood = "happy" | "focused" | "angry";

interface GoldieMascotProps {
    mood: GoldieMood;
    size?: "xs" | "sm" | "md";
}

export function GoldieMascot({ mood, size = "sm" }: GoldieMascotProps) {
    const isAngry = mood === "angry";
    const dimensions =
        size === "xs"
            ? "w-10 h-8"
            : size === "sm"
              ? "w-14 h-12"
              : "w-20 h-16";

    const bodyFill = isAngry ? "#ef4444" : "#f59e0b";
    const bellyFill = isAngry ? "#fca5a5" : "#fde68a";
    const finFill = isAngry ? "#dc2626" : "#d97706";
    const bubbleStroke = isAngry ? "#f43f5e" : "#38bdf8";

    return (
        <svg
            viewBox="0 0 80 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`${dimensions} shrink-0 overflow-visible`}
            aria-label={`Goldie is ${mood}`}
        >
            {/* Rising water bubbles */}
            <circle
                cx="66"
                cy="24"
                r="2.4"
                stroke={bubbleStroke}
                strokeWidth="1.4"
                className="animate-goldie-bubble-1"
            />
            <circle
                cx="71"
                cy="18"
                r="1.7"
                stroke={bubbleStroke}
                strokeWidth="1.3"
                className="animate-goldie-bubble-2"
            />

            {/* Angry vein mark when overdue */}
            {isAngry && (
                <g
                    stroke="#dc2626"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    className="animate-goldie-angry"
                >
                    <path d="M56 10 L59 13 L56 16" />
                    <path d="M64 10 L61 13 L64 16" />
                </g>
            )}

            {/* Main fish body group */}
            <g className={isAngry ? "animate-goldie-angry" : "animate-goldie-swim"}>
                {/* Animated tail */}
                <g
                    className={
                        isAngry ? "animate-goldie-tail-fast" : "animate-goldie-tail"
                    }
                >
                    <path
                        d="M24 32 C16 22, 8 20, 6 26 C11 30, 11 34, 6 38 C8 44, 16 42, 24 32 Z"
                        fill={finFill}
                        opacity="0.92"
                    />
                </g>

                {/* Top dorsal fin */}
                <path
                    d="M32 20 C38 11, 48 11, 52 21 Z"
                    fill={finFill}
                />

                {/* Bottom fin */}
                <path
                    d="M36 44 C39 50, 46 50, 49 44 Z"
                    fill={finFill}
                    opacity="0.85"
                />

                {/* Plump goldfish body */}
                <ellipse cx="44" cy="32" rx="20" ry="14" fill={bodyFill} />

                {/* Soft belly highlight */}
                <path
                    d="M30 35 C34 43, 52 44, 59 36 C51 40, 38 40, 30 35 Z"
                    fill={bellyFill}
                    opacity="0.85"
                />

                {/* Side pectoral fin */}
                <path
                    d="M41 34 C36 37, 36 42, 43 41 C45 39, 44 35, 41 34 Z"
                    fill={bellyFill}
                    opacity="0.9"
                />

                {/* Eye */}
                <circle cx="54" cy="29" r="3.4" fill="#ffffff" />
                <circle cx="55" cy="29" r="1.9" fill="#18181b" />
                <circle cx="55.6" cy="28.3" r="0.6" fill="#ffffff" />

                {/* Expression: angry eyebrow + frown vs happy smile vs focused */}
                {isAngry ? (
                    <>
                        <path
                            d="M50 24.5 L58.5 27"
                            stroke="#7f1d1d"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                        />
                        <path
                            d="M57 37 Q60 34.5 62.5 36.5"
                            stroke="#7f1d1d"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            fill="none"
                        />
                    </>
                ) : mood === "focused" ? (
                    <path
                        d="M57 35.5 L62 35.5"
                        stroke="#92400e"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                ) : (
                    <>
                        {/* Cute rosy cheek */}
                        <ellipse
                            cx="51.5"
                            cy="33.5"
                            rx="2.2"
                            ry="1.2"
                            fill="#fb7185"
                            opacity="0.5"
                        />
                        {/* Gentle smile */}
                        <path
                            d="M57.5 34.8 Q60 37 62.5 34.8"
                            stroke="#92400e"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            fill="none"
                        />
                    </>
                )}
            </g>
        </svg>
    );
}
