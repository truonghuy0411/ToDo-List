interface CelebrationBubblesProps {
    active: boolean;
}

const BUBBLES = [
    { left: "10%", size: 18, delay: "0s", duration: "1.6s" },
    { left: "18%", size: 12, delay: "0.15s", duration: "1.4s" },
    { left: "27%", size: 22, delay: "0.08s", duration: "1.8s" },
    { left: "36%", size: 14, delay: "0.22s", duration: "1.5s" },
    { left: "45%", size: 24, delay: "0.05s", duration: "1.7s" },
    { left: "54%", size: 16, delay: "0.18s", duration: "1.45s" },
    { left: "63%", size: 20, delay: "0.1s", duration: "1.75s" },
    { left: "72%", size: 13, delay: "0.25s", duration: "1.5s" },
    { left: "81%", size: 22, delay: "0.06s", duration: "1.65s" },
    { left: "90%", size: 15, delay: "0.2s", duration: "1.55s" },
];

export function CelebrationBubbles({ active }: CelebrationBubblesProps) {
    if (!active) return null;

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
            {BUBBLES.map((b, i) => (
                <span
                    key={i}
                    style={{
                        left: b.left,
                        width: b.size,
                        height: b.size,
                        animationDelay: b.delay,
                        animationDuration: b.duration,
                    }}
                    className="absolute -bottom-8 rounded-full border-2 border-amber-400/80 dark:border-sky-400/80 bg-amber-200/35 dark:bg-sky-300/20 shadow-inner animate-celebration-rise"
                />
            ))}
        </div>
    );
}
