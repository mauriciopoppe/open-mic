import { CHORD_FREQS, dbfsToGain, pickupById, toneKnobToHz } from './data.js';

const RAMP_SEC = 0.025;
// Exact 4/4 bar at 100 BPM: 1 beat = 0.6s, 1 bar = 2.4s (2400 ms)
export const LOOP_BAR_SEC = 2.4;
export const LOOP_BAR_MS = 2400;

const ELECTRIC_BASE =
  'https://nbrosowsky.github.io/tonejs-instruments/samples/guitar-electric/';
const ELECTRIC_SAMPLES = [
  [40, 'E2'],
  [42, 'Fs2'],
  [45, 'A2'],
  [48, 'C3'],
  [51, 'Ds3'],
  [54, 'Fs3'],
  [57, 'A3'],
  [60, 'C4'],
  [63, 'Ds4'],
  [66, 'Fs4'],
  [69, 'A4'],
  [72, 'C5'],
  [75, 'Ds5'],
  [78, 'Fs5'],
];

const electricBuffers = new Map();
const electricRaw = new Map();
let preloadPromise = null;

export function preloadElectricGuitarSamples(onStatus) {
  if (preloadPromise) return preloadPromise;
  preloadPromise = (async () => {
    try {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const decoder = Offline ? new Offline(2, 44100, 44100) : null;
      await Promise.all(
        ELECTRIC_SAMPLES.map(async ([midi, name]) => {
          const res = await fetch(`${ELECTRIC_BASE}${name}.mp3`, {
            mode: 'cors',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const raw = await res.arrayBuffer();
          electricRaw.set(midi, raw);
          if (decoder) {
            electricBuffers.set(midi, await decoder.decodeAudioData(raw.slice(0)));
          }
        })
      );
      onStatus?.('electric');
    } catch {
      onStatus?.('synth');
    }
  })();
  return preloadPromise;
}

function nearestSampleMidi(midi) {
  let best = ELECTRIC_SAMPLES[0][0];
  let bestDist = Infinity;
  for (const [sampleMidi] of ELECTRIC_SAMPLES) {
    if (!electricBuffers.has(sampleMidi)) continue;
    const d = Math.abs(sampleMidi - midi);
    if (d < bestDist) {
      bestDist = d;
      best = sampleMidi;
    }
  }
  return electricBuffers.has(best) ? best : null;
}

function safeSetTarget(param, value, now, fallback) {
  const safe = Number.isFinite(value) ? value : fallback;
  param.setTargetAtTime(safe, now, RAMP_SEC);
}

function createTubeWarmthCurve(samples = 1024) {
  // Subtle clean asymmetric 12AX7 tube glow (even-order warmth, zero audible fuzz)
  const curve = new Float32Array(samples);
  const drive = 1.45;
  const norm = Math.tanh(drive);
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / (samples - 1) - 1;
    const asym = Math.tanh((x + 0.035 * x * x) * drive) / norm;
    curve[i] = Math.max(-1, Math.min(1, asym));
  }
  return curve;
}

function createCloseMicRoomImpulse(ctx, seconds = 0.55, preDelaySec = 0.011) {
  // Subtle close-mic studio room air (like an SM57 a few inches off a Fender 2x12)
  const sr = ctx.sampleRate;
  const preSamples = Math.floor(sr * preDelaySec);
  const totalLen = Math.floor(sr * (seconds + preDelaySec));
  const buffer = ctx.createBuffer(2, totalLen, sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    const alpha = 0.24; // warm ~3.2 kHz studio damping
    for (let i = preSamples; i < totalLen; i += 1) {
      const t = (i - preSamples) / (totalLen - preSamples);
      const env = Math.pow(1 - t, 3.0);
      const white = Math.random() * 2 - 1;
      lp += alpha * (white - lp);
      data[i] = lp * env * 0.38;
    }
  }
  return buffer;
}

/**
 * Self-contained Web Audio DSP engine for the Tone Lab & Ear Drill.
 * Signal path:
 *   Chord synth -> Pickup shaping (warmth + notch + LPF) -> Tone knob LPF
 *               -> Subtle Clean Tube Glow + 2x12 Cab Contour
 *               -> 5-band Pro-Q 4 EQ (24 dB/oct cuts + Gain Scale)
 *               -> Optional drill / solo -> Subtle Close-Mic Room Air
 *               -> Master Gain -> AnalyserNode -> Destination
 */
export class ToneAudioEngine {
  constructor() {
    this.ctx = null;
    this.nodes = null;
    this.freqData = null;
    this.timeData = null;
    this.activeVoices = new Set();
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this._buildGraph();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  _buildGraph() {
    const ctx = this.ctx;
    const input = ctx.createGain();
    input.gain.value = 0.55;

    // Pickup shaping stages
    const pickupWarmth = ctx.createBiquadFilter();
    pickupWarmth.type = 'lowshelf';
    pickupWarmth.frequency.value = 240;

    const pickupNotch = ctx.createBiquadFilter();
    pickupNotch.type = 'peaking';
    pickupNotch.frequency.value = 920;
    pickupNotch.Q.value = 1.6;

    const pickupBite = ctx.createBiquadFilter();
    pickupBite.type = 'peaking';
    pickupBite.frequency.value = 2800;
    pickupBite.Q.value = 1.1;

    const pickupLpf = ctx.createBiquadFilter();
    pickupLpf.type = 'lowpass';
    pickupLpf.frequency.value = 6200;
    pickupLpf.Q.value = 0.85;

    // Guitar tone knob LPF (slight resonant peak like a real passive tone pot)
    const toneLpf = ctx.createBiquadFilter();
    toneLpf.type = 'lowpass';
    toneLpf.frequency.value = 8500;
    toneLpf.Q.value = 1.15;

    // Subtle clean tube warmth + open-back 2x12 cab contour (under-the-hood realism)
    const tubeWarmth = ctx.createWaveShaper();
    tubeWarmth.curve = createTubeWarmthCurve();
    tubeWarmth.oversample = '2x';

    const cabBody = ctx.createBiquadFilter();
    cabBody.type = 'peaking';
    cabBody.frequency.value = 115;
    cabBody.Q.value = 0.9;
    cabBody.gain.value = 1.4;

    const cabRoll = ctx.createBiquadFilter();
    cabRoll.type = 'lowpass';
    cabRoll.frequency.value = 6400;
    cabRoll.Q.value = 0.65;

    // 5-band Pro-Q 4 style EQ (24 dB/oct cascaded HPF & LPF to match Pro-Q 4)
    const eqHpf = ctx.createBiquadFilter();
    eqHpf.type = 'highpass';
    eqHpf.frequency.value = 40;
    eqHpf.Q.value = 0.7;

    const eqHpf2 = ctx.createBiquadFilter();
    eqHpf2.type = 'highpass';
    eqHpf2.frequency.value = 40;
    eqHpf2.Q.value = 0.7;

    const eqMud = ctx.createBiquadFilter();
    eqMud.type = 'peaking';
    eqMud.frequency.value = 280;
    eqMud.Q.value = 1.2;

    const eqMid = ctx.createBiquadFilter();
    eqMid.type = 'peaking';
    eqMid.frequency.value = 1000;
    eqMid.Q.value = 1.1;

    const eqSnap = ctx.createBiquadFilter();
    eqSnap.type = 'peaking';
    eqSnap.frequency.value = 2600;
    eqSnap.Q.value = 1.4;

    const eqLpf = ctx.createBiquadFilter();
    eqLpf.type = 'lowpass';
    eqLpf.frequency.value = 10000;
    eqLpf.Q.value = 0.7;

    const eqLpf2 = ctx.createBiquadFilter();
    eqLpf2.type = 'lowpass';
    eqLpf2.frequency.value = 10000;
    eqLpf2.Q.value = 0.7;

    // Drill peaking filter (0 dB when not in frequency drill)
    const drillFilter = ctx.createBiquadFilter();
    drillFilter.type = 'peaking';
    drillFilter.frequency.value = 1000;
    drillFilter.Q.value = 1.2;
    drillFilter.gain.value = 0;

    // Pro-Q 4 style Band Solo (headphone audition): allpass when off, bandpass when soloing
    const soloFilter = ctx.createBiquadFilter();
    soloFilter.type = 'allpass';
    soloFilter.frequency.value = 1000;
    soloFilter.Q.value = 2.2;

    // Subtle close-mic studio room air (muted during Band Solo)
    const roomConvolver = ctx.createConvolver();
    roomConvolver.buffer = createCloseMicRoomImpulse(ctx);
    const roomWet = ctx.createGain();
    roomWet.gain.value = 0.14;

    // Master gain & analyser
    const masterGain = ctx.createGain();
    masterGain.gain.value = dbfsToGain(-12);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;

    const chain = [
      input,
      pickupWarmth,
      pickupNotch,
      pickupBite,
      pickupLpf,
      toneLpf,
      tubeWarmth,
      cabBody,
      cabRoll,
      eqHpf,
      eqHpf2,
      eqMud,
      eqMid,
      eqSnap,
      eqLpf,
      eqLpf2,
      drillFilter,
      soloFilter,
    ];
    for (let i = 0; i < chain.length - 1; i += 1) {
      chain[i].connect(chain[i + 1]);
    }

    soloFilter.connect(masterGain);
    soloFilter.connect(roomConvolver);
    roomConvolver.connect(roomWet);
    roomWet.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.nodes = {
      input,
      pickupWarmth,
      pickupNotch,
      pickupBite,
      pickupLpf,
      toneLpf,
      tubeWarmth,
      cabBody,
      cabRoll,
      eqHpf,
      eqHpf2,
      eqMud,
      eqMid,
      eqSnap,
      eqLpf,
      eqLpf2,
      drillFilter,
      soloFilter,
      roomWet,
      masterGain,
      analyser,
    };
    this.freqData = new Uint8Array(analyser.frequencyBinCount);
    this.timeData = new Float32Array(analyser.fftSize);
  }

  applyRig({
    pickupId,
    toneKnob,
    eq,
    eqGainScale = 100,
    levelDbfs,
    bypass = false,
    drill = null,
    soloBand = null,
  }) {
    if (!this.ctx || !this.nodes) return;
    const now = this.ctx.currentTime;
    const n = this.nodes;
    const pickup = pickupById(pickupId);
    const scale = Math.max(0, Math.min(2, (eqGainScale ?? 100) / 100));

    // Pickup shaping
    safeSetTarget(n.pickupWarmth.gain, bypass ? 0 : pickup.warmthDb, now, 0);
    safeSetTarget(n.pickupNotch.frequency, pickup.midNotchHz, now, 920);
    safeSetTarget(n.pickupNotch.gain, bypass ? 0 : pickup.midNotchDb, now, 0);
    safeSetTarget(n.pickupBite.gain, bypass ? 0 : pickup.biteDb, now, 0);
    safeSetTarget(n.pickupLpf.frequency, bypass ? 14000 : pickup.lpfHz, now, 6200);

    // Tone knob
    safeSetTarget(n.toneLpf.frequency, bypass ? 14000 : toneKnobToHz(toneKnob), now, 8500);

    // 5-band Pro-Q 4 EQ (clamped for IIR biquad stability during fast drags)
    const hpfHz = bypass ? 25 : Math.max(20, Math.min(400, eq.hpfHz));
    const hpfQ = Math.max(0.4, Math.min(2.5, eq.hpfQ ?? 0.7));
    safeSetTarget(n.eqHpf.frequency, hpfHz, now, 40);
    safeSetTarget(n.eqHpf.Q, hpfQ, now, 0.7);
    safeSetTarget(n.eqHpf2.frequency, hpfHz, now, 40);
    safeSetTarget(n.eqHpf2.Q, hpfQ, now, 0.7);

    safeSetTarget(n.eqMud.frequency, Math.max(80, Math.min(800, eq.mudHz ?? 280)), now, 280);
    safeSetTarget(n.eqMud.Q, Math.max(0.4, Math.min(4.0, eq.mudQ ?? 1.2)), now, 1.2);
    safeSetTarget(n.eqMud.gain, bypass ? 0 : Math.max(-15, Math.min(15, (eq.mudDb || 0) * scale)), now, 0);

    safeSetTarget(n.eqMid.frequency, Math.max(300, Math.min(3000, eq.midHz ?? 1000)), now, 1000);
    safeSetTarget(n.eqMid.Q, Math.max(0.4, Math.min(4.0, eq.midQ ?? 1.1)), now, 1.1);
    safeSetTarget(n.eqMid.gain, bypass ? 0 : Math.max(-15, Math.min(15, (eq.midDb || 0) * scale)), now, 0);

    safeSetTarget(n.eqSnap.frequency, Math.max(1000, Math.min(7000, eq.snapHz ?? 2600)), now, 2600);
    safeSetTarget(n.eqSnap.Q, Math.max(0.4, Math.min(4.0, eq.snapQ ?? 1.4)), now, 1.4);
    safeSetTarget(n.eqSnap.gain, bypass ? 0 : Math.max(-15, Math.min(15, (eq.snapDb || 0) * scale)), now, 0);

    const lpfHz = bypass ? 16000 : Math.max(1200, Math.min(16000, eq.lpfHz));
    const lpfQ = Math.max(0.4, Math.min(2.5, eq.lpfQ ?? 0.7));
    safeSetTarget(n.eqLpf.frequency, lpfHz, now, 10000);
    safeSetTarget(n.eqLpf.Q, lpfQ, now, 0.7);
    safeSetTarget(n.eqLpf2.frequency, lpfHz, now, 10000);
    safeSetTarget(n.eqLpf2.Q, lpfQ, now, 0.7);

    // Optional drill filter
    if (drill && !bypass) {
      safeSetTarget(n.drillFilter.frequency, drill.hz, now, 1000);
      safeSetTarget(n.drillFilter.Q, Math.max(0.5, Math.min(4.0, drill.q || 1.2)), now, 1.2);
      safeSetTarget(n.drillFilter.gain, drill.gainDb, now, 0);
    } else {
      safeSetTarget(n.drillFilter.gain, 0, now, 0);
    }

    // Optional Pro-Q 4 headphone band solo (mute room air while soloing a band)
    if (soloBand && !bypass) {
      if (n.soloFilter.type !== 'bandpass') n.soloFilter.type = 'bandpass';
      safeSetTarget(n.soloFilter.frequency, Math.max(40, Math.min(12000, soloBand.hz)), now, 1000);
      safeSetTarget(n.soloFilter.Q, Math.max(1.0, Math.min(4.0, soloBand.q || 2.0)), now, 2.0);
      safeSetTarget(n.roomWet.gain, 0, now, 0);
    } else {
      if (n.soloFilter.type !== 'allpass') n.soloFilter.type = 'allpass';
      safeSetTarget(n.roomWet.gain, 0.14, now, 0.14);
    }

    // Master output level
    safeSetTarget(n.masterGain.gain, dbfsToGain(levelDbfs), now, dbfsToGain(-12));
  }

  _triggerVoice(freq, start, { duration = 2.1, gain = 0.18, startCut = 5200, endCut = 1100 } = {}) {
    const ctx = this.ctx;
    const midi = 69 + 12 * Math.log2(freq / 440);
    const sampleMidi = nearestSampleMidi(midi);

    if (sampleMidi !== null) {
      const buffer = electricBuffers.get(sampleMidi);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const microCents = (Math.random() - 0.5) * 4; // subtle ±2 cent organic string shimmer
      src.playbackRate.setValueAtTime(Math.pow(2, (midi - sampleMidi + microCents / 100) / 12), start);

      const env = ctx.createGain();
      const release = Math.min(0.08, duration * 0.25);
      const peakGain = gain * 2.1;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peakGain, start + 0.006);
      env.gain.setValueAtTime(peakGain, start + Math.max(0.02, duration - release));
      env.gain.exponentialRampToValueAtTime(0.0008, start + duration + 0.04);

      src.connect(env);
      env.connect(this.nodes.input);

      const voice = { nodes: [src], env };
      this.activeVoices.add(voice);
      src.onended = () => this.activeVoices.delete(voice);

      src.start(start);
      src.stop(start + duration + 0.08);
      return;
    }

    // Fallback electric synth if samples are still loading or offline
    const stop = start + duration + 0.15;
    const oscSaw = ctx.createOscillator();
    const oscTri = ctx.createOscillator();
    oscSaw.type = 'sawtooth';
    oscTri.type = 'triangle';
    oscSaw.frequency.setValueAtTime(freq, start);
    oscTri.frequency.setValueAtTime(freq * 1.0015, start);

    const pluckLpf = ctx.createBiquadFilter();
    pluckLpf.type = 'lowpass';
    pluckLpf.frequency.setValueAtTime(startCut, start);
    pluckLpf.frequency.exponentialRampToValueAtTime(endCut, start + Math.min(0.9, duration * 0.65));
    pluckLpf.Q.value = 0.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    oscSaw.connect(pluckLpf);
    oscTri.connect(pluckLpf);
    pluckLpf.connect(env);
    env.connect(this.nodes.input);

    const voice = { nodes: [oscSaw, oscTri], env };
    this.activeVoices.add(voice);
    oscSaw.onended = () => this.activeVoices.delete(voice);

    oscSaw.start(start);
    oscTri.start(start);
    oscSaw.stop(stop);
    oscTri.stop(stop);
  }

  strumChord(config, style = 'chord') {
    const ctx = this.ensureContext();
    if (this.activeVoices.size > 0) {
      this.stopAll();
    }
    if (config) this.applyRig(config);
    const baseTime = ctx.currentTime + 0.02;

    const beat = LOOP_BAR_SEC / 4; // 0.60s @ 100 BPM

    if (style === 'groove') {
      // Exact 1-bar 4/4 R&B pocket at 100 BPM (Am9 -> D9)
      const am9 = [110.0, 196.0, 246.94, 261.63, 329.63];
      const d9 = [146.83, 185.0, 261.63, 329.63, 392.0];
      const hits = [
        { beatOffset: 0.0, notes: am9, dur: 0.42, gain: 0.19, stagger: 0.01 },
        { beatOffset: 1.0, notes: am9.slice(1), dur: 0.14, gain: 0.12, stagger: 0.005 },
        { beatOffset: 1.5, notes: am9, dur: 0.4, gain: 0.18, stagger: 0.01 },
        { beatOffset: 2.5, notes: d9, dur: 0.42, gain: 0.19, stagger: 0.01 },
        { beatOffset: 3.5, notes: d9, dur: 0.28, gain: 0.17, stagger: 0.01 },
      ];
      for (const hit of hits) {
        const start = baseTime + hit.beatOffset * beat;
        hit.notes.forEach((f, idx) => {
          const jitter = idx === 0 ? 0 : (Math.random() - 0.5) * 0.005;
          const vel = idx === hit.notes.length - 1 ? 1.08 : idx === 0 ? 0.96 : 0.92;
          this._triggerVoice(f, Math.max(baseTime, start + idx * hit.stagger + jitter), {
            duration: hit.dur,
            gain: hit.gain * vel,
            startCut: 6600,
            endCut: 1500,
          });
        });
      }
      return;
    }

    if (style === 'lead') {
      // Exact 1-bar 4/4 upper-neck neo-soul phrase at 100 BPM
      const phrase = [
        { beatOffset: 0.0, notes: [329.63, 392.0], dur: 0.56, gain: 0.24 },
        { beatOffset: 1.0, notes: [440.0], dur: 0.28, gain: 0.27 },
        { beatOffset: 1.5, notes: [523.25], dur: 0.28, gain: 0.27 },
        { beatOffset: 2.0, notes: [587.33], dur: 0.56, gain: 0.27 },
        { beatOffset: 3.0, notes: [493.88, 659.25], dur: 0.56, gain: 0.24 },
      ];
      for (const step of phrase) {
        const start = baseTime + step.beatOffset * beat;
        step.notes.forEach((f, idx) => {
          const jitter = idx === 0 ? 0 : (Math.random() - 0.5) * 0.004;
          this._triggerVoice(f, Math.max(baseTime, start + idx * 0.011 + jitter), {
            duration: step.dur,
            gain: step.gain * (0.96 + Math.random() * 0.08),
            startCut: 7200,
            endCut: 1800,
          });
        });
      }
      return;
    }

    // Default: exact 1-bar humanized rolled Am9 chord at 100 BPM
    const chordArc = [0.95, 0.88, 0.92, 0.98, 1.04, 1.08];
    CHORD_FREQS.forEach((freq, idx) => {
      const jitter = idx === 0 ? 0 : (Math.random() - 0.5) * 0.006;
      this._triggerVoice(freq, Math.max(baseTime, baseTime + idx * 0.022 + jitter), {
        duration: LOOP_BAR_SEC - 0.08,
        gain: 0.18 * (chordArc[idx] ?? 1.0),
        startCut: 5200,
        endCut: 1100,
      });
    });
  }

  pingFrequency(hz, levelDbfs = -14) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.01;
    const dur = 0.65;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, now);

    const env = ctx.createGain();
    const peak = dbfsToGain(levelDbfs) * 0.65;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(env);
    env.connect(this.nodes.analyser);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  stopAll() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const voice of this.activeVoices) {
      try {
        voice.env.gain.cancelScheduledValues(now);
        voice.env.gain.setTargetAtTime(0.0001, now, 0.015);
        for (const node of voice.nodes || []) {
          node.stop(now + 0.06);
        }
      } catch {
        // Ignore already-stopped nodes.
      }
    }
    this.activeVoices.clear();
  }

  /**
   * Computes combined magnitude response in dB across an array of frequencies
   * using Web Audio's exact BiquadFilterNode.getFrequencyResponse().
   */
  getCompositeResponseDb(freqsFloat32, { bypass = false } = {}) {
    const totalDb = new Float32Array(freqsFloat32.length);
    if (!this.nodes || bypass) return totalDb;

    const filterNodes = [
      this.nodes.pickupWarmth,
      this.nodes.pickupNotch,
      this.nodes.pickupBite,
      this.nodes.pickupLpf,
      this.nodes.toneLpf,
      this.nodes.eqHpf,
      this.nodes.eqMud,
      this.nodes.eqMid,
      this.nodes.eqSnap,
      this.nodes.eqLpf,
      this.nodes.drillFilter,
    ];
    const mag = new Float32Array(freqsFloat32.length);
    const phase = new Float32Array(freqsFloat32.length);

    for (const node of filterNodes) {
      node.getFrequencyResponse(freqsFloat32, mag, phase);
      for (let i = 0; i < freqsFloat32.length; i += 1) {
        totalDb[i] += 20 * Math.log10(Math.max(1e-5, mag[i]));
      }
    }
    return totalDb;
  }

  /**
   * Computes single-band magnitude response in dB for Pro-Q 4 shaded band overlay.
   */
  getBandResponseDb(bandKey, freqsFloat32) {
    const out = new Float32Array(freqsFloat32.length);
    if (!this.nodes) return out;
    const map = {
      hpf: this.nodes.eqHpf,
      mud: this.nodes.eqMud,
      mid: this.nodes.eqMid,
      snap: this.nodes.eqSnap,
      lpf: this.nodes.eqLpf,
    };
    const node = map[bandKey];
    if (!node) return out;
    const mag = new Float32Array(freqsFloat32.length);
    const phase = new Float32Array(freqsFloat32.length);
    node.getFrequencyResponse(freqsFloat32, mag, phase);
    for (let i = 0; i < freqsFloat32.length; i += 1) {
      out[i] = 20 * Math.log10(Math.max(1e-5, mag[i]));
    }
    return out;
  }

  readAnalysis() {
    if (!this.nodes || !this.ctx) return null;
    this.nodes.analyser.getByteFrequencyData(this.freqData);
    this.nodes.analyser.getFloatTimeDomainData(this.timeData);

    // Auto-recover if an IIR filter ever produces NaN/Infinity
    if (!Number.isFinite(this.timeData[0])) {
      this.stopAll();
      this._buildGraph();
      return null;
    }

    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < this.timeData.length; i += 1) {
      const v = Math.abs(this.timeData[i]);
      sumSq += v * v;
      if (v > peak) peak = v;
    }
    const rms = Math.sqrt(sumSq / this.timeData.length);
    return {
      freqData: this.freqData,
      sampleRate: this.ctx.sampleRate,
      fftSize: this.nodes.analyser.fftSize,
      rmsDbfs: rms > 1e-5 ? 20 * Math.log10(rms) : -60,
      peakDbfs: peak > 1e-5 ? 20 * Math.log10(peak) : -60,
    };
  }
}
