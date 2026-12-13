import { html, useEffect, useMemo, useState } from 'htm/preact';
import { readStorage, writeStorage } from '../../js/shared/storage.js';
import { pickupById, toneKnobToHz } from './data.js';

const RIG_STORAGE_KEY = 'music_tone_active_song_rig';

export const SONG_RIGS = [
  {
    id: 'back-and-forth',
    title: 'back & forth',
    artist: 'Salil Maharjan',
    badge: 'Measured Intro WAV',
    bpm: null,
    vibe: 'Glassy R&B',
    labPresetId: 'back-and-forth',
    stereoNote: 'Stereo halo · L/R corr 0.69 · 1.75 s tail',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos4',
        altPickup: 'Alt: Pos 5 (Neck) + 1 kHz dip',
        toneText: '6.5 – 7.5',
        toneDial: 7.0,
        volumeText: '10',
        touch: 'Fingerpicking / soft thumb-and-finger touch (~21 ms pluck)',
        proqCurve: { hpfHz: 100, bells: [{ hz: 980, db: -3, q: 1.2 }], lpfHz: 5000 },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 to −45 dB'],
              ['Release', '150–200 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio', '3:1'],
              ['Attack', '20–25 ms'],
              ['Release', '70–100 ms'],
              ['GR', '3–4 dB'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin / Deluxe"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF (Full Rig)'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '95–100 Hz (18–24 dB)'],
              ['Mid Scoop', '980 Hz · −2 to −4 dB'],
              ['LPF', '4.5–5.5 kHz (12 dB)'],
            ],
          },
          {
            id: 'mod',
            name: 'Stereo Chorus',
            category: 'Modulation',
            accent: '#c084fc',
            active: true,
            changed: false,
            params: [
              ['Rate', '0.35–0.45 Hz'],
              ['Depth', 'Low–Med'],
              ['Mix', '20–25%'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: false,
            params: [
              ['Decay', '1.7–1.8 s'],
              ['Mix / Level', '20–25% (−12 dB)'],
              ['Filter', 'HPF 220 Hz · LPF 4.2 kHz'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'meet-me-in-amsterdam',
    title: 'Meet Me in Amsterdam',
    artist: 'RINI',
    badge: 'Validated Pass 2 · 3.75 dB RMSE',
    bpm: '108 BPM',
    vibe: 'Dark Velvet · Ultra-Wide',
    labPresetId: 'meet-me-in-amsterdam',
    stereoNote: 'Main: Ultra-wide (L/R 0.00) · Outro: Intimate mono (L/R 0.96)',
    scenes: [
      {
        id: 'main',
        label: 'Main Rhythm (0:00–3:10)',
        pickupId: 'pos5',
        altPickup: null,
        toneText: '4.5 – 5.0',
        toneDial: 4.75,
        volumeText: '10',
        touch: 'Soft thumb/finger rolled strums (~62 ms pillowy bloom)',
        proqCurve: {
          hpfHz: 105,
          bells: [
            { hz: 580, db: 3.5, q: 1.0 },
            { hz: 2000, db: -2.8, q: 1.3 },
          ],
          lpfHz: 3600,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 to −45 dB'],
              ['Release', '180–250 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: true,
            params: [
              ['Ratio', '4:1'],
              ['Attack / Rel', '20–25 / 120–150 ms'],
              ['GR', '4–6 dB'],
              ['Make Up', '+5.5 dB (Auto OFF)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF (Full Rig)'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '100–110 Hz (24 dB)'],
              ['Mid Fill', '580 Hz · +3.5 dB'],
              ['Smooth', '2.0 kHz · −2.5 to −3 dB'],
              ['LPF / Out', '3.4–3.8 kHz · +3.4 dB'],
            ],
          },
          {
            id: 'mod',
            name: 'Ensemble (Stereo)',
            category: 'Modulation',
            accent: '#c084fc',
            active: true,
            changed: true,
            params: [
              ['Voices / Spread', '5 · 100% · Phase −95%'],
              ['LFO 1', '0.30 Hz · 22–28% (LFO 2 OFF)'],
              ['Mix', '41% (Random 0%)'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '2.0 s · 2000–3000 m³'],
              ['Delay', '21 ms'],
              ['Rev Level', '−6 to −9 dB (Dry 0 dB)'],
              ['Low / High', '0.75x / 0.63x'],
            ],
          },
        ],
      },
      {
        id: 'outro',
        label: 'Outro Arpeggio (4:30–5:00)',
        pickupId: 'pos5',
        altPickup: 'Pan ~15–20% Right',
        toneText: '3.5',
        toneDial: 3.5,
        volumeText: '10',
        touch: 'Intimate fingerpicked arpeggios (~36 ms attack)',
        proqCurve: {
          hpfHz: 105,
          bells: [
            { hz: 580, db: 3.5, q: 1.0 },
            { hz: 2000, db: -2.8, q: 1.3 },
          ],
          lpfHz: 3400,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 dB'],
              ['Release', '220 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio', '4:1'],
              ['Attack / Rel', '22 / 140 ms'],
              ['GR', '4–5 dB'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: false,
            params: [
              ['HPF / LPF', '105 Hz / 3.4 kHz'],
              ['Mid / Smooth', '+3.5 dB @ 580 · −3 dB @ 2k'],
            ],
          },
          {
            id: 'mod',
            name: 'Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [
              ['Status', 'BYPASS (or 0–10% Mix)'],
              ['Stereo', 'Collapse to intimate mono'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Reverb Time', '3.5–4.0 s (deep wash)'],
              ['Rev Level', '−6 to −8 dB'],
              ['Low / High', '0.75x / 0.60x'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'matter-to-you',
    title: 'Matter to You',
    artist: 'RINI',
    badge: 'Validated Pass 2 · 4.07 dB RMSE',
    bpm: null,
    vibe: 'Lo-Fi Warble + Tube Solo',
    labPresetId: 'matter-to-you',
    stereoNote: 'Rhythm: 0.39 Hz lo-fi warble (L/R 0.38) · Outro: Singing tube lead',
    scenes: [
      {
        id: 'rhythm',
        label: 'Scene A · Rhythm (0:00–3:00)',
        pickupId: 'pos4',
        altPickup: 'Alt: Pos 5 (Neck)',
        toneText: '5.5 – 7.0',
        toneDial: 6.0,
        volumeText: '10',
        touch: 'Soft hybrid / fingerpicked chords (~60 ms bloom)',
        proqCurve: {
          hpfHz: 135,
          bells: [{ hz: 1200, db: -2, q: 1.1 }],
          lpfHz: 3300,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 to −45 dB'],
              ['Release', '120–180 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio', '3:1'],
              ['Attack / Rel', '20–30 / 70–100 ms'],
              ['GR', '2–3 dB'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin / JC-120"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '120–140 Hz (18–24 dB)'],
              ['Mid Dip', '1–1.6 kHz · −2 dB'],
              ['Lo-Fi LPF', '3.0–3.5 kHz (24 dB steep)'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Vibrato',
            category: 'Modulation',
            accent: '#c084fc',
            active: true,
            changed: true,
            params: [
              ['Rate', '0.35–0.45 Hz'],
              ['Depth', 'Medium (watery warble)'],
              ['Mix', '25–35%'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Decay', '1.1–1.3 s (tighter room)'],
              ['Mix', '18–25%'],
              ['Filter', 'HPF 250 Hz · LPF 3.5 kHz'],
            ],
          },
        ],
      },
      {
        id: 'solo',
        label: 'Scene B · Outro Solo (3:05–3:58)',
        pickupId: 'pos5',
        altPickup: 'Alt: Pos 4 for extra bite',
        toneText: '7.0 – 8.5',
        toneDial: 7.5,
        volumeText: '10',
        touch: 'Expressive vocal bends & sustained R&B runs',
        proqCurve: {
          hpfHz: 115,
          bells: [{ hz: 1900, db: 2.5, q: 1.2 }],
          lpfHz: 5000,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−45 dB'],
              ['Release', '140 ms'],
            ],
          },
          {
            id: 'drive',
            name: 'Vintage Drive',
            category: 'Pre-Amp OD',
            accent: '#f48b72',
            active: true,
            changed: true,
            params: [
              ['Drive', '3.0–4.5 / 10'],
              ['Tone', '5–6 / 10'],
              ['Level', '6–7 / 10 (1.6–2.5k hump)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: true,
            params: [
              ['Profile', 'Dumble / Deluxe Reverb'],
              ['Gain', '3.5–5 / 10 (edge of breakup)'],
              ['IR Loader', 'OFF (Full Rig)'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '110–120 Hz (18 dB)'],
              ['Vocal Boost', '1.6–2.2 kHz · +2 dB'],
              ['LPF', '4.5–5.5 kHz (12–18 dB)'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [
              ['Status', 'BYPASS (<10% max)'],
              ['Why', 'Keep bends pitch-pure'],
            ],
          },
          {
            id: 'delay',
            name: 'Tape Delay',
            category: 'Time',
            accent: '#87b5ff',
            active: true,
            changed: true,
            params: [
              ['Sync', '1/4 or 1/8 note'],
              ['Mix', '12–18%'],
              ['Feedback', 'Low (1–2 repeats)'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec / Plate',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: false,
            params: [
              ['Decay', '1.1–1.3 s'],
              ['Mix', '20–25%'],
              ['LPF', '4.0 kHz'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'first-of-the-year',
    title: 'First of the Year',
    artist: 'Cuco',
    badge: 'Validated Pass 2 · Exact Roll95',
    bpm: null,
    vibe: 'Dreamy Indie Swirl',
    labPresetId: null,
    stereoNote: 'Stereo chorus sway 4.1 dB @ 0.48 Hz · 2.0 s dreamy wash',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos2',
        altPickup: 'Alt: Pos 5 (Neck) for rounder chords',
        toneText: '4.0',
        toneDial: 4.0,
        volumeText: '10',
        touch: 'Tight indie plucks (Pos 2) or warm chords (Pos 5)',
        proqCurve: {
          hpfHz: 160,
          bells: [{ hz: 1600, db: 4.0, q: 1.2 }],
          lpfHz: 3100,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 dB'],
              ['Release', '180 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: true,
            params: [
              ['Ratio', '3.5:1 – 4:1'],
              ['Attack / Rel', '22 ms / 120 ms'],
              ['GR', '3–5 dB (match Make Up)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '155–165 Hz (24 dB)'],
              ['Mid Push', '1.6 kHz · +3.5 to +4.5 dB'],
              ['LPF', '3.0–3.2 kHz (24 dB)'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus (Stereo)',
            category: 'Modulation',
            accent: '#c084fc',
            active: true,
            changed: true,
            params: [
              ['Rate', '0.48 Hz'],
              ['Intensity', '45–55%'],
              ['Mix', '40–50%'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '2.0 s · 2000–3000 m³'],
              ['Delay', '20 ms'],
              ['Rev Level', '−6 to −8 dB'],
              ['Low / High', '0.75x / 0.60x'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'my-love-good-wolf',
    title: 'My Love (Good Wolf Sessions)',
    artist: 'Miette Hope',
    badge: 'Validated Pass 2 · 3.10 dB RMSE',
    bpm: '60 / 120 BPM rubato',
    vibe: 'Intimate Jazz · Pure Mono',
    labPresetId: null,
    stereoNote: 'Pure Mono (L/R +1.000) · Ultra-warm 445 Hz centroid',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos5',
        altPickup: null,
        toneText: '2.5 – 3.0',
        toneDial: 2.5,
        volumeText: '10',
        touch: 'Soft thumb / fingerpicking close to the neck',
        proqCurve: {
          hpfHz: 145,
          bells: [{ hz: 1250, db: -4.5, q: 2.0 }],
          lpfHz: 3300,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−55 dB (gentle)'],
              ['Release', '220 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: true,
            params: [
              ['Ratio', '2:1 (very light or OFF)'],
              ['Attack / Rel', '30 ms / 100 ms'],
              ['GR', '1–2 dB'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['Optional', 'Bass 3.5–4 if 125 Hz heavy'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '140–150 Hz (12 dB)'],
              ['Mid Cut', '1.25 kHz · −4.5 dB (Q 2.0)'],
              ['LPF', '3.2–3.5 kHz (gentle 12 dB)'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [
              ['Status', 'OFF (Pure Mono)'],
              ['Why', 'L/R correlation = +1.000'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '0.9–1.1 s · ~600 m³'],
              ['Rev Level', '−15 to −18 dB (intimate)'],
              ['High Mult', '0.50x'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'she-likes-spring',
    title: 'she likes spring, I prefer winter',
    artist: 'slchld',
    badge: 'Validated Pass 1 · 3.16 dB RMSE',
    bpm: '80.75 BPM',
    vibe: 'Crisp Neck · Pure Mono',
    labPresetId: 'she-likes-spring',
    stereoNote: 'Pure Mono center (L/R +0.996) · Articulated 2–2.5 kHz neck',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos5',
        altPickup: null,
        toneText: '7.5 – 8.0',
        toneDial: 7.5,
        volumeText: '10',
        touch: 'Clean, articulated Strat neck plucks (2–2.5 kHz alive)',
        proqCurve: {
          hpfHz: 110,
          bells: [
            { hz: 190, db: 2.5, q: 1.0 },
            { hz: 480, db: -4.5, q: 1.1 },
            { hz: 2300, db: 2.5, q: 1.4 },
          ],
          lpfHz: 3050,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 to −45 dB'],
              ['Release', '180–220 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: true,
            params: [
              ['Ratio', '3.5:1'],
              ['Attack / Rel', '20–25 / 100–120 ms'],
              ['GR', '3–5 dB (match Make Up)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF', '105–115 Hz (18–24 dB)'],
              ['Body / Scoop', '+2.5 @ 190 · −4.5 @ 480'],
              ['Snap / LPF', '+2.5 @ 2.3k · LPF 3.0 kHz'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [
              ['Status', 'OFF (Pure Mono)'],
              ['Why', 'L/R correlation = +0.996'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: false,
            params: [
              ['Time / Size', '1.6–1.8 s · 1200–1800 m³'],
              ['Delay', '18–20 ms'],
              ['Rev Level', '−9 to −12 dB'],
              ['Low / High', '0.70x / 0.55x'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'only-in-my-dreams',
    title: 'Only In My Dreams (Live)',
    artist: 'The Marías',
    badge: 'DSP-Calibrated',
    bpm: '136 BPM',
    vibe: 'Dream-Pop Velvet',
    labPresetId: null,
    stereoNote: 'Shimmering 1.2–1.5 Hz chorus · Mid-forward velvet + lush 2.4 s room',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos5',
        altPickup: null,
        toneText: '4.5 – 5.0',
        toneDial: 4.75,
        volumeText: '10',
        touch: 'Velvety mid-forward dream-pop chords',
        proqCurve: {
          hpfHz: 170,
          bells: [
            { hz: 240, db: -4.0, q: 1.0 },
            { hz: 1100, db: 5.0, q: 0.75 },
          ],
          lpfHz: 3050,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 to −45 dB'],
              ['Release', '200–250 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio', '3:1'],
              ['Attack / Rel', '22–28 ms / 120 ms'],
              ['GR', '2–4 dB (match Make Up)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF / Mud', '160–180 Hz · −4 dB @ 240'],
              ['Mid Fill', '1.0–1.2 kHz · +5 dB (wide)'],
              ['LPF / Out', '2.9–3.2 kHz · +3 to +5 dB'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus (Stereo)',
            category: 'Modulation',
            accent: '#c084fc',
            active: true,
            changed: true,
            params: [
              ['Rate', '1.2–1.5 Hz (faster shimmer)'],
              ['Intensity', '25–35%'],
              ['Mix', '25–35%'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '2.2–2.5 s · 2500–3500 m³'],
              ['Delay', '25–30 ms'],
              ['Rev Level', '−6 to −9 dB'],
              ['Low / High', '0.65x / 0.55x'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'byob',
    title: 'B.Y.O.B.',
    artist: 'System Of A Down',
    badge: 'DSP-Calibrated · Drop C♯',
    bpm: '199 BPM',
    vibe: 'High-Gain Metal',
    labPresetId: 'byob',
    stereoNote: 'Double-tracked L/R on record (Corr −0.13) · Keep single track 100% dry mono',
    scenes: [
      {
        id: 'main',
        label: 'Main Rhythm',
        pickupId: 'pos1',
        altPickup: 'Drop C♯ tuning (C♯ G♯ C♯ F♯ A♯ D♯)',
        toneText: '9.5 – 10',
        toneDial: 9.5,
        volumeText: '10',
        touch: 'Tight, aggressive alternate-picked chugs and hard palm-muted stops',
        proqCurve: {
          hpfHz: 92,
          bells: [
            { hz: 300, db: -2.5, q: 1.2 },
            { hz: 650, db: 2.5, q: 1.0 },
            { hz: 2200, db: 2.0, q: 1.3 },
          ],
          lpfHz: 5800,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: true,
            params: [
              ['Threshold', '−36 to −32 dB (tight)'],
              ['Release', '40–60 ms (crisp stops)'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: false,
            changed: true,
            params: [['State', 'OFF (high-gain amp compresses)']],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: true,
            params: [
              ['Profile', 'Mesa Dual Rectifier Rev F + OD808'],
              ['Alt Profile', 'JCM800 2203 Mod + Boss SD-1'],
              ['EQ / Level', '5 / 6.5 / 6 · 0 dB'],
              ['Gate / IR', '−34 dB (or Off) · IR OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF / Mud', '90–95 Hz (24 dB/oct) · −2.5 dB @ 300'],
              ['Mid Grind', '+2.5 dB @ 650 Hz · +2 dB @ 2.2 kHz'],
              ['LPF', '5.5–6.0 kHz (18–24 dB/oct)'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [['State', 'OFF (dry tight rhythm)']],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: false,
            changed: true,
            params: [['State', 'OFF (optional 12% short room on leads)']],
          },
        ],
      },
    ],
  },
  {
    id: 'adults-are-talking',
    title: 'The Adults Are Talking',
    artist: 'The Strokes',
    badge: 'Twin-Calibrated · 3.48 dB RMSE',
    bpm: '161.5 BPM',
    vibe: 'Indie Crunch',
    labPresetId: 'adults-are-talking',
    stereoNote: 'Two hard-panned guitars on record (Albert L / Nick R) · Dry, punchy mono track',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos4',
        altPickup: 'Or Pos 2 (Mid + Bridge Split · 3.58 dB RMSE)',
        toneText: '6.0',
        toneDial: 6.0,
        volumeText: '10',
        touch: 'Crisp, steady downstrokes and tight interlocking 8th-note picking',
        proqCurve: {
          hpfHz: 145,
          bells: [
            { hz: 240, db: -4.8, q: 1.1 },
            { hz: 1400, db: 4.5, q: 0.9 },
            { hz: 2500, db: 2.8, q: 1.3 },
          ],
          lpfHz: 4600,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−48 dB'],
              ['Release', '120 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor (Studio VCA)',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio', '2.5:1 (light)'],
              ['Attack / Rel', '20 ms / 80 ms'],
              ['GR', '2–3 dB (match Make Up)'],
            ],
          },
          {
            id: 'drive',
            name: 'Overdrive (Vintage Drive)',
            category: 'Pedalboard',
            accent: '#f48b72',
            active: true,
            changed: true,
            params: [
              ['Drive', '2.5–3.5 / 10 (Jekyll & Hyde crunch)'],
              ['Tone / Level', '6 / 10 · 6 / 10'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 (or 4/6/6) · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF / Mud', '140–150 Hz · −4.5 to −5 dB @ 240'],
              ['Indie Bite', '+4.5 dB @ 1.4 kHz · +2.5–3 dB @ 2.5 kHz'],
              ['LPF', '4.4–4.8 kHz (18 dB/oct)'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [['State', 'OFF']],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '0.7–0.9 s · ~600 m³ (dry room)'],
              ['Rev Level', '−16 to −20 dB'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'white-gloves',
    title: 'White Gloves (Live From ACL)',
    artist: 'Khruangbin',
    badge: 'Pos 2 Winner · 3.66 dB RMSE',
    bpm: '92.3 BPM',
    vibe: 'Cocked-Wah Psych',
    labPresetId: 'white-gloves',
    stereoNote: 'Focused mono amp (Corr +0.89) · No chorus · Signature Mark Speer cocked-wah + spring wash',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos2',
        altPickup: 'Beats Pos 5 by 1.24 dB RMSE on Twin Rig',
        toneText: '2.5 – 3.5',
        toneDial: 3.0,
        volumeText: '10',
        touch: 'Crisp, vocal single-note slides and gentle double-stop chord swells',
        proqCurve: {
          hpfHz: 142,
          bells: [
            { hz: 220, db: -3.0, q: 1.1 },
            { hz: 1550, db: 8.0, q: 1.8 },
          ],
          lpfHz: 2350,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−52 dB (gentle)'],
              ['Release', '200 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor (VCA / Opto)',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio', '2.5:1 (light)'],
              ['Attack / Rel', '25 ms / 100 ms'],
              ['GR', '2–3 dB (match Make Up)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Cocked-Wah EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF / Mud', '135–150 Hz · −3 dB @ 220 Hz'],
              ['Cocked Wah', '+7.5 to +9 dB @ 1.5–1.6 kHz (Q 1.8)'],
              ['LPF / Out', '2.2–2.5 kHz (24 dB/oct) · −6 to −3 dBFS'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [['State', 'OFF']],
          },
          {
            id: 'reverb',
            name: 'Spring / Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '1.6–2.0 s · ~1500 m³ (Holy Grail)'],
              ['Rev Level', '−9 to −12 dB'],
              ['Low / High', '0.70x / 0.55x'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'au-cinema',
    title: 'Au Cinema (13th Hour)',
    artist: 'Lianne La Havas',
    badge: 'Pure Mono · Hollow-Body Warmth',
    bpm: '89 BPM',
    vibe: 'Warm Woody Jazz-Soul',
    labPresetId: 'au-cinema',
    stereoNote: '100% pure mono live studio guitar (Corr +1.00, S/M −47 dB) · No chorus · Woody 580 Hz body',
    scenes: [
      {
        id: 'main',
        label: 'Main Tone',
        pickupId: 'pos5',
        altPickup: 'Or Pos 2 · Mid + Bridge Split (5.75 vs 5.89 dB RMSE on Twin Rig)',
        toneText: '2.5 – 3.5',
        toneDial: 3.0,
        volumeText: '10',
        touch: 'Expressive fingerpicked jazz-soul chords and warm thumb-plucked basslines (51 ms soft attack)',
        proqCurve: {
          hpfHz: 170,
          bells: [
            { hz: 280, db: -2.0, q: 1.1 },
            { hz: 580, db: 6.5, q: 0.9 },
            { hz: 2600, db: -1.0, q: 1.2 },
          ],
          lpfHz: 3200,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−52 dB (gentle)'],
              ['Release', '200 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: true,
            params: [
              ['Mode', 'Light or OFF (preserve 26 dB dynamics)'],
              ['Ratio / Atk', '2:1 · 25–30 ms'],
              ['GR', '1–2 dB max'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Hollow-Body EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF / Mud', '170 Hz · −2 dB @ 280 Hz'],
              ['Woody Hump', '+6.5 dB @ 580 Hz (Q 0.9)'],
              ['Snap / LPF', '−1 dB @ 2.6 kHz · LPF 3.2 kHz'],
            ],
          },
          {
            id: 'mod',
            name: 'Chorus / Ensemble',
            category: 'Modulation',
            accent: '#c084fc',
            active: false,
            changed: true,
            params: [['State', 'OFF (100% pure mono)']],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '0.8 s · ~500 m³ (dry studio room)'],
              ['Rev Level', '−18 to −22 dB (subtle air)'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'dec-21',
    title: 'Dec. 21',
    artist: 'Prince Royce',
    badge: 'Validated Pass 3 · 2.29 dB RMSE (Personal Best)',
    bpm: '112 BPM · Capo 6',
    vibe: 'Hi-Fi Bachata Requinto',
    labPresetId: 'dec-21',
    stereoNote: 'Stereo chorus shimmer (L/R Corr +0.60, 8.9 dB sway) · Key E♭m / G♭ (Capo 6 Am shapes)',
    scenes: [
      {
        id: 'main',
        label: 'Scene A · Main Bachata Requinto',
        pickupId: 'pos4',
        altPickup: 'Or Pos 5 (Neck) · Capo Fret 6 (Am shapes)',
        toneText: '9.5 – 10',
        toneDial: 9.75,
        volumeText: '10',
        touch: 'Crisp fingerpicked / hybrid-picked bachata requinto arpeggios and rhythmic mambo plucks',
        proqCurve: {
          hpfHz: 135,
          bells: [
            { hz: 380, db: -2.5, q: 1.1 },
            { hz: 900, db: -5.0, q: 1.0 },
            { hz: 4000, db: 3.5, q: 0.7 },
          ],
          lpfHz: 9500,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 dB'],
              ['Release', '150 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp (FET / VCA)',
            accent: '#f2c66e',
            active: true,
            changed: true,
            params: [
              ['Ratio / Atk', '3.5:1 · 15–20 ms'],
              ['Release', '90–100 ms'],
              ['GR / Make Up', '3–5 dB (Auto OFF, match GR)'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
              ['IR Loader', 'OFF'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['HPF / Box', '130–140 Hz · −2.5 dB @ 380 Hz'],
              ['Glassy Scoop', '900 Hz · −5.0 dB (Q 1.0)'],
              ['Hi-Fi Air', '+3.5 dB shelf @ 4.0 kHz · LPF OFF / 9.5 kHz'],
              ['Output', '+5 to +6 dB'],
            ],
          },
          {
            id: 'mod',
            name: 'Stereo Chorus',
            category: 'Modulation',
            accent: '#c084fc',
            active: true,
            changed: true,
            params: [
              ['Rate / Int', '0.45–0.60 Hz · 40–50%'],
              ['Mix', '35–45%'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: true,
            params: [
              ['Time / Size', '1.5–1.8 s · ~1500–2000 m³'],
              ['Delay', '18–20 ms'],
              ['Low / High', '0.60x / 0.80x (airy top)'],
              ['Rev Level', '−9 to −12 dB'],
            ],
          },
        ],
      },
      {
        id: 'solo',
        label: 'Scene B · Singing Overdrive Solo (1:25–1:55)',
        pickupId: 'pos5',
        altPickup: 'Or Pos 1 (Bridge HB) for fast 1:45 mambo run',
        toneText: '8.0 – 9.0',
        toneDial: 8.5,
        volumeText: '10',
        touch: 'Expressive singing bends (Pos 5) and fast rhythmic mambo picking (Pos 1)',
        proqCurve: {
          hpfHz: 135,
          bells: [
            { hz: 380, db: -2.0, q: 1.1 },
            { hz: 630, db: 4.0, q: 1.0 },
            { hz: 4000, db: 3.0, q: 0.7 },
          ],
          lpfHz: 9500,
        },
        pedals: [
          {
            id: 'gate',
            name: 'Noise Gate',
            category: 'Dynamics',
            accent: '#94a3b8',
            active: true,
            changed: false,
            params: [
              ['Threshold', '−50 dB'],
              ['Release', '150 ms'],
            ],
          },
          {
            id: 'comp',
            name: 'Compressor',
            category: 'Pre-Amp',
            accent: '#f2c66e',
            active: true,
            changed: false,
            params: [
              ['Ratio / Atk', '3.5:1 · 15–20 ms'],
              ['GR', '3–5 dB'],
            ],
          },
          {
            id: 'od',
            name: 'Vintage Drive / Tube Burner',
            category: 'Pre-Amp Overdrive',
            accent: '#f48b72',
            active: true,
            changed: true,
            params: [
              ['Drive / Tone', '3.0–4.5 / 10 · Tone 6.0 / 10'],
              ['Level', '6.5 / 10 (+5 dB solo jump)'],
              ['Focus', '+6 dB @ 630 Hz singing mids + 5.2 kHz harmonics'],
            ],
          },
          {
            id: 'nam',
            name: 'NAM XT',
            category: 'Amp + Cab',
            accent: '#f59e0b',
            active: true,
            changed: false,
            params: [
              ['Profile', "Fender '65 Twin 2x12 SM57"],
              ['EQ / Level', '5 / 5 / 5 · 0 dB'],
            ],
          },
          {
            id: 'proq',
            name: 'FabFilter Pro-Q 4',
            category: 'Post-Amp EQ',
            accent: '#38bdf8',
            active: true,
            changed: true,
            params: [
              ['900 Hz Scoop', 'Relaxed / Bypassed (−5 dB → 0 dB)'],
              ['HPF / Air', '135 Hz · +3 dB @ 4.0 kHz'],
            ],
          },
          {
            id: 'delay',
            name: 'Tape / Stereo Delay',
            category: 'Optional Solo Depth',
            accent: '#c084fc',
            active: true,
            changed: true,
            params: [
              ['Time', '1/4 note @ 112 BPM'],
              ['Mix', '15–20% (before Quantec QRS)'],
            ],
          },
          {
            id: 'reverb',
            name: 'Quantec QRS',
            category: 'Reverb',
            accent: '#8fe0c1',
            active: true,
            changed: false,
            params: [
              ['Time / High', '1.5–1.8 s · High 0.80x'],
              ['Rev Level', '−9 to −12 dB'],
            ],
          },
        ],
      },
    ],
  },
];

/**
 * Compact SVG preview of a song's FabFilter Pro-Q 4 EQ shape (log 30 Hz – 12 kHz).
 */
function MiniEqCurve({ curve }) {
  const pathData = useMemo(() => {
    if (!curve) return null;
    const W = 200;
    const H = 54;
    const minF = 30;
    const maxF = 12000;
    const logMin = Math.log10(minF);
    const logMax = Math.log10(maxF);
    const zeroY = H * 0.48;
    const pts = [];

    for (let i = 0; i <= 80; i += 1) {
      const f = Math.pow(10, logMin + (i / 80) * (logMax - logMin));
      let db = 0;
      // HPF roll-off
      if (curve.hpfHz) {
        const r = f / curve.hpfHz;
        db += Math.max(-16, 20 * Math.log10(1 / Math.sqrt(1 + Math.pow(1 / r, 4))));
      }
      // LPF roll-off
      if (curve.lpfHz) {
        const r = f / curve.lpfHz;
        db += Math.max(-16, 20 * Math.log10(1 / Math.sqrt(1 + Math.pow(r, 4))));
      }
      // Bell bands
      for (const b of curve.bells || []) {
        const oct = Math.log2(f / b.hz);
        const sigma = 0.65 / (b.q || 1.1);
        db += b.db * Math.exp(-(oct * oct) / (2 * sigma * sigma));
      }
      const clamped = Math.max(-14, Math.min(10, db));
      const x = (i / 80) * W;
      const y = zeroY - (clamped / 14) * (H * 0.44);
      pts.push([x.toFixed(1), y.toFixed(1)]);
    }

    const line = `M ${pts.map((p) => p.join(' ')).join(' L ')}`;
    const fill = `${line} L ${W} ${zeroY.toFixed(1)} L 0 ${zeroY.toFixed(1)} Z`;
    return { line, fill, zeroY, W, H };
  }, [curve]);

  if (!pathData) return null;

  return html`
    <svg
      viewBox=${`0 0 ${pathData.W} ${pathData.H}`}
      class="mini-eq-svg"
      aria-hidden="true"
    >
      <line
        x1="0"
        y1=${pathData.zeroY}
        x2=${pathData.W}
        y2=${pathData.zeroY}
        stroke="rgba(255,255,255,0.14)"
        stroke-dasharray="3 3"
      />
      <path d=${pathData.fill} fill="rgba(56, 189, 248, 0.16)" />
      <path d=${pathData.line} fill="none" stroke="#38bdf8" stroke-width="2" />
    </svg>
  `;
}

/**
 * Read-only visual rotary dial showing the exact Tone Knob target for a song.
 */
function StaticToneDial({ toneDial, toneText }) {
  const norm = Math.max(0, Math.min(1, (toneDial - 1) / 9));
  const angle = -135 + norm * 270;
  const arcLen = 2 * Math.PI * 40 * (270 / 360);
  const activeArc = Math.max(0.1, norm * arcLen);
  const lpfHz = toneKnobToHz(toneDial);
  const lpfLabel = lpfHz >= 1000 ? `${(lpfHz / 1000).toFixed(1)} kHz` : `${Math.round(lpfHz)} Hz`;
  const zoneLabel = toneDial <= 3.5 ? 'Dark Velvet' : toneDial <= 6.5 ? 'Warm R&B' : 'Bright / Crisp';

  return html`
    <div class="rig-tone-dial">
      <svg viewBox="0 0 110 110" class="knob-svg" role="img" aria-label=${`Guitar tone knob ${toneText} out of 10`}>
        <circle
          cx="55"
          cy="55"
          r="40"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          stroke-width="6"
          stroke-dasharray=${`${arcLen} 400`}
          stroke-linecap="round"
          transform="rotate(135 55 55)"
        />
        <circle
          cx="55"
          cy="55"
          r="40"
          fill="none"
          stroke="#f2c66e"
          stroke-width="6"
          stroke-dasharray=${`${activeArc} 400`}
          stroke-linecap="round"
          transform="rotate(135 55 55)"
        />
        <circle cx="55" cy="55" r="30" fill="#171825" stroke="rgba(255,255,255,0.16)" stroke-width="1.4" />
        <line
          x1="55"
          y1="55"
          x2="55"
          y2="30"
          stroke="#f2c66e"
          stroke-width="3"
          stroke-linecap="round"
          transform=${`rotate(${angle} 55 55)`}
        />
        <text x="55" y="61" text-anchor="middle" class="knob-num">${toneDial}</text>
        <text x="20" y="99" text-anchor="middle" class="knob-end">1</text>
        <text x="90" y="99" text-anchor="middle" class="knob-end">10</text>
      </svg>
      <div class="rig-tone-meta">
        <span class="rig-tone-kicker">Tone Knob</span>
        <strong class="rig-tone-val">${toneText} / 10</strong>
        <span class="rig-tone-sub">${zoneLabel} · ~${lpfLabel}</span>
      </div>
    </div>
  `;
}

export function SongRigsView({ StratVisual, selectedSongId, onSelectSong, onOpenInLab }) {
  const [songId, setSongId] = useState(() => {
    if (selectedSongId && SONG_RIGS.some((s) => s.id === selectedSongId)) {
      return selectedSongId;
    }
    const saved = readStorage(RIG_STORAGE_KEY, '');
    return SONG_RIGS.some((s) => s.id === saved) ? saved : SONG_RIGS[0].id;
  });
  const [sceneIdx, setSceneIdx] = useState(0);

  useEffect(() => {
    if (selectedSongId && SONG_RIGS.some((s) => s.id === selectedSongId) && selectedSongId !== songId) {
      setSongId(selectedSongId);
      setSceneIdx(0);
      writeStorage(RIG_STORAGE_KEY, selectedSongId);
    }
  }, [selectedSongId, songId]);

  const song = SONG_RIGS.find((s) => s.id === songId) || SONG_RIGS[0];
  const scene = song.scenes[Math.min(sceneIdx, song.scenes.length - 1)] || song.scenes[0];
  const pickup = pickupById(scene.pickupId);

  const handleSelectSong = (nextId) => {
    setSongId(nextId);
    setSceneIdx(0);
    writeStorage(RIG_STORAGE_KEY, nextId);
    onSelectSong?.(nextId);
  };

  return html`
    <div class="rigs-panel">
      <!-- Compact Song Dropdown + Active Song Detail -->
      <section class="card rigs-detail-card">
        <div class="rigs-picker-row">
          <label class="rigs-picker-label" for="rigsSongSelect">
            <span class="strip-label">Recorded Song (${SONG_RIGS.length})</span>
            <select
              id="rigsSongSelect"
              class="rigs-song-select"
              value=${song.id}
              onChange=${(e) => handleSelectSong(e.target.value)}
            >
              ${SONG_RIGS.map((item) => {
                const firstScene = item.scenes[0];
                const p = pickupById(firstScene.pickupId);
                return html`
                  <option key=${item.id} value=${item.id}>
                    ${item.title} — ${item.artist} (${p.short} · Tone ${firstScene.toneText})
                  </option>
                `;
              })}
            </select>
          </label>
          <div class="rigs-detail-actions">
            ${song.scenes.length > 1
              ? html`
                  <div class="style-pills" role="tablist" aria-label="Song scenes">
                    ${song.scenes.map(
                      (sc, idx) => html`
                        <button
                          key=${sc.id}
                          type="button"
                          role="tab"
                          class="style-pill"
                          aria-pressed=${String(sceneIdx === idx)}
                          onClick=${() => setSceneIdx(idx)}
                        >
                          ${sc.label}
                        </button>
                      `
                    )}
                  </div>
                `
              : null}
            ${song.labPresetId && onOpenInLab
              ? html`
                  <button
                    type="button"
                    class="btn-primary"
                    onClick=${() => onOpenInLab(song.labPresetId)}
                  >
                    ▶ Audition in Lab
                  </button>
                `
              : null}
          </div>
        </div>

        <div class="rigs-detail-top">
          <div class="rigs-detail-title">
            <div class="rigs-meta-badges">
              <span class="badge vibe">${song.badge}</span>
              ${song.bpm ? html`<span class="badge">${song.bpm}</span>` : null}
              <span class="badge">${song.vibe}</span>
            </div>
            <p class="rigs-stereo-note">${song.stereoNote}</p>
          </div>
        </div>

        <!-- Step 1: Hands-On Guitar Setup (Pickup & Tone Front & Center) -->
        <div class="rigs-guitar-hero">
          <div class="rigs-guitar-pickup">
            <div class="strip-label">
              <span>1. Ibanez SLM10 Pickup Selector</span>
              <span class="rigs-big-pos">${pickup.short} · ${pickup.name}</span>
            </div>
            <div class="rigs-strat-readonly">
              <${StratVisual} pickupId=${scene.pickupId} onSelect=${() => {}} />
            </div>
            ${scene.altPickup
              ? html`<div class="rigs-alt-note">${scene.altPickup}</div>`
              : null}
          </div>

          <div class="rigs-guitar-controls">
            <div class="strip-label">
              <span>2. Guitar Knobs &amp; Touch</span>
              <span class="strip-note">Volume ${scene.volumeText} / 10</span>
            </div>
            <${StaticToneDial} toneDial=${scene.toneDial} toneText=${scene.toneText} />
            <div class="rigs-touch-box">
              <span class="rigs-touch-label">Right-Hand Touch</span>
              <p>${scene.touch}</p>
            </div>
          </div>
        </div>

        <!-- Step 2: Visual Plugin Chain Signal Flow -->
        <div class="rigs-chain-section">
          <div class="rigs-chain-head">
            <span class="strip-label">3. Logic Pro iPad Plugin Chain (Signal Flow →)</span>
            <span class="strip-note">
              <span class="rigs-changed-pill">Adjust</span> = differs from standard R&amp;B baseline
            </span>
          </div>

          <div class="pedal-chain-flow" role="list" aria-label="Plugin signal chain">
            ${scene.pedals.map(
              (pedal, idx) => html`
                <div key=${pedal.id} class="pedal-chain-item" role="listitem">
                  ${idx > 0
                    ? html`<div class="pedal-arrow" aria-hidden="true">→</div>`
                    : null}
                  <article
                    class=${`pedal-box ${pedal.active ? 'is-on' : 'is-off'} ${
                      pedal.changed ? 'is-changed' : ''
                    }`}
                    style=${`--pedal-accent: ${pedal.accent}`}
                  >
                    <header class="pedal-box-head">
                      <div class="pedal-box-title">
                        <span class="pedal-led" aria-hidden="true"></span>
                        <div>
                          <div class="pedal-cat">${pedal.category}</div>
                          <strong>${pedal.name}</strong>
                        </div>
                      </div>
                      <div class="pedal-box-tags">
                        ${pedal.changed
                          ? html`<span class="rigs-changed-pill">Adjust</span>`
                          : null}
                        <span class=${`pedal-state ${pedal.active ? 'on' : 'off'}`}>
                          ${pedal.active ? 'ON' : 'OFF'}
                        </span>
                      </div>
                    </header>

                    ${pedal.id === 'proq' && scene.proqCurve
                      ? html`<${MiniEqCurve} curve=${scene.proqCurve} />`
                      : null}

                    <dl class="pedal-params">
                      ${pedal.params.map(
                        ([k, v]) => html`
                          <div key=${k} class="pedal-param-row">
                            <dt>${k}</dt>
                            <dd>${v}</dd>
                          </div>
                        `
                      )}
                    </dl>
                  </article>
                </div>
              `
            )}
          </div>
        </div>
      </section>

      <!-- Baseline reminder banner -->
      <div class="rigs-baseline-bar">
        <span class="rigs-baseline-dot" aria-hidden="true"></span>
        <span>
          <strong>iPad Baseline (already set):</strong> iRig USB <code>6.5/10</code> (FX) · NAM XT
          <code>Twin Reverb 5/5/5 · LEVEL 0 dB · IR OFF</code> — highlighted pedals show what shifts per song.
        </span>
      </div>
    </div>
  `;
}
