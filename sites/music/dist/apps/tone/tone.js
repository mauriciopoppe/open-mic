import { html, useCallback, useEffect, useMemo, useRef, useState } from 'htm/preact';
import { setDomText } from '../../js/shared/dom.js';
import { readStorageJson, writeStorageJson } from '../../js/shared/storage.js';
import {
  LOOP_BAR_MS,
  ToneAudioEngine,
  preloadElectricGuitarSamples,
} from './audio.js';
import {
  DEFAULT_EQ,
  FREQ_DRILL_BANDS,
  LANDMARKS,
  RIG_DRILL_PICKUPS,
  RIG_DRILL_TONES,
  SONG_PRESETS,
  SOUND_LINGO,
  dbfsToGain,
  pickupById,
  toneKnobToHz,
} from './data.js';
import { SongRigChain, findRigForPreset, sceneToLabEq } from './rigs.js';

const SCORE_STORAGE_KEY = 'music_tone_drill_score';
const MIN_HZ = 30;
const MAX_HZ = 12000;
const GRID_HZ = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
const GUITAR_NOTE_MARKERS = [
  { hz: 82.41, label: 'E2' },
  { hz: 110.0, label: 'A2' },
  { hz: 146.83, label: 'D3' },
  { hz: 196.0, label: 'G3' },
  { hz: 246.94, label: 'B3' },
  { hz: 329.63, label: 'E4' },
  { hz: 659.25, label: 'E5' },
];
const CURVE_POINTS = 200;

const PROQ_BANDS = [
  {
    key: 'hpf',
    num: 1,
    name: 'Low Cut',
    role: 'Rumble',
    type: 'cut',
    color: '#38bdf8',
    minHz: 30,
    maxHz: 240,
    defaultHz: 40,
    defaultQ: 0.7,
    hzKey: 'hpfHz',
    qKey: 'hpfQ',
    tip: 'Low Cut (HPF) removes sub-bass rumble below this frequency so your guitar leaves room for bass & kick.',
  },
  {
    key: 'mud',
    num: 2,
    name: 'Mud / Body',
    role: 'Bell',
    type: 'bell',
    color: '#a3e635',
    minHz: 120,
    maxHz: 600,
    defaultHz: 280,
    defaultQ: 1.2,
    hzKey: 'mudHz',
    dbKey: 'mudDb',
    qKey: 'mudQ',
    tip: 'Body / Mud shapes low-mid warmth. Cut −2 to −5 dB around 250–350 Hz when chords sound boxy or cloudy.',
  },
  {
    key: 'mid',
    num: 3,
    name: 'Mid / Quack',
    role: 'Bell',
    type: 'bell',
    color: '#4ade80',
    minHz: 450,
    maxHz: 2000,
    defaultHz: 1000,
    defaultQ: 1.1,
    hzKey: 'midHz',
    dbKey: 'midDb',
    qKey: 'midQ',
    tip: 'Mid / Quack sits right where vocals live. Scoop −2 to −5 dB near 900–1000 Hz for glassy R&B space.',
  },
  {
    key: 'snap',
    num: 4,
    name: 'Snap / Bite',
    role: 'Bell',
    type: 'bell',
    color: '#f472b6',
    minHz: 1500,
    maxHz: 5500,
    defaultHz: 2600,
    defaultQ: 1.4,
    hzKey: 'snapHz',
    dbKey: 'snapDb',
    qKey: 'snapQ',
    tip: 'Snap / Bite controls pick attack and string clarity. Boost +1 to +3 dB to cut through; cut if harsh.',
  },
  {
    key: 'lpf',
    num: 5,
    name: 'High Cut',
    role: 'Cab',
    type: 'cut',
    color: '#c084fc',
    minHz: 2000,
    maxHz: 12000,
    defaultHz: 10000,
    defaultQ: 0.7,
    hzKey: 'lpfHz',
    qKey: 'lpfQ',
    tip: 'High Cut (LPF) rolls off top-end fizz above the amp cab. Pull down to 3–5 kHz for smooth R&B warmth.',
  },
];

const CURVE_FREQS = (() => {
  const arr = new Float32Array(CURVE_POINTS);
  const logMin = Math.log10(MIN_HZ);
  const logMax = Math.log10(MAX_HZ);
  for (let i = 0; i < CURVE_POINTS; i += 1) {
    const t = i / (CURVE_POINTS - 1);
    arr[i] = Math.pow(10, logMin + t * (logMax - logMin));
  }
  return arr;
})();

function freqToX(hz, width) {
  const clamped = Math.max(MIN_HZ, Math.min(MAX_HZ, hz));
  const t = (Math.log10(clamped) - Math.log10(MIN_HZ)) / (Math.log10(MAX_HZ) - Math.log10(MIN_HZ));
  return t * width;
}

function xToFreq(x, width) {
  const t = Math.max(0, Math.min(1, x / width));
  return Math.pow(10, Math.log10(MIN_HZ) + t * (Math.log10(MAX_HZ) - Math.log10(MIN_HZ)));
}

function dbToY(db, padTop, plotH) {
  const zeroY = padTop + plotH / 2;
  return zeroY - (Math.max(-18, Math.min(18, db)) / 18) * (plotH / 2);
}

function yToDb(y, padTop, plotH) {
  const zeroY = padTop + plotH / 2;
  return Math.max(-12, Math.min(12, ((zeroY - y) / (plotH / 2)) * 18));
}

function bandParams(eq, band) {
  return {
    hz: eq[band.hzKey] ?? band.defaultHz,
    db: band.dbKey ? (eq[band.dbKey] ?? 0) : 0,
    q: eq[band.qKey] ?? band.defaultQ,
  };
}

/**
 * Exact RBJ Audio EQ Cookbook biquad magnitude (dB) so the Pro-Q 4 curve
 * updates instantaneously at 60fps for Freq, Gain, and Q (even before audio starts).
 */
function biquadMagDb(type, f0, q, gainDb, freqs, fs = 44100) {
  const out = new Float32Array(freqs.length);
  const w0 = (2 * Math.PI * Math.max(20, Math.min(fs * 0.45, f0))) / fs;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const safeQ = Math.max(0.35, q);
  const alpha = sinW0 / (2 * safeQ);
  const A = Math.pow(10, gainDb / 40);

  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let a0 = 1;
  let a1 = 0;
  let a2 = 0;

  if (type === 'highpass') {
    b0 = (1 + cosW0) / 2;
    b1 = -(1 + cosW0);
    b2 = (1 + cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === 'lowpass') {
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === 'lowshelf') {
    const beta = Math.sqrt(A) / safeQ;
    b0 = A * ((A + 1) - (A - 1) * cosW0 + beta * sinW0);
    b1 = 2 * A * ((A - 1) - (A + 1) * cosW0);
    b2 = A * ((A + 1) - (A - 1) * cosW0 - beta * sinW0);
    a0 = (A + 1) + (A - 1) * cosW0 + beta * sinW0;
    a1 = -2 * ((A - 1) + (A + 1) * cosW0);
    a2 = (A + 1) + (A - 1) * cosW0 - beta * sinW0;
  } else {
    // peaking bell
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  }

  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  for (let i = 0; i < freqs.length; i += 1) {
    const w = (2 * Math.PI * freqs[i]) / fs;
    const cos1 = Math.cos(w);
    const sin1 = Math.sin(w);
    const cos2 = Math.cos(2 * w);
    const sin2 = Math.sin(2 * w);

    const numRe = nb0 + nb1 * cos1 + nb2 * cos2;
    const numIm = -nb1 * sin1 - nb2 * sin2;
    const denRe = 1 + na1 * cos1 + na2 * cos2;
    const denIm = -na1 * sin1 - na2 * sin2;

    const magSq = (numRe * numRe + numIm * numIm) / Math.max(1e-12, denRe * denRe + denIm * denIm);
    out[i] = 10 * Math.log10(Math.max(1e-6, magSq));
  }
  return out;
}

function evalProQBandDb(eq, band, freqs, gainScale = 100) {
  const bp = bandParams(eq, band);
  const scale = Math.max(0, Math.min(2, gainScale / 100));
  const filterType = band.key === 'hpf' ? 'highpass' : band.key === 'lpf' ? 'lowpass' : 'peaking';
  const mag = biquadMagDb(filterType, bp.hz, bp.q, bp.db * scale, freqs);
  // Match Pro-Q 4's standard 24 dB/oct Low Cut / High Cut (2 cascaded 2nd-order stages)
  if (band.type === 'cut') {
    for (let i = 0; i < mag.length; i += 1) {
      mag[i] *= 2;
    }
  }
  return mag;
}

function evalProQCompositeDb(eq, freqs, gainScale = 100) {
  const total = new Float32Array(freqs.length);
  for (const band of PROQ_BANDS) {
    const bandDb = evalProQBandDb(eq, band, freqs, gainScale);
    for (let i = 0; i < freqs.length; i += 1) {
      total[i] += bandDb[i];
    }
  }
  return total;
}

function evalGuitarRigDb(pickupId, toneKnob, freqs) {
  const pickup = pickupById(pickupId);
  const stages = [
    biquadMagDb('lowshelf', 240, 0.707, pickup.warmthDb, freqs),
    biquadMagDb('peaking', pickup.midNotchHz, 1.6, pickup.midNotchDb, freqs),
    biquadMagDb('peaking', 2800, 1.1, pickup.biteDb, freqs),
    biquadMagDb('lowpass', pickup.lpfHz, 0.85, 0, freqs),
    biquadMagDb('lowpass', toneKnobToHz(toneKnob), 1.15, 0, freqs),
  ];
  const total = new Float32Array(freqs.length);
  for (const stage of stages) {
    for (let i = 0; i < freqs.length; i += 1) {
      total[i] += stage[i];
    }
  }
  return total;
}

function formatHz(hz) {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${Math.round(hz)} Hz`;
}

function randomItem(list, excludeId = null) {
  const pool = excludeId && list.length > 1 ? list.filter((item) => item.id !== excludeId) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

function createFreqRound(prevId = null) {
  const band = randomItem(FREQ_DRILL_BANDS, prevId);
  return {
    kind: 'freq',
    band,
    guessId: null,
    hintShown: false,
  };
}

function createRigRound(prevKey = null) {
  let pickup = randomItem(RIG_DRILL_PICKUPS);
  let tone = randomItem(RIG_DRILL_TONES);
  for (let i = 0; i < 4 && `${pickup.id}:${tone.id}` === prevKey; i += 1) {
    pickup = randomItem(RIG_DRILL_PICKUPS);
    tone = randomItem(RIG_DRILL_TONES);
  }
  return {
    kind: 'rig',
    pickup,
    tone,
    dialPickupId: 'pos3',
    dialTone: 6,
    submitted: false,
    hintShown: false,
  };
}

function DrillEqCanvas({ revealed, band, gainDb }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width));
    const height = Math.max(130, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padTop = 14;
    const padBottom = 30;
    const padRight = 30;
    const plotW = width - padRight;
    const plotH = height - padTop - padBottom;
    const zeroY = padTop + plotH / 2;

    // Horizontal dB lines
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    for (const db of [-12, 0, 12]) {
      const y = dbToY(db, padTop, plotH);
      ctx.strokeStyle = db === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(168,166,181,0.55)';
      ctx.fillText(db > 0 ? `+${db}` : String(db), width - 4, y + 3);
    }

    // Vertical Hz lines
    ctx.textAlign = 'center';
    for (const hz of GRID_HZ) {
      const x = freqToX(hz, plotW);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, height - padBottom);
      ctx.stroke();
      ctx.fillStyle = 'rgba(168,166,181,0.65)';
      ctx.fillText(hz >= 1000 ? `${hz / 1000}k` : String(hz), x, height - 12);
    }

    if (!revealed || !band) {
      ctx.font = '600 13px Inter, ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(168, 166, 181, 0.72)';
      ctx.fillText('?  Listen to Target vs Dry — pick the moving frequency band below', plotW / 2, zeroY - 6);
      return;
    }

    const curve = biquadMagDb('peaking', band.hz, band.q, gainDb, CURVE_FREQS);
    ctx.beginPath();
    ctx.moveTo(0, zeroY);
    for (let i = 0; i < CURVE_POINTS; i += 1) {
      ctx.lineTo(freqToX(CURVE_FREQS[i], plotW), dbToY(curve[i], padTop, plotH));
    }
    ctx.lineTo(plotW, zeroY);
    ctx.closePath();
    ctx.fillStyle = `${band.color}36`;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < CURVE_POINTS; i += 1) {
      const x = freqToX(CURVE_FREQS[i], plotW);
      const y = dbToY(curve[i], padTop, plotH);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band.color;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const bx = freqToX(band.hz, plotW);
    const by = dbToY(gainDb, padTop, plotH);
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fillStyle = band.color;
    ctx.fill();

    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#f8f5ed';
    ctx.fillText(
      `${band.label} (${gainDb > 0 ? `+${gainDb}` : gainDb} dB)`,
      Math.max(60, Math.min(plotW - 60, bx)),
      gainDb > 0 ? Math.max(padTop + 14, by - 12) : Math.min(height - padBottom - 8, by + 20)
    );
  }, [band, gainDb, revealed]);

  return html`
    <div class="canvas-wrap proq-screen">
      <canvas ref=${canvasRef} class="drill-eq-canvas"></canvas>
    </div>
  `;
}

const SWITCH_POSITIONS = [
  { id: 'pos5', num: 5, x: 54, angle: -24, short: 'Neck' },
  { id: 'pos4', num: 4, x: 122, angle: -12, short: 'N+M' },
  { id: 'pos3', num: 3, x: 190, angle: 0, short: 'Mid' },
  { id: 'pos2', num: 2, x: 258, angle: 12, short: 'M+B' },
  { id: 'pos1', num: 1, x: 326, angle: 24, short: 'Bridge' },
];

const STRING_YS = [24, 34, 44, 54, 64, 74];

function HssStratVisual({ pickupId, onSelect }) {
  const svgRef = useRef(null);
  const draggingRef = useRef(false);
  const lastIdRef = useRef(pickupId);
  lastIdRef.current = pickupId;

  const neckOn = pickupId === 'pos5' || pickupId === 'pos4';
  const midOn = pickupId === 'pos4' || pickupId === 'pos3' || pickupId === 'pos2';
  const bridgeInnerOn = pickupId === 'pos2' || pickupId === 'pos1';
  const bridgeOuterOn = pickupId === 'pos1';
  const activeIdx = Math.max(
    0,
    SWITCH_POSITIONS.findIndex((s) => s.id === pickupId)
  );
  const activeSwitch = SWITCH_POSITIONS[activeIdx];
  const activePickup = pickupById(pickupId);

  const pickPositionFromClientX = useCallback(
    (clientX, force = false) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const svgX = ((clientX - rect.left) / rect.width) * 380;
      let nearest = SWITCH_POSITIONS[0];
      let bestDist = Infinity;
      for (const pos of SWITCH_POSITIONS) {
        const d = Math.abs(svgX - pos.x);
        if (d < bestDist) {
          bestDist = d;
          nearest = pos;
        }
      }
      if (force || nearest.id !== lastIdRef.current) {
        onSelect(nearest.id);
      }
    },
    [onSelect]
  );

  const handleSwitchPointerDown = useCallback(
    (e) => {
      e.preventDefault();
      draggingRef.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pickPositionFromClientX(e.clientX, true);
    },
    [pickPositionFromClientX]
  );

  const handleSwitchPointerMove = useCallback(
    (e) => {
      if (!draggingRef.current) return;
      pickPositionFromClientX(e.clientX);
    },
    [pickPositionFromClientX]
  );

  const handleSwitchPointerUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  const handleSwitchKeyDown = useCallback(
    (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = SWITCH_POSITIONS[Math.min(SWITCH_POSITIONS.length - 1, activeIdx + 1)];
        onSelect(next.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = SWITCH_POSITIONS[Math.max(0, activeIdx - 1)];
        onSelect(prev.id);
      }
    },
    [activeIdx, onSelect]
  );

  const renderPoles = (cx, active) =>
    STRING_YS.map(
      (y, i) => html`
        <circle
          key=${`${cx}-${i}`}
          cx=${cx}
          cy=${y}
          r="2.7"
          class=${active ? 'pole active' : 'pole'}
        />
      `
    );

  return html`
    <div class="strat-visual">
      <svg
        ref=${svgRef}
        viewBox="0 0 380 176"
        class="strat-svg"
        role="group"
        aria-label=${`HSS Stratocaster pickups: ${activePickup.short} ${activePickup.name}`}
      >
        <defs>
          <filter id="pickupGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="pickguardGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#222334" />
            <stop offset="100%" stop-color="#171825" />
          </linearGradient>
        </defs>

        <!-- Strat pickguard silhouette -->
        <path
          d="M 14 12 L 320 8 C 346 8 364 24 362 52 L 358 134 C 356 160 338 170 300 170 L 56 168 C 24 167 12 152 12 122 Z"
          fill="url(#pickguardGrad)"
          stroke="rgba(255,255,255,0.12)"
          stroke-width="1.2"
        />

        <!-- Neck & Bridge direction cues -->
        <text x="24" y="96" class="svg-hint">NECK</text>
        <text x="348" y="96" text-anchor="end" class="svg-hint">BRIDGE</text>

        <!-- 6 guitar strings -->
        ${STRING_YS.map(
          (y, idx) => html`
            <line
              key=${`s-${idx}`}
              x1="8"
              y1=${y}
              x2="372"
              y2=${y}
              stroke="rgba(248,245,237,0.22)"
              stroke-width=${0.75 + idx * 0.22}
            />
          `
        )}

        <!-- Bridge saddles -->
        <rect
          x="342"
          y="16"
          width="18"
          height="66"
          rx="4"
          fill="#1b1c2a"
          stroke="rgba(255,255,255,0.14)"
        />

        <!-- Neck Single-Coil (Pos 5) -->
        <g
          class=${`pickup-coil ${neckOn ? 'active' : ''}`}
          filter=${neckOn ? 'url(#pickupGlow)' : undefined}
          onClick=${() => onSelect('pos5')}
        >
          <rect x="64" y="14" width="24" height="70" rx="11" class="coil-body" />
          ${renderPoles(76, neckOn)}
        </g>

        <!-- Middle Single-Coil (Pos 3) -->
        <g
          class=${`pickup-coil ${midOn ? 'active' : ''}`}
          filter=${midOn ? 'url(#pickupGlow)' : undefined}
          onClick=${() => onSelect('pos3')}
        >
          <rect x="164" y="14" width="24" height="70" rx="11" class="coil-body" />
          ${renderPoles(176, midOn)}
        </g>

        <!-- Bridge Humbucker (Double Coil: inner split + outer) -->
        <g class="humbucker-frame">
          <rect
            x="256"
            y="12"
            width="56"
            height="74"
            rx="8"
            fill="rgba(10,10,16,0.7)"
            stroke="rgba(255,255,255,0.14)"
          />
          <g
            class=${`pickup-coil ${bridgeInnerOn ? 'active' : ''}`}
            filter=${bridgeInnerOn ? 'url(#pickupGlow)' : undefined}
            onClick=${() => onSelect(pickupId === 'pos2' ? 'pos1' : 'pos2')}
          >
            <rect x="261" y="16" width="22" height="66" rx="8" class="coil-body" />
            ${renderPoles(272, bridgeInnerOn)}
          </g>
          <g
            class=${`pickup-coil ${bridgeOuterOn ? 'active' : ''}`}
            filter=${bridgeOuterOn ? 'url(#pickupGlow)' : undefined}
            onClick=${() => onSelect('pos1')}
          >
            <rect x="285" y="16" width="22" height="66" rx="8" class="coil-body" />
            ${renderPoles(296, bridgeOuterOn)}
          </g>
        </g>

        <!-- Interactive 5-Way Blade Switch (wide mobile-friendly tap & drag zone) -->
        <g
          class="blade-switch-group"
          role="slider"
          tabIndex="0"
          aria-label="5-way pickup blade switch"
          aria-valuemin="1"
          aria-valuemax="5"
          aria-valuenow=${activeSwitch.num}
          aria-valuetext=${`${activePickup.short} ${activePickup.name}`}
          onPointerDown=${handleSwitchPointerDown}
          onPointerMove=${handleSwitchPointerMove}
          onPointerUp=${handleSwitchPointerUp}
          onPointerCancel=${handleSwitchPointerUp}
          onKeyDown=${handleSwitchKeyDown}
        >
          <!-- Full-width generous touch/click hit area -->
          <rect x="14" y="98" width="352" height="74" rx="12" fill="transparent" />

          <!-- Switch mounting screws -->
          <circle cx="32" cy="119" r="3" fill="rgba(255,255,255,0.22)" />
          <circle cx="348" cy="119" r="3" fill="rgba(255,255,255,0.22)" />

          <!-- Wide blade slot -->
          <rect
            x="42"
            y="113"
            width="296"
            height="12"
            rx="6"
            fill="#0b0c12"
            stroke="rgba(255,255,255,0.18)"
          />

          <!-- Large tappable position zones & labels inside SVG -->
          ${SWITCH_POSITIONS.map((pos) => {
            const isActive = pos.id === pickupId;
            return html`
              <g key=${pos.id}>
                <rect
                  x=${pos.x - 28}
                  y="134"
                  width="56"
                  height="28"
                  rx="8"
                  class=${isActive ? 'switch-zone active' : 'switch-zone'}
                />
                <circle cx=${pos.x} cy="119" r="2.8" class=${isActive ? 'detent active' : 'detent'} />
                <text
                  x=${pos.x}
                  y="146"
                  text-anchor="middle"
                  class=${isActive ? 'switch-label active' : 'switch-label'}
                >
                  Pos ${pos.num}
                </text>
                <text
                  x=${pos.x}
                  y="157"
                  text-anchor="middle"
                  class=${isActive ? 'switch-sub active' : 'switch-sub'}
                >
                  ${pos.short}
                </text>
              </g>
            `;
          })}

          <!-- Animated Strat Blade Tip -->
          <g
            class="blade-tip"
            style=${`transform: translate(${activeSwitch.x}px, 119px) rotate(${activeSwitch.angle}deg)`}
          >
            <rect
              x="-6"
              y="-15"
              width="12"
              height="30"
              rx="5"
              fill="#f8f5ed"
              stroke="#21151a"
              stroke-width="1.4"
            />
            <line x1="0" y1="-9" x2="0" y2="9" stroke="rgba(33,21,26,0.35)" stroke-width="1.4" />
          </g>
        </g>
      </svg>
    </div>
  `;
}

function RotaryKnob({
  label,
  value,
  min,
  max,
  step = 0.5,
  defaultValue = max,
  displayCenter,
  subtitle,
  accentColor = '#f2c66e',
  minLabel,
  maxLabel,
  onChange,
}) {
  const dragRef = useRef(null);

  const clampVal = (v) => {
    const snapped = Math.round(v / step) * step;
    return Math.max(min, Math.min(max, Number(snapped.toFixed(4))));
  };

  const handlePointerDown = useCallback(
    (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragRef.current = { startY: e.clientY, startVal: value };
    },
    [value]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!dragRef.current) return;
      const deltaY = dragRef.current.startY - e.clientY;
      const range = max - min;
      const next = clampVal(dragRef.current.startVal + (deltaY / 140) * range);
      if (next !== value) onChange(next);
    },
    [max, min, onChange, step, value]
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const handleWheel = useCallback(
    (e) => {
      e.preventDefault();
      const next = clampVal(value + (e.deltaY < 0 ? step : -step));
      if (next !== value) onChange(next);
    },
    [max, min, onChange, step, value]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        onChange(clampVal(value + step));
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        onChange(clampVal(value - step));
      } else if (e.key === 'Home') {
        e.preventDefault();
        onChange(min);
      } else if (e.key === 'End') {
        e.preventDefault();
        onChange(max);
      }
    },
    [max, min, onChange, step, value]
  );

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const angle = -135 + norm * 270;
  const arcLen = 2 * Math.PI * 42 * (270 / 360);
  const activeArc = Math.max(0.1, norm * arcLen);

  return html`
    <div class="knob-unit">
      <div class="knob-title">${label}</div>
      <svg
        viewBox="0 0 110 110"
        class="knob-svg interactive"
        role="slider"
        tabIndex="0"
        aria-label=${label}
        aria-valuemin=${min}
        aria-valuemax=${max}
        aria-valuenow=${value}
        aria-valuetext=${`${label} ${displayCenter}, ${subtitle}`}
        onPointerDown=${handlePointerDown}
        onPointerMove=${handlePointerMove}
        onPointerUp=${handlePointerUp}
        onPointerCancel=${handlePointerUp}
        onWheel=${handleWheel}
        onDoubleClick=${() => onChange(defaultValue)}
        onKeyDown=${handleKeyDown}
      >
        <circle
          cx="55"
          cy="55"
          r="42"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          stroke-width="4"
          stroke-linecap="round"
          stroke-dasharray=${`${arcLen} 300`}
          transform="rotate(135 55 55)"
        />
        <circle
          cx="55"
          cy="55"
          r="42"
          fill="none"
          stroke=${accentColor}
          stroke-width="4"
          stroke-linecap="round"
          stroke-dasharray=${`${activeArc} 300`}
          transform="rotate(135 55 55)"
        />
        <circle cx="55" cy="55" r="33" fill="#181926" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" />
        <circle cx="55" cy="55" r="24" fill="#232436" stroke="rgba(255,255,255,0.1)" />
        <g style=${`transform: rotate(${angle}deg); transform-origin: 55px 55px; transition: transform 70ms ease-out;`}>
          <line x1="55" y1="25" x2="55" y2="37" stroke=${accentColor} stroke-width="3.2" stroke-linecap="round" />
        </g>
        <text x="55" y="60" text-anchor="middle" class="knob-num">${displayCenter}</text>
        <text x="24" y="98" text-anchor="middle" class="knob-end">${minLabel}</text>
        <text x="86" y="98" text-anchor="middle" class="knob-end">${maxLabel}</text>
      </svg>
      <div class="knob-sub">${subtitle}</div>
    </div>
  `;
}

function LogicMixerStrip({
  muted,
  onToggleMute,
  peakTextRef,
  rmsFillRef,
  peakHoldRef,
  onResetPeak,
}) {
  return html`
    <div class="mixer-strip" aria-label="Output dBFS meter">
      <button
        type="button"
        class="mixer-mute-btn"
        aria-pressed=${String(muted)}
        title="Mute output"
        onClick=${onToggleMute}
      >
        M
      </button>

      <div class="mixer-bar-wrap" aria-hidden="true">
        <div class="mixer-bar-track">
          <div ref=${rmsFillRef} class="mixer-bar-fill" style="width:0%"></div>
          <div ref=${peakHoldRef} class="mixer-peak-line" style="left:0%;opacity:0"></div>
        </div>
        <div class="mixer-bar-track">
          <div class="mixer-bar-fill mirror" style="width:0%"></div>
        </div>
      </div>

      <button
        type="button"
        class="mixer-peak-lcd"
        title="Peak dBFS (click to reset)"
        onClick=${onResetPeak}
      >
        <span ref=${peakTextRef}>−∞</span>
      </button>
    </div>
  `;
}

function parseToneParam(param) {
  const parts = String(param || 'lab').split('/').filter(Boolean);
  if (parts[0] === 'drill') return { view: 'drill', sub: '' };
  if (parts[0] === 'lab' || parts[0] === 'rigs') return { view: 'lab', sub: parts[1] || '' };
  return { view: 'lab', sub: parts[0] || '' };
}

function volumeKnobToDbfs(vol) {
  if (vol <= 0) return -96;
  return -36 + (Math.min(10, vol) / 10) * 26; // 10 -> -10 dBFS, 0.5 -> -34.7 dBFS
}

export function ToneApp({ active, param, onNavigate, onTitleChange }) {
  const initialRoute = useMemo(() => parseToneParam(param), []);
  const initialPreset = useMemo(
    () =>
      initialRoute.view === 'lab' && initialRoute.sub
        ? SONG_PRESETS.find((item) => item.id === initialRoute.sub) || null
        : null,
    [initialRoute]
  );

  const [view, setView] = useState(initialRoute.view); // 'lab' | 'drill'
  const [rigSceneIdx, setRigSceneIdx] = useState(0);
  const [playStyle, setPlayStyle] = useState('chord'); // 'chord' | 'groove' | 'lead'
  const [pickupId, setPickupId] = useState(initialPreset ? initialPreset.pickupId : 'pos4');
  const [toneKnob, setToneKnob] = useState(initialPreset ? initialPreset.toneKnob : 8);
  const [volumeKnob, setVolumeKnob] = useState(10);
  const levelDbfs = volumeKnobToDbfs(volumeKnob);
  const [muted, setMuted] = useState(false);
  const [eq, setEq] = useState(initialPreset ? initialPreset.eq : DEFAULT_EQ);
  const [eqGainScale, setEqGainScale] = useState(100);
  const [selectedBandKey, setSelectedBandKey] = useState('mud');
  const [soloActive, setSoloActive] = useState(false);
  const [songPresetId, setSongPresetId] = useState(initialPreset ? initialPreset.id : '');
  const [lingoId, setLingoId] = useState(initialPreset ? '' : 'flat');
  const [bypass, setBypass] = useState(false);
  const [looping, setLooping] = useState(false);

  // Ear drill state
  const [drillMode, setDrillMode] = useState('rig'); // 'rig' | 'freq'
  const [drillHearDial, setDrillHearDial] = useState(true); // Guided tier: hear your dial as you match
  const [freqCutMode, setFreqCutMode] = useState(false);
  const [drillLooping, setDrillLooping] = useState(false);
  const [round, setRound] = useState(() => createRigRound());
  const [score, setScore] = useState(() => {
    const saved = readStorageJson(SCORE_STORAGE_KEY, { correct: 0, total: 0, streak: 0 });
    return {
      correct: Number(saved.correct) || 0,
      total: Number(saved.total) || 0,
      streak: Number(saved.streak) || 0,
    };
  });

  const engineRef = useRef(null);
  const canvasRef = useRef(null);
  const dragBandRef = useRef(null);
  const rmsFillRef = useRef(null);
  const peakHoldRef = useRef(null);
  const peakTextRef = useRef(null);
  const peakStateRef = useRef({ holdDb: -60, holdAt: 0 });
  const prevRigRef = useRef(null);
  const loopTimerRef = useRef(null);
  const dialStrumTimerRef = useRef(null);
  const meterTickRef = useRef(0);

  const selectedBand = useMemo(
    () => PROQ_BANDS.find((b) => b.key === selectedBandKey) || PROQ_BANDS[1],
    [selectedBandKey]
  );

  const eqRef = useRef(eq);
  eqRef.current = eq;
  const eqGainScaleRef = useRef(eqGainScale);
  eqGainScaleRef.current = eqGainScale;
  const selectedBandRef = useRef(selectedBand);
  selectedBandRef.current = selectedBand;

  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new ToneAudioEngine();
    }
    return engineRef.current;
  }, []);

  const triggerStrum = useCallback(
    (config, style = playStyleRef.current) => {
      getEngine().strumChord(config, style);
    },
    [getEngine]
  );

  const currentRigConfig = useMemo(() => {
    const bp = bandParams(eq, selectedBand);
    return {
      pickupId,
      toneKnob,
      eq,
      eqGainScale,
      levelDbfs: muted ? -96 : levelDbfs,
      bypass,
      drill: null,
      soloBand: soloActive ? { hz: bp.hz, q: Math.max(1.4, bp.q * 1.4) } : null,
    };
  }, [bypass, eq, eqGainScale, levelDbfs, muted, pickupId, selectedBand, soloActive, toneKnob]);

  const currentRigConfigRef = useRef(currentRigConfig);
  currentRigConfigRef.current = currentRigConfig;
  const playStyleRef = useRef(playStyle);
  playStyleRef.current = playStyle;

  // Sync live audio parameters whenever Lab controls change
  useEffect(() => {
    if (view !== 'lab') return;
    engineRef.current?.applyRig(currentRigConfig);
  }, [currentRigConfig, view]);

  // Lazy-preload real electric guitar samples when #tone is first visited
  useEffect(() => {
    if (active) {
      preloadElectricGuitarSamples();
    }
  }, [active]);

  // Keyboard shortcuts: R = Play, T = Hear Target (drill), G = Hear Your Guess/Dial (drill)
  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const key = e.key.toLowerCase();
      if (key !== 'r' && key !== 't' && key !== 'g') return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (view === 'lab') {
        if (key === 'r') {
          e.preventDefault();
          triggerStrum(currentRigConfigRef.current, playStyleRef.current);
        }
        return;
      }
      if (key === 'r' || key === 't') {
        e.preventDefault();
        playDrillMysteryRef.current();
      } else if (key === 'g' && canHearGuessRef.current) {
        e.preventDefault();
        playDrillGuessRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, triggerStrum, view]);

  // Stop playback and loops when navigating away from #tone or switching views
  useEffect(() => {
    if (!active) {
      setLooping(false);
      setDrillLooping(false);
      engineRef.current?.stopAll();
    }
  }, [active]);

  useEffect(() => {
    if (view !== 'lab') {
      setLooping(false);
    }
    if (view !== 'drill') {
      setDrillLooping(false);
    }
    engineRef.current?.stopAll();
  }, [view]);

  // Auto-loop interval in Lab view (reads latest rig via ref so dragging never re-triggers strums)
  useEffect(() => {
    clearInterval(loopTimerRef.current);
    if (!active || view !== 'lab' || !looping) return undefined;

    triggerStrum(currentRigConfigRef.current, playStyleRef.current);
    loopTimerRef.current = setInterval(() => {
      triggerStrum(currentRigConfigRef.current, playStyleRef.current);
    }, LOOP_BAR_MS);

    return () => clearInterval(loopTimerRef.current);
  }, [active, looping, triggerStrum, view]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(loopTimerRef.current);
      engineRef.current?.stopAll();
    };
  }, []);

  // 60fps HiDPI canvas (live FFT + composite EQ/Pickup/Tone curve) + dBFS meter
  useEffect(() => {
    if (!active || view !== 'lab') return undefined;
    let rafId = 0;

    const draw = (now) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(240, Math.round(rect.width));
        const height = Math.max(140, Math.round(rect.height));

        if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
        }

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const padTop = 18;
        const padBottom = 38;
        const padRight = 32;
        const plotW = width - padRight;
        const plotH = height - padTop - padBottom;
        const zeroY = padTop + plotH / 2;

        // Subtle Pro-Q 4 horizontal dB gridlines (+12, +6, 0, -6, -12)
        ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        for (const db of [-12, -6, 0, 6, 12]) {
          const y = dbToY(db, padTop, plotH);
          ctx.strokeStyle = db === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.06)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(plotW, y);
          ctx.stroke();
          ctx.fillStyle = db === 0 ? 'rgba(248, 245, 237, 0.7)' : 'rgba(168, 166, 181, 0.55)';
          ctx.fillText(db > 0 ? `+${db}` : String(db), width - 4, y + 3);
        }

        // Vertical log-Hz gridlines
        ctx.textAlign = 'center';
        for (const hz of GRID_HZ) {
          const x = freqToX(hz, plotW);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.beginPath();
          ctx.moveTo(x, padTop);
          ctx.lineTo(x, height - padBottom);
          ctx.stroke();
          ctx.fillStyle = 'rgba(168, 166, 181, 0.7)';
          ctx.fillText(hz >= 1000 ? `${hz / 1000}k` : String(hz), x, height - 22);
        }

        // Pro-Q 4 bottom guitar-note strip (E2, A2, D3, G3, B3, E4, E5)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(0, height - 16, plotW, 16);
        ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
        for (const marker of GUITAR_NOTE_MARKERS) {
          const x = freqToX(marker.hz, plotW);
          ctx.fillStyle = 'rgba(135, 181, 255, 0.72)';
          ctx.fillText(marker.label, x, height - 5);
        }

        const analysis = engineRef.current?.readAnalysis();
        if (analysis) {
          const { freqData, sampleRate, fftSize, peakDbfs } = analysis;
          const binHz = sampleRate / fftSize;

          // Live FFT fill
          ctx.beginPath();
          ctx.moveTo(0, height - padBottom);
          for (let i = 1; i < freqData.length; i += 1) {
            const f = i * binHz;
            if (f < MIN_HZ || f > MAX_HZ) continue;
            const x = freqToX(f, plotW);
            const norm = freqData[i] / 255;
            const y = height - padBottom - norm * plotH;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(plotW, height - padBottom);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, padTop, 0, height - padBottom);
          grad.addColorStop(0, 'rgba(135, 181, 255, 0.3)');
          grad.addColorStop(1, 'rgba(135, 181, 255, 0.02)');
          ctx.fillStyle = grad;
          ctx.fill();

          if (now - meterTickRef.current > 33) {
            meterTickRef.current = now;
            const livePct = Math.max(0, Math.min(100, ((peakDbfs + 48) / 48) * 100));
            const ps = peakStateRef.current;
            if (peakDbfs >= ps.holdDb || now - ps.holdAt > 1400) {
              ps.holdDb = Math.max(peakDbfs, ps.holdDb - 1.5);
              if (peakDbfs >= ps.holdDb) ps.holdAt = now;
            }
            const holdPct = Math.max(0, Math.min(100, ((ps.holdDb + 48) / 48) * 100));

            if (rmsFillRef.current) {
              rmsFillRef.current.style.width = `${livePct}%`;
              const mirror = rmsFillRef.current.parentElement?.nextElementSibling?.firstElementChild;
              if (mirror) mirror.style.width = `${Math.max(0, livePct - 2)}%`;
            }
            if (peakHoldRef.current) {
              peakHoldRef.current.style.left = `${holdPct}%`;
              peakHoldRef.current.style.opacity = ps.holdDb <= -54 ? '0' : '1';
            }
            setDomText(
              peakTextRef.current,
              ps.holdDb <= -54 ? '−∞' : ps.holdDb.toFixed(1)
            );
          }
        }

        // Pro-Q 4 shaded fill & outline for currently selected EQ band (instant analytic response)
        const curBand = selectedBandRef.current;
        const curEq = eqRef.current;
        const curScale = eqGainScaleRef.current;
        if (!bypass && curBand) {
          const bandDb = evalProQBandDb(curEq, curBand, CURVE_FREQS, curScale);
          ctx.beginPath();
          ctx.moveTo(0, zeroY);
          for (let i = 0; i < CURVE_POINTS; i += 1) {
            const x = freqToX(CURVE_FREQS[i], plotW);
            const y = dbToY(bandDb[i], padTop, plotH);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(plotW, zeroY);
          ctx.closePath();
          ctx.fillStyle = `${curBand.color}30`;
          ctx.fill();

          ctx.beginPath();
          for (let i = 0; i < CURVE_POINTS; i += 1) {
            const x = freqToX(CURVE_FREQS[i], plotW);
            const y = dbToY(bandDb[i], padTop, plotH);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `${curBand.color}aa`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Previous Guitar Rig curve (faded dashed coral — same color family for instant A/B)
        const prevRig = prevRigRef.current;
        if (!bypass && prevRig) {
          const prevDb = evalGuitarRigDb(prevRig.pickupId, prevRig.toneKnob, CURVE_FREQS);
          ctx.beginPath();
          for (let i = 0; i < CURVE_POINTS; i += 1) {
            const x = freqToX(CURVE_FREQS[i], plotW);
            const y = dbToY(Math.max(-18, Math.min(18, prevDb[i])), padTop, plotH);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(244, 139, 114, 0.34)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Current Guitar Rig (HSS Pickup + Tone Knob) solid coral curve
        const curRig = currentRigConfigRef.current;
        if (!bypass && curRig) {
          const rigDb = evalGuitarRigDb(curRig.pickupId, curRig.toneKnob, CURVE_FREQS);
          ctx.beginPath();
          for (let i = 0; i < CURVE_POINTS; i += 1) {
            const x = freqToX(CURVE_FREQS[i], plotW);
            const y = dbToY(Math.max(-18, Math.min(18, rigDb[i])), padTop, plotH);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(244, 139, 114, 0.9)';
          ctx.lineWidth = 1.9;
          ctx.stroke();
        }

        // Master 5-band Pro-Q 4 composite EQ curve (shaded gold hills + outline, like Pro-Q 4)
        const responseDb = bypass ? null : evalProQCompositeDb(curEq, CURVE_FREQS, curScale);
        if (responseDb) {
          ctx.beginPath();
          ctx.moveTo(0, zeroY);
          for (let i = 0; i < CURVE_POINTS; i += 1) {
            const x = freqToX(CURVE_FREQS[i], plotW);
            const db = Math.max(-18, Math.min(18, responseDb[i]));
            ctx.lineTo(x, dbToY(db, padTop, plotH));
          }
          ctx.lineTo(plotW, zeroY);
          ctx.closePath();
          ctx.fillStyle = 'rgba(242, 198, 110, 0.14)';
          ctx.fill();
        }
        ctx.beginPath();
        for (let i = 0; i < CURVE_POINTS; i += 1) {
          const x = freqToX(CURVE_FREQS[i], plotW);
          const db = responseDb ? Math.max(-18, Math.min(18, responseDb[i])) : 0;
          const y = dbToY(db, padTop, plotH);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = bypass ? 'rgba(168, 166, 181, 0.45)' : '#f2c66e';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Pro-Q 4 interactive band dots (dots stay at raw band gain while Gain Scale smooths the gold hills)
        for (const band of PROQ_BANDS) {
          const bp = bandParams(curEq, band);
          const bx = freqToX(bp.hz, plotW);
          const by = dbToY(bp.db, padTop, plotH);
          const isSel = band.key === curBand.key;

          if (isSel) {
            ctx.beginPath();
            ctx.arc(bx, by, 12, 0, Math.PI * 2);
            ctx.fillStyle = `${band.color}2e`;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(bx, by, isSel ? 7.5 : 6, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? band.color : '#171825';
          ctx.strokeStyle = band.color;
          ctx.lineWidth = isSel ? 2.2 : 1.8;
          ctx.fill();
          ctx.stroke();

          ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = isSel ? '#101018' : band.color;
          ctx.textAlign = 'center';
          ctx.fillText(String(band.num), bx, by + 3);
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [active, bypass, view]);

  const updateBand = useCallback((band, patch) => {
    setBypass(false);
    setSongPresetId('');
    setLingoId('');
    setEq((prev) => {
      const next = { ...prev };
      if (patch.hz !== undefined) {
        const clamped = Math.max(band.minHz, Math.min(band.maxHz, patch.hz));
        next[band.hzKey] = clamped >= 1000 ? Math.round(clamped / 50) * 50 : Math.round(clamped / 5) * 5;
      }
      if (patch.db !== undefined && band.dbKey) {
        next[band.dbKey] = Math.round(Math.max(-12, Math.min(12, patch.db)) * 2) / 2;
      }
      if (patch.q !== undefined) {
        next[band.qKey] = Math.round(Math.max(0.4, Math.min(6.0, patch.q)) * 10) / 10;
      }
      return next;
    });
  }, []);

  const resetBand = useCallback((band) => {
    setBypass(false);
    setEq((prev) => ({
      ...prev,
      [band.hzKey]: band.defaultHz,
      ...(band.dbKey ? { [band.dbKey]: 0 } : {}),
      [band.qKey]: band.defaultQ,
    }));
  }, []);

  const getCanvasMetrics = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const padTop = 18;
    const padBottom = 38;
    const padRight = 32;
    return {
      rect,
      padTop,
      plotW: Math.max(100, rect.width - padRight),
      plotH: Math.max(80, rect.height - padTop - padBottom),
    };
  }, []);

  const findNearestBand = useCallback(
    (clientX, clientY) => {
      const m = getCanvasMetrics();
      if (!m) return null;
      const px = clientX - m.rect.left;
      const py = clientY - m.rect.top;
      let hit = null;
      let bestDist = 34;
      for (const band of PROQ_BANDS) {
        const bp = bandParams(eqRef.current, band);
        const bx = freqToX(bp.hz, m.plotW);
        const by = dbToY(bp.db, m.padTop, m.plotH);
        const d = Math.hypot(px - bx, py - by);
        if (d < bestDist) {
          bestDist = d;
          hit = band;
        }
      }
      return hit;
    },
    [getCanvasMetrics]
  );

  const handleCanvasPointerDown = useCallback(
    (e) => {
      const hit = findNearestBand(e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      setSelectedBandKey(hit.key);
      dragBandRef.current = hit;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [findNearestBand]
  );

  const handleCanvasPointerMove = useCallback(
    (e) => {
      const band = dragBandRef.current;
      if (!band) return;
      const m = getCanvasMetrics();
      if (!m) return;
      const px = e.clientX - m.rect.left;
      const py = e.clientY - m.rect.top;
      const hz = xToFreq(px, m.plotW);
      const db = band.type === 'bell' ? yToDb(py, m.padTop, m.plotH) : undefined;
      updateBand(band, { hz, db });
    },
    [getCanvasMetrics, updateBand]
  );

  const handleCanvasPointerUp = useCallback(() => {
    dragBandRef.current = null;
  }, []);

  const handleCanvasWheel = useCallback(
    (e) => {
      const hit = findNearestBand(e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      setSelectedBandKey(hit.key);
      const cur = bandParams(eqRef.current, hit);
      updateBand(hit, { q: cur.q + (e.deltaY < 0 ? 0.2 : -0.2) });
    },
    [findNearestBand, updateBand]
  );

  const handleCanvasDoubleClick = useCallback(
    (e) => {
      const hit = findNearestBand(e.clientX, e.clientY);
      if (hit) resetBand(hit);
    },
    [findNearestBand, resetBand]
  );

  // Sync Tone sub-route from URL hash (e.g. #tone/lab/<song>, #tone/drill)
  useEffect(() => {
    const { view: nextView, sub } = parseToneParam(param);
    setView(nextView);
    if (nextView === 'lab') {
      const preset = sub ? SONG_PRESETS.find((item) => item.id === sub) || null : null;
      setSongPresetId(preset ? preset.id : '');
      setRigSceneIdx(0);
      if (preset) {
        setLingoId('');
        setBypass(false);
        setPickupId(preset.pickupId);
        setToneKnob(preset.toneKnob);
        setEq(preset.eq);
        setEqGainScale(100);
      }
    }
  }, [param]);

  useEffect(() => {
    if (!onTitleChange) return;
    const suffix = view === 'drill' ? 'Ear Drill' : 'Tone & Rigs';
    onTitleChange(`Tone · ${suffix}`);
  }, [onTitleChange, view]);

  const navigateView = useCallback(
    (nextView) => {
      setView(nextView);
      if (nextView === 'lab') {
        onNavigate?.(songPresetId ? `lab/${songPresetId}` : 'lab');
      } else {
        onNavigate?.('drill');
      }
    },
    [onNavigate, songPresetId]
  );

  const handleSongPreset = useCallback(
    (nextId) => {
      setSongPresetId(nextId);
      setRigSceneIdx(0);
      setLingoId('');
      onNavigate?.(nextId ? `lab/${nextId}` : 'lab');
      const preset = SONG_PRESETS.find((item) => item.id === nextId);
      if (!preset) return;
      setBypass(false);
      setPickupId(preset.pickupId);
      setToneKnob(preset.toneKnob);
      setEq(preset.eq);
      setEqGainScale(100);
      triggerStrum(
        {
          pickupId: preset.pickupId,
          toneKnob: preset.toneKnob,
          eq: preset.eq,
          eqGainScale: 100,
          levelDbfs: muted ? -96 : levelDbfs,
          bypass: false,
          drill: null,
        },
        playStyleRef.current
      );
    },
    [levelDbfs, muted, onNavigate, triggerStrum]
  );

  const handleSelectRigScene = useCallback(
    (nextIdx, scene) => {
      setRigSceneIdx(nextIdx);
      if (!scene) return;
      const nextEq = sceneToLabEq(scene);
      const nextTone = scene.toneDial ?? 7;
      setBypass(false);
      setPickupId(scene.pickupId);
      setToneKnob(nextTone);
      setEq(nextEq);
      setEqGainScale(100);
      triggerStrum(
        {
          pickupId: scene.pickupId,
          toneKnob: nextTone,
          eq: nextEq,
          eqGainScale: 100,
          levelDbfs: muted ? -96 : levelDbfs,
          bypass: false,
          drill: null,
        },
        playStyleRef.current
      );
    },
    [levelDbfs, muted, triggerStrum]
  );

  const handleLingoSelect = useCallback(
    (item) => {
      setLingoId(item.id);
      setSongPresetId('');
      setBypass(false);
      const nextPickup = item.pickupId || currentRigConfigRef.current.pickupId;
      const nextTone = item.toneKnob ?? currentRigConfigRef.current.toneKnob;
      if (item.pickupId) setPickupId(item.pickupId);
      if (item.toneKnob !== null && item.toneKnob !== undefined) setToneKnob(item.toneKnob);
      setEq(item.eq);
      setEqGainScale(100);
      triggerStrum(
        {
          pickupId: nextPickup,
          toneKnob: nextTone,
          eq: item.eq,
          eqGainScale: 100,
          levelDbfs: muted ? -96 : levelDbfs,
          bypass: false,
          drill: null,
        },
        playStyleRef.current
      );
    },
    [levelDbfs, muted, triggerStrum]
  );

  const handlePickupSelect = useCallback(
    (nextPickupId) => {
      if (nextPickupId !== currentRigConfigRef.current.pickupId) {
        prevRigRef.current = {
          pickupId: currentRigConfigRef.current.pickupId,
          toneKnob: currentRigConfigRef.current.toneKnob,
        };
      }
      setBypass(false);
      setSongPresetId('');
      setPickupId(nextPickupId);
      triggerStrum(
        { ...currentRigConfigRef.current, pickupId: nextPickupId, bypass: false },
        playStyleRef.current
      );
    },
    [triggerStrum]
  );

  const updateScore = useCallback((isCorrect) => {
    setScore((prev) => {
      const next = {
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
        streak: isCorrect ? prev.streak + 1 : 0,
      };
      writeStorageJson(SCORE_STORAGE_KEY, next);
      return next;
    });
  }, []);

  // Ear Drill playback & grading
  const playDrillMystery = useCallback(() => {
    const engine = getEngine();
    if (round.kind === 'freq') {
      engine.strumChord(
        {
          pickupId: 'pos3',
          toneKnob: 10,
          eq: DEFAULT_EQ,
          levelDbfs: -12,
          bypass: false,
          drill: {
            hz: round.band.hz,
            q: round.band.q,
            gainDb: freqCutMode ? -10 : 10,
          },
          soloBand: null,
        },
        playStyleRef.current
      );
    } else {
      engine.strumChord(
        {
          pickupId: round.pickup.id,
          toneKnob: round.tone.value,
          eq: DEFAULT_EQ,
          levelDbfs: -12,
          bypass: false,
          drill: null,
          soloBand: null,
        },
        playStyleRef.current
      );
    }
  }, [freqCutMode, getEngine, round]);

  const playDrillDial = useCallback(
    (dialPickupId, dialTone) => {
      getEngine().strumChord(
        {
          pickupId: dialPickupId,
          toneKnob: dialTone,
          eq: DEFAULT_EQ,
          levelDbfs: -12,
          bypass: false,
          drill: null,
          soloBand: null,
        },
        playStyleRef.current
      );
    },
    [getEngine]
  );

  const playDrillGuess = useCallback(() => {
    if (round.kind !== 'rig') return;
    playDrillDial(round.dialPickupId, round.dialTone);
  }, [playDrillDial, round]);

  const playDrillSoloBand = useCallback(() => {
    if (round.kind !== 'freq') return;
    getEngine().strumChord(
      {
        pickupId: 'pos3',
        toneKnob: 10,
        eq: DEFAULT_EQ,
        levelDbfs: -10,
        bypass: false,
        drill: {
          hz: round.band.hz,
          q: round.band.q,
          gainDb: freqCutMode ? -10 : 10,
        },
        soloBand: { hz: round.band.hz, q: 2.2 },
      },
      playStyleRef.current
    );
  }, [freqCutMode, getEngine, round]);

  const playDrillDry = useCallback(() => {
    getEngine().strumChord(
      {
        pickupId: 'pos3',
        toneKnob: 10,
        eq: DEFAULT_EQ,
        levelDbfs: -12,
        bypass: true,
        drill: null,
        soloBand: null,
      },
      playStyleRef.current
    );
  }, [getEngine]);

  const playDrillMysteryRef = useRef(playDrillMystery);
  playDrillMysteryRef.current = playDrillMystery;
  const playDrillGuessRef = useRef(playDrillGuess);
  playDrillGuessRef.current = playDrillGuess;
  const canHearGuessRef = useRef(false);
  canHearGuessRef.current = round.kind === 'rig' && (drillHearDial || round.submitted);

  // Optional auto-loop during Ear Drill
  useEffect(() => {
    if (!active || view !== 'drill' || !drillLooping) return undefined;
    playDrillMysteryRef.current();
    const timer = setInterval(() => {
      playDrillMysteryRef.current();
    }, LOOP_BAR_MS);
    return () => clearInterval(timer);
  }, [active, drillLooping, view]);

  const startNewRound = useCallback(
    (nextMode = drillMode) => {
      setDrillMode(nextMode);
      setDrillLooping(false);
      if (nextMode === 'freq') {
        setRound((prev) => createFreqRound(prev.kind === 'freq' ? prev.band.id : null));
      } else {
        setRound((prev) =>
          createRigRound(prev.kind === 'rig' ? `${prev.pickup.id}:${prev.tone.id}` : null)
        );
      }
    },
    [drillMode]
  );

  const handleFreqGuess = useCallback(
    (bandId) => {
      if (round.kind !== 'freq' || round.guessId) return;
      const isCorrect = bandId === round.band.id;
      setDrillLooping(false);
      setRound((prev) => ({ ...prev, guessId: bandId }));
      updateScore(isCorrect);
    },
    [round, updateScore]
  );

  const handleSubmitRigGuess = useCallback(() => {
    if (round.kind !== 'rig' || round.submitted) return;
    const pickupOk = round.dialPickupId === round.pickup.id;
    const toneOk = Math.abs(round.dialTone - round.tone.value) <= 2.0;
    setDrillLooping(false);
    setRound((prev) => ({ ...prev, submitted: true }));
    updateScore(pickupOk && toneOk);
  }, [round, updateScore]);

  const activePickup = pickupById(pickupId);
  const activeSongPreset = SONG_PRESETS.find((item) => item.id === songPresetId) || null;
  const activeRig = findRigForPreset(songPresetId);
  const activeLingo = SOUND_LINGO.find((item) => item.id === lingoId) || null;
  const linearPct = Math.round(dbfsToGain(levelDbfs) * 100);

  const rigResolved = round.kind === 'rig' && round.submitted;
  const rigPickupOk = rigResolved && round.dialPickupId === round.pickup.id;
  const rigToneOk = rigResolved && Math.abs(round.dialTone - round.tone.value) <= 2.0;
  const rigCorrect = rigPickupOk && rigToneOk;

  return html`
    <section class="route-page" id="tonePage" data-route-page="tone" hidden=${!active}>
      <div class="tone-top">
        <header class="page-header">
          <h1>Tone</h1>
          <p>HSS Strat rig, Pro-Q 4 EQ map, iPad song pedalboards, and blind ear drills.</p>
        </header>
        <div class="mode-switch" role="tablist" aria-label="Tone views">
          <button
            type="button"
            role="tab"
            aria-selected=${String(view === 'lab')}
            onClick=${() => navigateView('lab')}
          >
            Tone &amp; Rigs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected=${String(view === 'drill')}
            onClick=${() => navigateView('drill')}
          >
            Ear Drill
          </button>
        </div>
      </div>

      ${view === 'lab'
        ? html`
            <div class="tone-lab-stack">
            <div class="tone-grid">
              <section class="card tone-panel">
                <div class="transport-row">
                  <div class="transport-actions">
                    <button
                      type="button"
                      class="btn-primary"
                      title="Play (R)"
                      onClick=${() => triggerStrum(currentRigConfigRef.current, playStyleRef.current)}
                    >
                      ▶ Play
                    </button>
                    <div class="style-pills" role="radiogroup" aria-label="Play style">
                      ${[
                        { id: 'chord', label: 'Chord', title: 'Slow Am9 strum (exposes mud & warmth)' },
                        { id: 'groove', label: 'Groove', title: 'Am9 → D9 R&B stabs (exposes quack & pick snap)' },
                        { id: 'lead', label: 'Lead', title: 'Upper-neck neo-soul line (exposes mids & treble)' },
                      ].map(
                        (s) => html`
                          <button
                            key=${s.id}
                            type="button"
                            class="style-pill"
                            title=${s.title}
                            aria-pressed=${String(playStyle === s.id)}
                            onClick=${() => {
                              setPlayStyle(s.id);
                              playStyleRef.current = s.id;
                              triggerStrum(currentRigConfigRef.current, s.id);
                            }}
                          >
                            ${s.label}
                          </button>
                        `
                      )}
                    </div>
                    <button
                      type="button"
                      class="btn-ghost"
                      aria-pressed=${String(looping)}
                      onClick=${() => setLooping((v) => !v)}
                    >
                      ${looping ? '■ Stop' : '↻ Loop'}
                    </button>
                    <button
                      type="button"
                      class="btn-ghost"
                      aria-pressed=${String(bypass)}
                      onClick=${() => setBypass((v) => !v)}
                    >
                      ${bypass ? 'Dry (Bypassed)' : 'Dry A/B'}
                    </button>
                    <label class="sr-only" for="toneSongPreset">Song preset</label>
                    <select
                      id="toneSongPreset"
                      class=${`song-preset-select ${songPresetId ? 'active' : ''}`.trim()}
                      aria-label="Song preset"
                      value=${songPresetId}
                      onChange=${(e) => handleSongPreset(e.currentTarget.value)}
                    >
                      <option value="">Song preset…</option>
                      ${SONG_PRESETS.map((s) => {
                        const p = pickupById(s.pickupId);
                        return html`
                          <option key=${s.id} value=${s.id}>
                            ${s.title} — ${s.artist} (${p.short} · Tone ${s.toneKnob})
                          </option>
                        `;
                      })}
                    </select>
                  </div>

                  <${LogicMixerStrip}
                    muted=${muted}
                    onToggleMute=${() => setMuted((v) => !v)}
                    peakTextRef=${peakTextRef}
                    rmsFillRef=${rmsFillRef}
                    peakHoldRef=${peakHoldRef}
                    onResetPeak=${() => {
                      peakStateRef.current = { holdDb: -60, holdAt: 0 };
                      setDomText(peakTextRef.current, '−∞');
                      if (peakHoldRef.current) peakHoldRef.current.style.opacity = '0';
                    }}
                  />
                </div>

                ${activeSongPreset
                  ? html`
                      <div class="song-preset-note">
                        <div>
                          <strong>${activeSongPreset.title} (${activeSongPreset.artist}):</strong>
                          ${' '}${activeSongPreset.note}
                        </div>
                        ${activeSongPreset.pedals
                          ? html`<div class="song-preset-note-pedals">
                              <strong>Logic Pro Chain:</strong> ${activeSongPreset.pedals}
                            </div>`
                          : null}
                      </div>
                    `
                  : null}

                <div class="rig-strip">
                  <div class="pickup-block">
                    <div class="section-head">
                      <span class="strip-label">HSS 5-Way Pickup</span>
                      <p class="section-sub">
                        <strong>${activePickup.short} · ${activePickup.name}:</strong>${' '}
                        ${activePickup.subtitle}
                      </p>
                    </div>
                    <${HssStratVisual} pickupId=${pickupId} onSelect=${handlePickupSelect} />
                    <p class="pickup-why">${activePickup.why}</p>
                  </div>

                  <div class="knobs-block">
                    <div class="section-head">
                      <span class="strip-label">Guitar Controls</span>
                      <p class="section-sub">
                        Drag ↑↓ or scroll · <strong>Tone</strong> rolls off treble (Dark → Bright)
                      </p>
                    </div>
                    <div class="knobs-pair">
                      <${RotaryKnob}
                        label="Volume"
                        value=${volumeKnob}
                        min=${0}
                        max=${10}
                        step=${0.5}
                        defaultValue=${10}
                        displayCenter=${String(volumeKnob)}
                        subtitle=${volumeKnob <= 0 ? 'Muted' : `${Math.round(levelDbfs)} dBFS`}
                        accentColor="#8fe0c1"
                        minLabel="0"
                        maxLabel="10"
                        onChange=${(next) => {
                          setMuted(false);
                          setVolumeKnob(next);
                        }}
                      />
                      <${RotaryKnob}
                        label="Tone"
                        value=${toneKnob}
                        min=${1}
                        max=${10}
                        step=${0.5}
                        defaultValue=${10}
                        displayCenter=${String(toneKnob)}
                        subtitle=${`LPF ${formatHz(toneKnobToHz(toneKnob))}`}
                        accentColor="#f2c66e"
                        minLabel="Dark"
                        maxLabel="Bright"
                        onChange=${(next) => {
                          setBypass(false);
                          setToneKnob(next);
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div class="section-head">
                  <span class="strip-label">Pro-Q 4 Interactive EQ</span>
                  <div class="graph-legend" aria-label="Graph line legend">
                    <span class="legend-item">
                      <span class="legend-swatch coral"></span>Pickup + Tone
                    </span>
                    <span class="legend-item">
                      <span class="legend-swatch coral-dashed"></span>Previous Pickup + Tone
                    </span>
                    <span class="legend-item">
                      <span class="legend-swatch gold"></span>Pro-Q 4 EQ
                    </span>
                    <span class="legend-item">
                      <span class="legend-swatch blue"></span>Live Audio
                    </span>
                  </div>
                </div>

                <div class="lingo-section">
                  <div class="lingo-row" aria-label="Sound lingo EQ presets">
                    <span class="landmark-title">Sound Lingo:</span>
                    ${(() => {
                      const flatItem = SOUND_LINGO[0];
                      const pairs = [
                        { label: '280 Hz', items: SOUND_LINGO.slice(1, 3) },
                        { label: '1 kHz', items: SOUND_LINGO.slice(3, 5) },
                        { label: '2.6 kHz', items: SOUND_LINGO.slice(5, 7) },
                        { label: 'Highs', items: SOUND_LINGO.slice(7, 9) },
                      ];
                      return html`
                        <button
                          type="button"
                          class="lingo-chip"
                          aria-pressed=${String(lingoId === flatItem.id)}
                          title=${`${flatItem.eqMove} — ${flatItem.meaning}`}
                          onClick=${() => handleLingoSelect(flatItem)}
                        >
                          ${flatItem.word}
                        </button>
                        ${pairs.map(
                          (group) => html`
                            <div key=${group.label} class="lingo-pair">
                              <span class="lingo-pair-label">${group.label}</span>
                              ${group.items.map(
                                (item) => html`
                                  <button
                                    key=${item.id}
                                    type="button"
                                    class="lingo-chip"
                                    aria-pressed=${String(lingoId === item.id)}
                                    title=${`${item.eqMove} — ${item.meaning}`}
                                    onClick=${() => handleLingoSelect(item)}
                                  >
                                    ${item.word}
                                  </button>
                                `
                              )}
                            </div>
                          `
                        )}
                      `;
                    })()}
                  </div>
                  ${activeLingo
                    ? html`
                        <div class="lingo-card">
                          <strong>${activeLingo.word}</strong>
                          ${activeLingo.band ? html`<span class="lingo-band">${activeLingo.band}</span>` : null}
                          <span class="lingo-eq">${activeLingo.eqMove}</span>
                          <span>${activeLingo.meaning}</span>
                        </div>
                      `
                    : null}
                </div>

                <div class="canvas-wrap proq-screen">
                  <canvas
                    ref=${canvasRef}
                    class="spectrum-canvas"
                    onPointerDown=${handleCanvasPointerDown}
                    onPointerMove=${handleCanvasPointerMove}
                    onPointerUp=${handleCanvasPointerUp}
                    onPointerCancel=${handleCanvasPointerUp}
                    onWheel=${handleCanvasWheel}
                    onDoubleClick=${handleCanvasDoubleClick}
                  ></canvas>
                </div>

                <div class="landmark-row" aria-label="Frequency landmarks">
                  <span class="landmark-title">Ping band:</span>
                  ${LANDMARKS.map(
                    (lm) => html`
                      <button
                        key=${lm.hz}
                        type="button"
                        class="landmark-chip"
                        onClick=${() => getEngine().pingFrequency(lm.hz, levelDbfs)}
                      >
                        <strong>${lm.label}</strong> ${lm.tag}
                      </button>
                    `
                  )}
                </div>

                <div class="proq-inspector">
                  <div class="proq-band-tabs" role="tablist" aria-label="EQ Bands">
                    ${PROQ_BANDS.map((band) => {
                      const bp = bandParams(eq, band);
                      const isSel = band.key === selectedBand.key;
                      return html`
                        <button
                          key=${band.key}
                          type="button"
                          role="tab"
                          aria-selected=${String(isSel)}
                          class="proq-band-pill"
                          style=${`--band-color:${band.color}`}
                          onClick=${() => setSelectedBandKey(band.key)}
                        >
                          <span class="band-dot"></span>
                          <strong>${band.num} · ${band.name}</strong>
                          <span class="band-val">
                            ${formatHz(bp.hz)}${band.type === 'bell'
                              ? ` · ${bp.db > 0 ? `+${bp.db}` : bp.db} dB`
                              : ''}
                          </span>
                        </button>
                      `;
                    })}
                  </div>

                  ${(() => {
                    const bp = bandParams(eq, selectedBand);
                    return html`
                      <div class="proq-band-tip" style=${`--band-color:${selectedBand.color}`}>
                        ${selectedBand.tip}
                      </div>
                      <div class="proq-controls">
                        <div class="proq-knobs">
                          <${RotaryKnob}
                            label="Freq"
                            value=${bp.hz}
                            min=${selectedBand.minHz}
                            max=${selectedBand.maxHz}
                            step=${selectedBand.maxHz >= 2000 ? 50 : 5}
                            defaultValue=${selectedBand.defaultHz}
                            displayCenter=${bp.hz >= 1000 ? `${(bp.hz / 1000).toFixed(1)}k` : String(Math.round(bp.hz))}
                            subtitle=${selectedBand.type === 'cut' ? 'Cutoff Hz' : 'Center Hz'}
                            accentColor=${selectedBand.color}
                            minLabel=${selectedBand.minHz >= 1000 ? `${selectedBand.minHz / 1000}k` : String(selectedBand.minHz)}
                            maxLabel=${selectedBand.maxHz >= 1000 ? `${selectedBand.maxHz / 1000}k` : String(selectedBand.maxHz)}
                            onChange=${(hz) => updateBand(selectedBand, { hz })}
                          />
                          ${selectedBand.type === 'bell'
                            ? html`
                                <${RotaryKnob}
                                  label="Gain"
                                  value=${bp.db}
                                  min=${-12}
                                  max=${12}
                                  step=${0.5}
                                  defaultValue=${0}
                                  displayCenter=${bp.db > 0 ? `+${bp.db}` : String(bp.db)}
                                  subtitle="Boost / Cut dB"
                                  accentColor=${selectedBand.color}
                                  minLabel="-12"
                                  maxLabel="+12"
                                  onChange=${(db) => updateBand(selectedBand, { db })}
                                />
                              `
                            : null}
                          <${RotaryKnob}
                            label="Q"
                            value=${bp.q}
                            min=${0.4}
                            max=${4.0}
                            step=${0.1}
                            defaultValue=${selectedBand.defaultQ}
                            displayCenter=${bp.q.toFixed(1)}
                            subtitle=${selectedBand.type === 'cut' ? 'Corner peak' : 'Wide ← → Narrow'}
                            accentColor=${selectedBand.color}
                            minLabel="0.4"
                            maxLabel="4"
                            onChange=${(q) => updateBand(selectedBand, { q })}
                          />
                        </div>

                        <div class="proq-band-actions">
                          <div class="gain-scale-box" title="Scale all Pro-Q 4 bell gains together (like Pro-Q 4 bottom-right Gain Scale)">
                            <div class="gain-scale-head">
                              <span>Gain Scale</span>
                              <strong>${eqGainScale}%</strong>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="150"
                              step="5"
                              value=${eqGainScale}
                              aria-label="Pro-Q 4 Gain Scale percent"
                              onInput=${(e) => {
                                const next = Number(e.target.value);
                                setBypass(false);
                                eqGainScaleRef.current = next;
                                setEqGainScale(next);
                              }}
                              onChange=${(e) => {
                                const next = Number(e.target.value);
                                setBypass(false);
                                eqGainScaleRef.current = next;
                                setEqGainScale(next);
                              }}
                            />
                          </div>
                          <button
                            type="button"
                            class="btn-ghost solo-btn"
                            aria-pressed=${String(soloActive)}
                            title="Hear only this frequency slice (Pro-Q 4 headphone audition)"
                            onClick=${() => setSoloActive((v) => !v)}
                          >
                            🎧 ${soloActive ? `Soloing ${formatHz(bp.hz)}` : 'Solo Band'}
                          </button>
                          <button
                            type="button"
                            class="btn-ghost"
                            onClick=${() => resetBand(selectedBand)}
                          >
                            Reset Band
                          </button>
                          <span class="proq-action-hint">
                            Pull Gain Scale to ~50–60% to tame aggressive EQ curves smoothly.
                          </span>
                        </div>
                      </div>
                      <div class="proq-glossary">
                        <span><strong>Freq:</strong> <em>Where</em> in Hz (left = bass, right = treble)</span>
                        <span><strong>Gain:</strong> <em>How much</em> boost (+) or cut (−) in dB</span>
                        <span><strong>Q:</strong> <em>How wide</em> the curve is (low = broad, high = surgical)</span>
                      </div>
                    `;
                  })()}
                </div>
              </section>
            </div>
            <${SongRigChain}
              rig=${activeRig}
              sceneIdx=${rigSceneIdx}
              onSelectScene=${handleSelectRigScene}
              onPickRig=${handleSongPreset}
            />
            </div>
          `
        : html`
            <section class="card drill-panel">
              <div class="drill-top">
                <div class="drill-modes">
                  <button
                    type="button"
                    class="btn-ghost"
                    aria-pressed=${String(drillMode === 'rig')}
                    onClick=${() => startNewRound('rig')}
                  >
                    Pickup & Tone (75%)
                  </button>
                  <button
                    type="button"
                    class="btn-ghost"
                    aria-pressed=${String(drillMode === 'freq')}
                    onClick=${() => startNewRound('freq')}
                  >
                    Frequency Band (25% EQ)
                  </button>
                  ${drillMode === 'rig'
                    ? html`
                        <button
                          type="button"
                          class="btn-ghost"
                          aria-pressed=${String(drillHearDial)}
                          title="Guided mode plays your dialed pickup & tone so you can A/B match against the target"
                          onClick=${() => setDrillHearDial((v) => !v)}
                        >
                          ${drillHearDial ? 'Tier: Guided (Hear Dial)' : 'Tier: Blind (Pro)'}
                        </button>
                      `
                    : null}
                  ${drillMode === 'freq'
                    ? html`
                        <button
                          type="button"
                          class="btn-ghost"
                          aria-pressed=${String(freqCutMode)}
                          onClick=${() => setFreqCutMode((v) => !v)}
                        >
                          ${freqCutMode ? 'Mode: −10 dB Cut' : 'Mode: +10 dB Boost'}
                        </button>
                      `
                    : null}
                </div>
                <div class="score-pill">
                  Score <strong>${score.correct}/${score.total}</strong> · Streak${' '}
                  <strong>${score.streak}</strong>
                </div>
              </div>

              <div class="drill-actions">
                <button type="button" class="btn-primary" title="Hear Target (T)" onClick=${playDrillMystery}>
                  ▶ Hear Target (T)
                </button>
                <div class="style-pills" role="radiogroup" aria-label="Drill play style">
                  ${[
                    { id: 'chord', label: 'Chord' },
                    { id: 'groove', label: 'Groove' },
                    { id: 'lead', label: 'Lead' },
                  ].map(
                    (s) => html`
                      <button
                        key=${s.id}
                        type="button"
                        class="style-pill"
                        aria-pressed=${String(playStyle === s.id)}
                        onClick=${() => {
                          setPlayStyle(s.id);
                          playStyleRef.current = s.id;
                          playDrillMysteryRef.current();
                        }}
                      >
                        ${s.label}
                      </button>
                    `
                  )}
                </div>
                <button
                  type="button"
                  class="btn-ghost"
                  aria-pressed=${String(drillLooping)}
                  onClick=${() => setDrillLooping((v) => !v)}
                >
                  ${drillLooping ? '■ Stop' : '↻ Loop'}
                </button>
                <button type="button" class="btn-ghost" onClick=${playDrillDry}>
                  Hear Dry Reference
                </button>
                ${!round.hintShown && !(round.kind === 'freq' ? round.guessId : rigResolved)
                  ? html`
                      <button
                        type="button"
                        class="btn-ghost"
                        onClick=${() => setRound((prev) => ({ ...prev, hintShown: true }))}
                      >
                        💡 Hint
                      </button>
                    `
                  : null}
                <button type="button" class="btn-ghost" onClick=${() => startNewRound(drillMode)}>
                  Next Round →
                </button>
              </div>

              ${round.hintShown && !(round.kind === 'freq' ? round.guessId : rigResolved)
                ? html`
                    <div class="drill-hint">
                      <strong>Hint:</strong>${' '}
                      ${round.kind === 'freq'
                        ? `Focus on the ${round.band.zone}.`
                        : `${round.pickup.hint} ${round.tone.hint}`}
                    </div>
                  `
                : null}

              ${round.kind === 'freq'
                ? html`
                    <${DrillEqCanvas}
                      revealed=${Boolean(round.guessId)}
                      band=${round.band}
                      gainDb=${freqCutMode ? -10 : 10}
                    />
                    <div class="answer-grid">
                      ${FREQ_DRILL_BANDS.map((band) => {
                        const isPicked = round.guessId === band.id;
                        const isAnswer = round.band.id === band.id;
                        const stateClass = round.guessId
                          ? isAnswer
                            ? 'correct'
                            : isPicked
                              ? 'wrong'
                              : ''
                          : '';
                        return html`
                          <button
                            key=${band.id}
                            type="button"
                            class=${`answer-card ${stateClass}`.trim()}
                            style=${`--band-color:${band.color}`}
                            onClick=${() => handleFreqGuess(band.id)}
                          >
                            <span class="answer-card-head">
                              <span class="band-dot"></span>
                              <strong>${band.label}</strong>
                            </span>
                            <span>${band.name}</span>
                          </button>
                        `;
                      })}
                    </div>
                    ${round.guessId
                      ? html`
                          <div
                            class=${`drill-feedback ${
                              round.guessId === round.band.id ? 'correct' : 'wrong'
                            }`}
                          >
                            <div class="drill-feedback-row">
                              <div>
                                <strong>
                                  ${round.guessId === round.band.id
                                    ? 'Correct'
                                    : `Answer: ${round.band.label} (${round.band.name})`}
                                  .
                                </strong>
                                ${' '}${round.band.clue}
                              </div>
                              <button
                                type="button"
                                class="btn-ghost"
                                onClick=${playDrillSoloBand}
                              >
                                🎧 Solo ${round.band.label}
                              </button>
                            </div>
                          </div>
                        `
                      : null}
                  `
                : html`
                    <div class="drill-rig-stage">
                      <div class="pickup-block">
                        <div class="strip-label">
                          <span>1. Dial the HSS Pickup (Pos 5, Pos 4, or Pos 1)</span>
                          <span class="strip-note">
                            ${pickupById(round.dialPickupId).short} · ${pickupById(round.dialPickupId).name}
                          </span>
                        </div>
                        <${HssStratVisual}
                          pickupId=${round.dialPickupId}
                          onSelect=${(nextId) => {
                            if (rigResolved) return;
                            setRound((prev) => ({ ...prev, dialPickupId: nextId }));
                            if (drillHearDial) {
                              clearTimeout(dialStrumTimerRef.current);
                              playDrillDial(nextId, round.dialTone);
                            }
                          }}
                        />
                      </div>

                      <div class="drill-knob-col">
                        <div class="strip-label">
                          <span>2. Dial the Tone Knob</span>
                        </div>
                        <${RotaryKnob}
                          label="Your Tone"
                          value=${round.dialTone}
                          min=${1}
                          max=${10}
                          step=${0.5}
                          defaultValue=${6}
                          displayCenter=${String(round.dialTone)}
                          subtitle=${`LPF ${formatHz(toneKnobToHz(round.dialTone))}`}
                          accentColor="#f2c66e"
                          minLabel="Dark"
                          maxLabel="Bright"
                          onChange=${(nextTone) => {
                            if (rigResolved) return;
                            setRound((prev) => ({ ...prev, dialTone: nextTone }));
                            if (drillHearDial) {
                              clearTimeout(dialStrumTimerRef.current);
                              dialStrumTimerRef.current = setTimeout(() => {
                                playDrillDial(round.dialPickupId, nextTone);
                              }, 160);
                            }
                          }}
                        />
                        ${!rigResolved
                          ? html`
                              <div class="ab-compare-btns">
                                ${drillHearDial
                                  ? html`
                                      <button
                                        type="button"
                                        class="btn-ghost"
                                        title="Hear Your Dial (G)"
                                        onClick=${playDrillGuess}
                                      >
                                        ▶ Hear Your Dial (G)
                                      </button>
                                    `
                                  : null}
                                <button
                                  type="button"
                                  class="btn-primary check-match-btn"
                                  onClick=${handleSubmitRigGuess}
                                >
                                  Check Match ✓
                                </button>
                              </div>
                            `
                          : html`
                              <div class="ab-compare-btns">
                                <button
                                  type="button"
                                  class="btn-ghost"
                                  title="Hear Your Guess (G)"
                                  onClick=${playDrillGuess}
                                >
                                  ▶ Hear Your Guess (G)
                                </button>
                                <button
                                  type="button"
                                  class="btn-primary"
                                  title="Hear Target (T)"
                                  onClick=${playDrillMystery}
                                >
                                  ▶ Hear Target (T)
                                </button>
                              </div>
                            `}
                      </div>
                    </div>

                    ${rigResolved
                      ? html`
                          <div class=${`drill-feedback ${rigCorrect ? 'correct' : 'wrong'}`}>
                            <div class="rig-diff-grid">
                              <div class=${`rig-diff-row ${rigPickupOk ? 'ok' : 'miss'}`}>
                                <span class="diff-icon">${rigPickupOk ? '✓' : '✗'}</span>
                                <span class="diff-field">Pickup</span>
                                ${rigPickupOk
                                  ? html`<span class="diff-target">${round.pickup.label}</span>`
                                  : html`
                                      <span class="diff-yours">
                                        ${pickupById(round.dialPickupId).short} · ${pickupById(round.dialPickupId).name}
                                      </span>
                                      <span class="diff-arrow">→</span>
                                      <span class="diff-target">${round.pickup.label}</span>
                                    `}
                              </div>
                              <div class=${`rig-diff-row ${rigToneOk ? 'ok' : 'miss'}`}>
                                <span class="diff-icon">${rigToneOk ? '✓' : '✗'}</span>
                                <span class="diff-field">Tone</span>
                                ${rigToneOk
                                  ? html`<span class="diff-target">${round.tone.label} (you dialed ${round.dialTone})</span>`
                                  : html`
                                      <span class="diff-yours">Tone ${round.dialTone}</span>
                                      <span class="diff-arrow">→</span>
                                      <span class="diff-target">${round.tone.label}</span>
                                    `}
                              </div>
                            </div>
                            <div class="drill-anchor">
                              ${round.pickup.clue} ${round.tone.clue}
                              <strong> Songs in this zone:</strong> ${round.pickup.songs}.
                            </div>
                          </div>
                        `
                      : null}
                  `}
            </section>
          `}
    </section>
  `;
}
