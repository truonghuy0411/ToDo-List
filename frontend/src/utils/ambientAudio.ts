export type SoundscapeId =
    | "ambient_music"
    | "rain"
    | "forest"
    | "ocean"
    | "thunderstorm"
    | "campfire"
    | "wind"
    | "stream";

interface ActiveTrack {
    gain: GainNode;
    stop: () => void;
}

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

        const ctx = this.ensureContext();
        if (!ctx || !this.masterGain) return;

        const trackGain = ctx.createGain();
        trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        trackGain.gain.linearRampToValueAtTime(Math.max(0.001, volume), ctx.currentTime + 0.6);
        trackGain.connect(this.masterGain);

        const stop = this.buildTrack(id, ctx, trackGain);
        this.tracks.set(id, { gain: trackGain, stop });
    }

    public setVolume(id: SoundscapeId, volume: number): void {
        const track = this.tracks.get(id);
        if (!track || !this.ctx) return;
        track.gain.gain.setTargetAtTime(
            Math.max(0.0001, Math.min(1, volume)),
            this.ctx.currentTime,
            0.08
        );
    }

    public stopTrack(id: SoundscapeId): void {
        const track = this.tracks.get(id);
        if (!track || !this.ctx) return;
        this.tracks.delete(id);

        const now = this.ctx.currentTime;
        track.gain.gain.cancelScheduledValues(now);
        track.gain.gain.setValueAtTime(Math.max(0.0001, track.gain.gain.value), now);
        track.gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);

        window.setTimeout(() => {
            try {
                track.stop();
                track.gain.disconnect();
            } catch {
                // Ignore already-stopped nodes
            }
        }, 400);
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
