const SOUND_KEY = "goldiedo_sound_enabled";

export function isSoundEnabled(): boolean {
    const stored = localStorage.getItem(SOUND_KEY);
    return stored === null ? true : stored === "true";
}

export function setSoundEnabled(enabled: boolean): void {
    localStorage.setItem(SOUND_KEY, String(enabled));
}

function getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
    return AudioCtx ? new AudioCtx() : null;
}

// Soft water-bubble "bloop" when completing a task
export function playBubblePop(): void {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.19);
        setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {
        // Ignore audio context autoplay errors
    }
}

// Gentle two-note bell chime when a Pomodoro focus session completes
export function playFocusChime(): void {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
        const now = ctx.currentTime;
        const notes = [587.33, 880]; // D5 -> A5

        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const start = now + idx * 0.18;

            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.001, start);
            gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(start);
            osc.stop(start + 0.58);
        });

        setTimeout(() => ctx.close().catch(() => {}), 900);
    } catch {
        // Ignore audio errors
    }
}
