import { useEffect, useState } from "react";
import {
    CloudLightning,
    CloudRain,
    Coffee,
    Droplets,
    Flame,
    Guitar,
    Headphones,
    Music,
    Pause,
    Piano,
    Play,
    RotateCcw,
    SkipForward,
    SlidersHorizontal,
    Trees,
    Volume2,
    VolumeX,
    Waves,
    Wind,
    X,
} from "lucide-react";
import { useI18n } from "../i18n";
import { ambientAudio, type SoundscapeId } from "../utils/ambientAudio";
import { playFocusChime } from "../utils/sound";
import { GoldieMascot } from "./GoldieMascot";

export type FocusPhase = "focus" | "break";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

interface FocusOverlayProps {
    initialPhase?: FocusPhase;
    onSessionComplete: (completedPhase: FocusPhase) => void;
    onClose: () => void;
}

interface SoundscapeConfig {
    id: SoundscapeId;
    group: "music" | "nature";
    icon: typeof CloudRain;
    nameKey:
        | "soundLofiName"
        | "soundAcousticName"
        | "soundPianoName"
        | "soundMusicName"
        | "soundRainName"
        | "soundForestName"
        | "soundOceanName"
        | "soundThunderName"
        | "soundCampfireName"
        | "soundWindName"
        | "soundStreamName";
    descKey:
        | "soundLofiDesc"
        | "soundAcousticDesc"
        | "soundPianoDesc"
        | "soundMusicDesc"
        | "soundRainDesc"
        | "soundForestDesc"
        | "soundOceanDesc"
        | "soundThunderDesc"
        | "soundCampfireDesc"
        | "soundWindDesc"
        | "soundStreamDesc";
}

const SOUNDSCAPES: SoundscapeConfig[] = [
    { id: "lofi_beats", group: "music", icon: Headphones, nameKey: "soundLofiName", descKey: "soundLofiDesc" },
    { id: "acoustic_arpeggio", group: "music", icon: Guitar, nameKey: "soundAcousticName", descKey: "soundAcousticDesc" },
    { id: "piano_flow", group: "music", icon: Piano, nameKey: "soundPianoName", descKey: "soundPianoDesc" },
    { id: "ambient_music", group: "music", icon: Music, nameKey: "soundMusicName", descKey: "soundMusicDesc" },
    { id: "rain", group: "nature", icon: CloudRain, nameKey: "soundRainName", descKey: "soundRainDesc" },
    { id: "forest", group: "nature", icon: Trees, nameKey: "soundForestName", descKey: "soundForestDesc" },
    { id: "ocean", group: "nature", icon: Waves, nameKey: "soundOceanName", descKey: "soundOceanDesc" },
    { id: "thunderstorm", group: "nature", icon: CloudLightning, nameKey: "soundThunderName", descKey: "soundThunderDesc" },
    { id: "campfire", group: "nature", icon: Flame, nameKey: "soundCampfireName", descKey: "soundCampfireDesc" },
    { id: "wind", group: "nature", icon: Wind, nameKey: "soundWindName", descKey: "soundWindDesc" },
    { id: "stream", group: "nature", icon: Droplets, nameKey: "soundStreamName", descKey: "soundStreamDesc" },
];

function formatClock(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function FocusOverlay({
    initialPhase = "focus",
    onSessionComplete,
    onClose,
}: FocusOverlayProps) {
    const { t } = useI18n();
    const [phase, setPhase] = useState<FocusPhase>(initialPhase);
    const [secondsLeft, setSecondsLeft] = useState(
        initialPhase === "focus" ? FOCUS_SECONDS : BREAK_SECONDS
    );
    const [running, setRunning] = useState(true);
    const [goal, setGoal] = useState("");
    const [showSoundPanel, setShowSoundPanel] = useState(true);
    const [enabledSounds, setEnabledSounds] = useState<Record<SoundscapeId, boolean>>({
        lofi_beats: false,
        acoustic_arpeggio: false,
        piano_flow: false,
        ambient_music: false,
        rain: false,
        forest: false,
        ocean: false,
        thunderstorm: false,
        campfire: false,
        wind: false,
        stream: false,
    });
    const [volumes, setVolumes] = useState<Record<SoundscapeId, number>>({
        lofi_beats: 0.6,
        acoustic_arpeggio: 0.55,
        piano_flow: 0.55,
        ambient_music: 0.55,
        rain: 0.5,
        forest: 0.5,
        ocean: 0.5,
        thunderstorm: 0.45,
        campfire: 0.5,
        wind: 0.45,
        stream: 0.5,
    });

    // Clean up all ambient audio when leaving Focus Mode
    useEffect(() => {
        return () => {
            ambientAudio.stopAll();
        };
    }, []);

    // Lock body scroll while immersive overlay is active
    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, []);

    // Countdown tick with automatic 25m Focus -> 5m Break transition
    useEffect(() => {
        if (!running) return;

        const id = window.setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    playFocusChime();
                    onSessionComplete(phase);

                    if (phase === "focus") {
                        // Automatically enter 5-minute relaxing break
                        setPhase("break");
                        return BREAK_SECONDS;
                    } else {
                        // Break finished — pause and wait for user to start next Focus or exit
                        setRunning(false);
                        setPhase("focus");
                        return FOCUS_SECONDS;
                    }
                }
                return prev - 1;
            });
        }, 1000);

        return () => window.clearInterval(id);
    }, [running, phase, onSessionComplete]);

    function toggleSound(id: SoundscapeId) {
        setEnabledSounds((prev) => {
            const next = !prev[id];
            ambientAudio.setTrack(id, next, volumes[id]);
            return { ...prev, [id]: next };
        });
    }

    function handleVolumeChange(id: SoundscapeId, nextVol: number) {
        setVolumes((prev) => ({ ...prev, [id]: nextVol }));
        if (enabledSounds[id]) {
            ambientAudio.setVolume(id, nextVol);
        }
    }

    function muteAllSounds() {
        ambientAudio.stopAll();
        setEnabledSounds({
            lofi_beats: false,
            acoustic_arpeggio: false,
            piano_flow: false,
            ambient_music: false,
            rain: false,
            forest: false,
            ocean: false,
            thunderstorm: false,
            campfire: false,
            wind: false,
            stream: false,
        });
    }

    function switchPhase(nextPhase: FocusPhase) {
        setPhase(nextPhase);
        setSecondsLeft(nextPhase === "focus" ? FOCUS_SECONDS : BREAK_SECONDS);
        setRunning(true);
    }

    function handleExit() {
        ambientAudio.stopAll();
        onClose();
    }

    const totalSeconds = phase === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
    const progress = (totalSeconds - secondsLeft) / totalSeconds;
    const radius = 112;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference * (1 - progress);
    const activeSoundCount = Object.values(enabledSounds).filter(Boolean).length;
    const isBreak = phase === "break";

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={isBreak ? t.breakSessionTitle : t.focusSessionTitle}
            className={`fixed inset-0 z-50 flex flex-col lg:flex-row overflow-hidden animate-fade-in transition-colors duration-700 ${
                isBreak
                    ? "bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 text-emerald-50"
                    : "bg-gradient-to-br from-slate-950 via-zinc-950 to-amber-950/90 text-zinc-50"
            }`}
        >
            {/* Soft ambient glow orbs */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <div
                    className={`absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-25 transition-colors duration-700 ${
                        isBreak ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                />
                <div
                    className={`absolute -bottom-32 right-1/4 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-20 transition-colors duration-700 ${
                        isBreak ? "bg-teal-400" : "bg-sky-400"
                    }`}
                />
            </div>

            {/* Main Focus Center Stage */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-between p-6 sm:p-8 min-h-0">
                {/* Top bar */}
                <div className="w-full max-w-2xl flex items-center justify-between gap-3">
                    <div
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border backdrop-blur-md ${
                            isBreak
                                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200"
                                : "bg-amber-500/15 border-amber-400/30 text-amber-200"
                        }`}
                    >
                        {isBreak ? (
                            <Coffee className="w-3.5 h-3.5" />
                        ) : (
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                        )}
                        {isBreak ? t.breakSessionTitle : t.focusSessionTitle}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowSoundPanel((prev) => !prev)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-md transition cursor-pointer ${
                                showSoundPanel || activeSoundCount > 0
                                    ? "bg-white/15 border-white/25 text-white"
                                    : "bg-white/5 border-white/15 text-zinc-300 hover:bg-white/10"
                            }`}
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>{t.soundscapesTitle}</span>
                            {activeSoundCount > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-bold">
                                    {activeSoundCount}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleExit}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-rose-500/80 border border-white/15 hover:border-rose-400/60 text-zinc-200 hover:text-white transition cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.exitFocus}</span>
                        </button>
                    </div>
                </div>

                {/* Center circular timer + Goldie */}
                <div className="flex flex-col items-center text-center my-auto py-4">
                    <div className="mb-3">
                        <GoldieMascot mood={isBreak ? "happy" : "focused"} size="md" />
                    </div>

                    {/* SVG progress ring */}
                    <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
                        <svg
                            viewBox="0 0 260 260"
                            className="w-full h-full -rotate-90 drop-shadow-lg"
                        >
                            <circle
                                cx="130"
                                cy="130"
                                r={radius}
                                fill="none"
                                stroke="rgba(255,255,255,0.09)"
                                strokeWidth="8"
                            />
                            <circle
                                cx="130"
                                cy="130"
                                r={radius}
                                fill="none"
                                stroke={isBreak ? "#34d399" : "#f59e0b"}
                                strokeWidth="8"
                                strokeLinecap="round"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                className="transition-[stroke-dashoffset] duration-700 ease-out"
                            />
                        </svg>

                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums text-white">
                                {formatClock(secondsLeft)}
                            </span>
                            <span className="text-xs uppercase tracking-[0.2em] text-zinc-400 mt-2">
                                {isBreak ? t.break : t.focus}
                            </span>
                        </div>
                    </div>

                    {/* Focus goal input */}
                    <input
                        type="text"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        placeholder={t.focusGoalPlaceholder}
                        className="mt-4 w-72 sm:w-80 text-center text-sm bg-white/5 hover:bg-white/10 focus:bg-white/10 border border-white/10 focus:border-amber-400/50 rounded-full px-4 py-2 text-white placeholder:text-zinc-400 focus:outline-none transition"
                    />

                    <p className="text-xs text-zinc-400 mt-3 max-w-md leading-relaxed">
                        {isBreak ? t.breakSessionSub : t.focusSessionSub}
                    </p>

                    {/* Primary Controls */}
                    <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                        <button
                            type="button"
                            onClick={() => setRunning((r) => !r)}
                            className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold shadow-lg transition active:scale-[0.98] cursor-pointer ${
                                isBreak
                                    ? "bg-emerald-500 hover:bg-emerald-400 text-emerald-950 shadow-emerald-500/25"
                                    : "bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-500/25"
                            }`}
                        >
                            {running ? (
                                <>
                                    <Pause className="w-4 h-4" />
                                    {t.pause}
                                </>
                            ) : (
                                <>
                                    <Play className="w-4 h-4" />
                                    {t.resume}
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setSecondsLeft(totalSeconds);
                                setRunning(false);
                            }}
                            title={t.resetTimer}
                            aria-label={t.resetTimer}
                            className="p-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-200 transition cursor-pointer"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </button>

                        <button
                            type="button"
                            onClick={() => switchPhase(isBreak ? "focus" : "break")}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-200 transition cursor-pointer"
                        >
                            <SkipForward className="w-3.5 h-3.5" />
                            {isBreak ? t.startNextFocus : t.skipToBreak}
                        </button>
                    </div>
                </div>

                {/* Subtle bottom footer */}
                <div className="text-[11px] text-zinc-500">
                    GoldieDo Focus Sanctuary
                </div>
            </div>

            {/* Ambient Soundscapes Mixer Panel (inspired by reference UI) */}
            {showSoundPanel && (
                <aside className="relative z-10 w-full lg:w-88 xl:w-96 max-h-[42vh] lg:max-h-screen border-t lg:border-t-0 lg:border-l border-white/10 bg-zinc-950/70 backdrop-blur-xl flex flex-col">
                    <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-white">
                                {t.soundscapesTitle}
                            </h2>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                                {t.soundscapesSub}
                            </p>
                        </div>
                        {activeSoundCount > 0 && (
                            <button
                                type="button"
                                onClick={muteAllSounds}
                                title="Mute all"
                                aria-label="Mute all sounds"
                                className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white transition cursor-pointer"
                            >
                                <VolumeX className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                        {SOUNDSCAPES.map((sound, idx) => {
                            const Icon = sound.icon;
                            const isOn = enabledSounds[sound.id];
                            const vol = volumes[sound.id];
                            const prevGroup = idx > 0 ? SOUNDSCAPES[idx - 1].group : null;
                            const showHeader = sound.group !== prevGroup;

                            return (
                                <div key={sound.id} className="space-y-2">
                                    {showHeader && (
                                        <p className="px-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                                            {sound.group === "music"
                                                ? t.soundGroupMusic
                                                : t.soundGroupNature}
                                        </p>
                                    )}
                                    <div
                                        className={`rounded-2xl border p-3.5 transition-all ${
                                            isOn
                                                ? isBreak
                                                    ? "bg-emerald-500/15 border-emerald-400/35"
                                                    : "bg-amber-500/15 border-amber-400/35"
                                                : "bg-white/[0.06] border-white/10 hover:bg-white/[0.09]"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <button
                                                type="button"
                                                onClick={() => toggleSound(sound.id)}
                                                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                                            >
                                                <div
                                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                                                        isOn
                                                            ? isBreak
                                                                ? "bg-emerald-500/25 text-emerald-300"
                                                                : "bg-amber-500/25 text-amber-300"
                                                            : "bg-white/10 text-zinc-300"
                                                    }`}
                                                >
                                                    <Icon className="w-4.5 h-4.5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-white truncate">
                                                        {t[sound.nameKey]}
                                                    </p>
                                                    <p className="text-[11px] text-zinc-400 truncate">
                                                        {t[sound.descKey]}
                                                    </p>
                                                </div>
                                            </button>

                                            {/* Pill switch */}
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={isOn}
                                                aria-label={t[sound.nameKey]}
                                                onClick={() => toggleSound(sound.id)}
                                                className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 cursor-pointer ${
                                                    isOn
                                                        ? isBreak
                                                            ? "bg-emerald-500"
                                                            : "bg-amber-500"
                                                        : "bg-white/20"
                                                }`}
                                            >
                                                <span
                                                    className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform ${
                                                        isOn ? "translate-x-4.5" : "translate-x-0"
                                                    }`}
                                                />
                                            </button>
                                        </div>

                                        {/* Per-track volume slider when active */}
                                        {isOn && (
                                            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-2.5">
                                                <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                                <input
                                                    type="range"
                                                    min={0.05}
                                                    max={1}
                                                    step={0.05}
                                                    value={vol}
                                                    aria-label={`${t[sound.nameKey]} volume`}
                                                    onChange={(e) =>
                                                        handleVolumeChange(
                                                            sound.id,
                                                            Number(e.target.value)
                                                        )
                                                    }
                                                    className="w-full h-1.5 accent-amber-400 cursor-pointer"
                                                />
                                                <span className="text-[10px] font-mono text-zinc-400 w-7 text-right">
                                                    {Math.round(vol * 100)}%
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </aside>
            )}
        </div>
    );
}
