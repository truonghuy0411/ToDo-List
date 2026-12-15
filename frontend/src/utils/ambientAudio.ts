export type SoundscapeId =
    | "lofi_beats"
    | "acoustic_arpeggio"
    | "piano_flow"
    | "ambient_music"
    | "rain"
    | "forest"
    | "ocean"
    | "thunderstorm"
    | "campfire"
    | "wind"
    | "stream";

interface ActiveTrack {
    setVolume: (vol: number) => void;
    stop: () => void;
}

const SAMPLE_URLS: Partial<Record<SoundscapeId, string>> = {
    rain: "/sounds/rain.mp3",
    forest: "/sounds/forest.mp3",
    ocean: "/sounds/ocean.mp3",
    thunderstorm: "/sounds/thunderstorm.mp3",
    campfire: "/sounds/campfire.mp3",
    wind: "/sounds/wind.mp3",
    stream: "/sounds/stream.mp3",
};

class AmbientAudioEngine {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private tracks = new Map<SoundscapeId, ActiveTrack>();
    private noiseBuffers: { white?: AudioBuffer; pink?: AudioBuffer; brown?: AudioBuffer } = {};

    private ensureContext(): AudioContext | null {
        if (typeof window === "undefined") return null;
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
                .webkitAudioContext;
        if (!AudioCtx) return null;

        if (!this.ctx) {
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.85;
            this.masterGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === "suspended") {
            void this.ctx.resume();
        }
        return this.ctx;
    }

    private getNoiseBuffer(type: "white" | "pink" | "brown"): AudioBuffer {
        const ctx = this.ctx!;
        if (this.noiseBuffers[type]) return this.noiseBuffers[type]!;

        const length = ctx.sampleRate * 4;
        const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

        for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            if (type === "white") {
                for (let i = 0; i < length; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
            } else if (type === "pink") {
                let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
                for (let i = 0; i < length; i++) {
                    const white = Math.random() * 2 - 1;
                    b0 = 0.99886 * b0 + white * 0.0555179;
                    b1 = 0.99332 * b1 + white * 0.0750759;
                    b2 = 0.96900 * b2 + white * 0.1538520;
                    b3 = 0.86650 * b3 + white * 0.3104856;
                    b4 = 0.55000 * b4 + white * 0.5329522;
                    b5 = -0.7616 * b5 - white * 0.0168980;
                    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
                    b6 = white * 0.115926;
                }
            } else {
                let lastOut = 0;
                for (let i = 0; i < length; i++) {
                    const white = Math.random() * 2 - 1;
                    data[i] = (lastOut + 0.02 * white) / 1.02;
                    lastOut = data[i];
                    data[i] *= 2.4;
                }
            }
        }

        this.noiseBuffers[type] = buffer;
        return buffer;
    }

    private createLoopingNoise(type: "white" | "pink" | "brown"): AudioBufferSourceNode {
        const ctx = this.ctx!;
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(type);
        src.loop = true;
        src.start();
        return src;
    }

    public setTrack(id: SoundscapeId, enabled: boolean, volume = 0.55): void {
        if (!enabled) {
            this.stopTrack(id);
            return;
        }

        const existing = this.tracks.get(id);
        if (existing) {
            this.setVolume(id, volume);
            return;
        }

        const sampleUrl = SAMPLE_URLS[id];
        if (sampleUrl && typeof Audio !== "undefined") {
            const audio = new Audio(sampleUrl);
            audio.loop = true;
            audio.preload = "auto";
            audio.volume = 0;

            const targetVol = Math.max(0.01, Math.min(1, volume));
            let currentTarget = targetVol;
            let fadeTimer: number | null = null;

            const fadeTo = (destVol: number, onDone?: () => void) => {
                if (fadeTimer !== null) window.clearInterval(fadeTimer);
                const steps = 12;
                const startVol = audio.volume;
                let step = 0;
                fadeTimer = window.setInterval(() => {
                    step += 1;
                    const ratio = Math.min(1, step / steps);
                    audio.volume = Math.max(
                        0,
                        Math.min(1, startVol + (destVol - startVol) * ratio)
                    );
                    if (step >= steps) {
                        if (fadeTimer !== null) window.clearInterval(fadeTimer);
                        fadeTimer = null;
                        onDone?.();
                    }
                }, 30);
            };

            audio.play().then(() => {
                fadeTo(currentTarget);
            }).catch(() => {
                // Ignore autoplay interruption
            });

            this.tracks.set(id, {
                setVolume: (vol: number) => {
                    currentTarget = Math.max(0.01, Math.min(1, vol));
                    if (fadeTimer === null) {
                        audio.volume = currentTarget;
                    }
                },
                stop: () => {
                    fadeTo(0, () => {
                        audio.pause();
                        audio.currentTime = 0;
                        audio.src = "";
                    });
                },
            });
            return;
        }

        const ctx = this.ensureContext();
        if (!ctx || !this.masterGain) return;

        const trackGain = ctx.createGain();
        trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        trackGain.gain.linearRampToValueAtTime(Math.max(0.001, volume), ctx.currentTime + 0.6);
        trackGain.connect(this.masterGain);

        const stopNodes = this.buildTrack(id, ctx, trackGain);
        this.tracks.set(id, {
            setVolume: (vol: number) => {
                if (!this.ctx) return;
                trackGain.gain.setTargetAtTime(
                    Math.max(0.0001, Math.min(1, vol)),
                    this.ctx.currentTime,
                    0.08
                );
            },
            stop: () => {
                if (!this.ctx) {
                    stopNodes();
                    return;
                }
                const now = this.ctx.currentTime;
                trackGain.gain.cancelScheduledValues(now);
                trackGain.gain.setValueAtTime(
                    Math.max(0.0001, trackGain.gain.value),
                    now
                );
                trackGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
                window.setTimeout(() => {
                    try {
                        stopNodes();
                        trackGain.disconnect();
                    } catch {
                        // Ignore already-stopped nodes
                    }
                }, 400);
            },
        });
    }

    public setVolume(id: SoundscapeId, volume: number): void {
        const track = this.tracks.get(id);
        if (!track) return;
        track.setVolume(volume);
    }

    public stopTrack(id: SoundscapeId): void {
        const track = this.tracks.get(id);
        if (!track) return;
        this.tracks.delete(id);
        track.stop();
    }

    public stopAll(): void {
        for (const id of Array.from(this.tracks.keys())) {
            this.stopTrack(id);
        }
    }

    private buildTrack(
        id: SoundscapeId,
        ctx: AudioContext,
        dest: GainNode
    ): () => void {
        const cleanups: (() => void)[] = [];

        if (id === "rain") {
            const src = this.createLoopingNoise("pink");
            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 1850;
            const hp = ctx.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.value = 320;
            const g = ctx.createGain();
            g.gain.value = 0.55;

            src.connect(hp);
            hp.connect(lp);
            lp.connect(g);
            g.connect(dest);
            cleanups.push(() => src.stop());
        } else if (id === "ocean") {
            const src = this.createLoopingNoise("brown");
            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 460;

            const waveGain = ctx.createGain();
            waveGain.gain.value = 0.42;

            // Slow 9-second wave swell LFO
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = "sine";
            lfo.frequency.value = 0.11;
            lfoGain.gain.value = 0.28;

            const filterLfoGain = ctx.createGain();
            filterLfoGain.gain.value = 220;

            lfo.connect(lfoGain);
            lfoGain.connect(waveGain.gain);
            lfo.connect(filterLfoGain);
            filterLfoGain.connect(lp.frequency);
            lfo.start();

            src.connect(lp);
            lp.connect(waveGain);
            waveGain.connect(dest);
            cleanups.push(() => {
                src.stop();
                lfo.stop();
            });
        } else if (id === "wind") {
            const src = this.createLoopingNoise("pink");
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 420;
            bp.Q.value = 2.6;

            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = "sine";
            lfo.frequency.value = 0.08;
            lfoGain.gain.value = 180;
            lfo.connect(lfoGain);
            lfoGain.connect(bp.frequency);
            lfo.start();

            const g = ctx.createGain();
            g.gain.value = 0.65;
            src.connect(bp);
            bp.connect(g);
            g.connect(dest);
            cleanups.push(() => {
                src.stop();
                lfo.stop();
            });
        } else if (id === "stream") {
            const src = this.createLoopingNoise("pink");
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1250;
            bp.Q.value = 0.9;

            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = "sine";
            lfo.frequency.value = 0.45;
            lfoGain.gain.value = 260;
            lfo.connect(lfoGain);
            lfoGain.connect(bp.frequency);
            lfo.start();

            const g = ctx.createGain();
            g.gain.value = 0.5;
            src.connect(bp);
            bp.connect(g);
            g.connect(dest);
            cleanups.push(() => {
                src.stop();
                lfo.stop();
            });
        } else if (id === "campfire") {
            // Warm hearth low rumble
            const base = this.createLoopingNoise("brown");
            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 210;
            const baseGain = ctx.createGain();
            baseGain.gain.value = 0.45;
            base.connect(lp);
            lp.connect(baseGain);
            baseGain.connect(dest);
            cleanups.push(() => base.stop());

            // Random gentle wood crackle bursts
            const crackleInterval = window.setInterval(() => {
                if (!this.ctx || Math.random() > 0.55) return;
                const now = this.ctx.currentTime;
                const pop = this.ctx.createBufferSource();
                const len = Math.floor(this.ctx.sampleRate * 0.018);
                const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
                }
                pop.buffer = buf;

                const hp = this.ctx.createBiquadFilter();
                hp.type = "bandpass";
                hp.frequency.value = 2200 + Math.random() * 2600;
                hp.Q.value = 1.5;

                const g = this.ctx.createGain();
                g.gain.value = 0.14 + Math.random() * 0.22;

                pop.connect(hp);
                hp.connect(g);
                g.connect(dest);
                pop.start(now);
            }, 260);
            cleanups.push(() => window.clearInterval(crackleInterval));
        } else if (id === "thunderstorm") {
            // Deeper rain base
            const rain = this.createLoopingNoise("pink");
            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 1400;
            const rainGain = ctx.createGain();
            rainGain.gain.value = 0.52;
            rain.connect(lp);
            lp.connect(rainGain);
            rainGain.connect(dest);
            cleanups.push(() => rain.stop());

            // Distant rolling thunder every ~9-16s
            const triggerThunder = () => {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const rumble = this.createLoopingNoise("brown");
                const tLp = this.ctx.createBiquadFilter();
                tLp.type = "lowpass";
                tLp.frequency.setValueAtTime(110, now);
                tLp.frequency.exponentialRampToValueAtTime(52, now + 4.2);

                const tg = this.ctx.createGain();
                tg.gain.setValueAtTime(0.001, now);
                tg.gain.linearRampToValueAtTime(0.65, now + 0.55);
                tg.gain.exponentialRampToValueAtTime(0.001, now + 4.5);

                rumble.connect(tLp);
                tLp.connect(tg);
                tg.connect(dest);
                rumble.stop(now + 4.6);
            };
            const thunderInterval = window.setInterval(() => {
                if (Math.random() < 0.65) triggerThunder();
            }, 11000);
            cleanups.push(() => window.clearInterval(thunderInterval));
        } else if (id === "forest") {
            // Soft canopy rustle
            const leaves = this.createLoopingNoise("pink");
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 780;
            bp.Q.value = 1.2;
            const g = ctx.createGain();
            g.gain.value = 0.25;
            leaves.connect(bp);
            bp.connect(g);
            g.connect(dest);
            cleanups.push(() => leaves.stop());

            // Occasional gentle distant birdsong
            const chirpInterval = window.setInterval(() => {
                if (!this.ctx || Math.random() > 0.48) return;
                const now = this.ctx.currentTime;
                const baseFreq = 2400 + Math.random() * 1100;
                const notes = Math.random() > 0.5 ? 2 : 3;

                for (let n = 0; n < notes; n++) {
                    const start = now + n * 0.14;
                    const osc = this.ctx.createOscillator();
                    const cg = this.ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(baseFreq, start);
                    osc.frequency.exponentialRampToValueAtTime(
                        baseFreq * (n % 2 === 0 ? 1.18 : 0.92),
                        start + 0.09
                    );
                    cg.gain.setValueAtTime(0.0001, start);
                    cg.gain.linearRampToValueAtTime(0.045, start + 0.02);
                    cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

                    osc.connect(cg);
                    cg.connect(dest);
                    osc.start(start);
                    osc.stop(start + 0.12);
                }
            }, 2400);
            cleanups.push(() => window.clearInterval(chirpInterval));
        } else if (id === "lofi_beats") {
            // Warm 74 BPM Lo-Fi Study Beats: soft kick, brushed snare, gentle hats, Rhodes chords + bass
            const stepMs = 202; // 16th-ish eighth pulse (~74 BPM)
            let step = 0;

            const masterLp = ctx.createBiquadFilter();
            masterLp.type = "lowpass";
            masterLp.frequency.value = 2400;
            masterLp.connect(dest);

            const chords = [
                { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63] },  // Fmaj7
                { bass: 82.41, notes: [164.81, 196.0, 246.94, 293.66] },  // Em7
                { bass: 73.42, notes: [146.83, 174.61, 220.0, 261.63] },  // Dm7
                { bass: 65.41, notes: [130.81, 164.81, 196.0, 246.94] },  // Cmaj7
            ];

            const playKick = (time: number) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(115, time);
                osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
                g.gain.setValueAtTime(0.32, time);
                g.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
                osc.connect(g);
                g.connect(masterLp);
                osc.start(time);
                osc.stop(time + 0.25);
            };

            const playSnare = (time: number) => {
                const len = Math.floor(ctx.sampleRate * 0.12);
                const buf = ctx.createBuffer(1, len, ctx.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
                }
                const src = ctx.createBufferSource();
                src.buffer = buf;
                const bp = ctx.createBiquadFilter();
                bp.type = "bandpass";
                bp.frequency.value = 1600;
                bp.Q.value = 0.9;
                const g = ctx.createGain();
                g.gain.value = 0.16;
                src.connect(bp);
                bp.connect(g);
                g.connect(masterLp);
                src.start(time);
            };

            const playHat = (time: number, accent: boolean) => {
                const len = Math.floor(ctx.sampleRate * 0.035);
                const buf = ctx.createBuffer(1, len, ctx.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
                }
                const src = ctx.createBufferSource();
                src.buffer = buf;
                const hp = ctx.createBiquadFilter();
                hp.type = "highpass";
                hp.frequency.value = 5200;
                const g = ctx.createGain();
                g.gain.value = accent ? 0.065 : 0.035;
                src.connect(hp);
                hp.connect(g);
                g.connect(masterLp);
                src.start(time);
            };

            const playChord = (time: number, chordIdx: number) => {
                const chord = chords[chordIdx % chords.length];
                // Warm bass
                const bOsc = ctx.createOscillator();
                const bGain = ctx.createGain();
                bOsc.type = "triangle";
                bOsc.frequency.setValueAtTime(chord.bass, time);
                bGain.gain.setValueAtTime(0.001, time);
                bGain.gain.linearRampToValueAtTime(0.14, time + 0.06);
                bGain.gain.exponentialRampToValueAtTime(0.001, time + 2.8);
                bOsc.connect(bGain);
                bGain.connect(masterLp);
                bOsc.start(time);
                bOsc.stop(time + 2.9);

                // Soft Rhodes chord
                chord.notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const g = ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(freq, time + i * 0.025);
                    g.gain.setValueAtTime(0.001, time + i * 0.025);
                    g.gain.linearRampToValueAtTime(0.065, time + i * 0.025 + 0.08);
                    g.gain.exponentialRampToValueAtTime(0.001, time + 2.9);
                    osc.connect(g);
                    g.connect(masterLp);
                    osc.start(time + i * 0.025);
                    osc.stop(time + 3.0);
                });
            };

            const tick = () => {
                if (!this.ctx) return;
                const now = this.ctx.currentTime + 0.02;
                const pos = step % 16;

                if (pos === 0) playChord(now, Math.floor(step / 16));
                if (pos === 0 || pos === 6 || pos === 10) playKick(now);
                if (pos === 4 || pos === 12) playSnare(now);
                if (pos % 2 === 0) playHat(now, pos % 4 === 2);

                step += 1;
            };

            tick();
            const interval = window.setInterval(tick, stepMs);
            cleanups.push(() => {
                window.clearInterval(interval);
                masterLp.disconnect();
            });
        } else if (id === "acoustic_arpeggio") {
            // Gentle fingerpicked acoustic arpeggio (~84 BPM steady eighth-note flow)
            const stepMs = 355;
            let step = 0;

            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 1900;
            const delay = ctx.createDelay(1.0);
            delay.delayTime.value = 0.355;
            const fb = ctx.createGain();
            fb.gain.value = 0.24;
            const wet = ctx.createGain();
            wet.gain.value = 0.26;

            lp.connect(dest);
            lp.connect(delay);
            delay.connect(fb);
            fb.connect(delay);
            delay.connect(wet);
            wet.connect(dest);

            // 4-bar gentle C - Am - F - G fingerpicking pattern
            const bars = [
                [130.81, 196.0, 261.63, 329.63, 392.0, 329.63, 261.63, 196.0],
                [110.0, 164.81, 220.0, 261.63, 329.63, 261.63, 220.0, 164.81],
                [174.61, 220.0, 261.63, 329.63, 349.23, 329.63, 261.63, 220.0],
                [196.0, 246.94, 293.66, 392.0, 440.0, 392.0, 293.66, 246.94],
            ];

            const pluck = () => {
                if (!this.ctx) return;
                const now = this.ctx.currentTime + 0.015;
                const bar = bars[Math.floor(step / 8) % bars.length];
                const freq = bar[step % 8];

                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const g = ctx.createGain();

                osc1.type = "triangle";
                osc2.type = "sine";
                osc1.frequency.setValueAtTime(freq, now);
                osc2.frequency.setValueAtTime(freq * 2, now);

                const g2 = ctx.createGain();
                g2.gain.value = 0.22;

                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(step % 8 === 0 ? 0.14 : 0.1, now + 0.018);
                g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

                osc1.connect(g);
                osc2.connect(g2);
                g2.connect(g);
                g.connect(lp);

                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 1.1);
                osc2.stop(now + 1.1);

                step += 1;
            };

            pluck();
            const interval = window.setInterval(pluck, stepMs);
            cleanups.push(() => {
                window.clearInterval(interval);
                lp.disconnect();
                delay.disconnect();
                wet.disconnect();
            });
        } else if (id === "piano_flow") {
            // Soft felt-piano melody with gentle rhythmic accompaniment (~68 BPM)
            const beatMs = 440;
            let beat = 0;

            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 1450;
            const delay = ctx.createDelay(1.0);
            delay.delayTime.value = 0.44;
            const fb = ctx.createGain();
            fb.gain.value = 0.3;
            const wet = ctx.createGain();
            wet.gain.value = 0.32;

            lp.connect(dest);
            lp.connect(delay);
            delay.connect(fb);
            fb.connect(delay);
            delay.connect(wet);
            wet.connect(dest);

            const chords = [
                [261.63, 329.63, 392.0], // C
                [220.0, 261.63, 329.63], // Am
                [174.61, 220.0, 261.63], // F
                [196.0, 246.94, 293.66], // G
            ];
            const melody = [
                523.25, 0, 587.33, 659.25, 587.33, 0, 523.25, 392.0,
                440.0, 0, 523.25, 659.25, 587.33, 0, 493.88, 0,
            ];

            const playNote = (freq: number, time: number, vol: number, dur: number) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, time);
                g.gain.setValueAtTime(0.001, time);
                g.gain.linearRampToValueAtTime(vol, time + 0.03);
                g.gain.exponentialRampToValueAtTime(0.001, time + dur);
                osc.connect(g);
                g.connect(lp);
                osc.start(time);
                osc.stop(time + dur + 0.05);
            };

            const tick = () => {
                if (!this.ctx) return;
                const now = this.ctx.currentTime + 0.02;
                const chordIdx = Math.floor(beat / 4) % chords.length;
                if (beat % 4 === 0) {
                    chords[chordIdx].forEach((f, idx) =>
                        playNote(f, now + idx * 0.04, 0.065, 1.8)
                    );
                } else if (beat % 4 === 2) {
                    playNote(chords[chordIdx][1], now, 0.045, 0.9);
                }

                const note = melody[beat % melody.length];
                if (note > 0) {
                    playNote(note, now, 0.085, 1.35);
                }

                beat += 1;
            };

            tick();
            const interval = window.setInterval(tick, beatMs);
            cleanups.push(() => {
                window.clearInterval(interval);
                lp.disconnect();
                delay.disconnect();
                wet.disconnect();
            });
        } else if (id === "ambient_music") {
            // Serene generative Grand-Valley-inspired warm Rhodes / Pad progression
            const chords = [
                [261.63, 329.63, 392.0, 493.88], // Cmaj7
                [220.0, 261.63, 329.63, 392.0],  // Am7
                [174.61, 220.0, 261.63, 329.63], // Fmaj7
                [196.0, 246.94, 293.66, 392.0],  // G6
            ];
            let chordIndex = 0;

            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 920;

            // Subtle warm stereo delay for spacious calm feel
            const delay = ctx.createDelay(1.0);
            delay.delayTime.value = 0.42;
            const feedback = ctx.createGain();
            feedback.gain.value = 0.28;
            const wet = ctx.createGain();
            wet.gain.value = 0.3;

            lp.connect(dest);
            lp.connect(delay);
            delay.connect(feedback);
            feedback.connect(delay);
            delay.connect(wet);
            wet.connect(dest);

            const playChord = () => {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const chord = chords[chordIndex % chords.length];
                chordIndex += 1;

                chord.forEach((freq, idx) => {
                    const start = now + idx * 0.18;
                    const osc = this.ctx!.createOscillator();
                    const g = this.ctx!.createGain();
                    osc.type = idx === 0 ? "triangle" : "sine";
                    osc.frequency.setValueAtTime(freq, start);

                    g.gain.setValueAtTime(0.0001, start);
                    g.gain.linearRampToValueAtTime(0.085, start + 1.4);
                    g.gain.exponentialRampToValueAtTime(0.0001, start + 6.2);

                    osc.connect(g);
                    g.connect(lp);
                    osc.start(start);
                    osc.stop(start + 6.4);
                });
            };

            playChord();
            const chordInterval = window.setInterval(playChord, 5800);
            cleanups.push(() => {
                window.clearInterval(chordInterval);
                lp.disconnect();
                delay.disconnect();
                wet.disconnect();
            });
        }

        return () => {
            for (const fn of cleanups) {
                try {
                    fn();
                } catch {
                    // Ignore cleanup errors
                }
            }
        };
    }
}

export const ambientAudio = new AmbientAudioEngine();
