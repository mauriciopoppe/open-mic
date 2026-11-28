// Calibrated against measured HSS Strat 5-way spectral differences (relative to Pos 3 Middle)
export const PICKUPS = [
  {
    id: 'pos5',
    short: 'Pos 5',
    name: 'Neck',
    subtitle: 'Lows ↑ · Mid ↓ 1.15 kHz · Highs ↓ 3.2 kHz (warm, woody)',
    why: 'Furthest from the bridge, where the string swings widest—more warm bass (+3 dB), softer upper-mids, fewer sharp overtones.',
    positions: [6.375],
    weights: [1],
    lpfHz: 3200,
    midNotchDb: -4.5,
    midNotchHz: 1150,
    warmthDb: 4.5,
    biteDb: -3.5,
  },
  {
    id: 'pos4',
    short: 'Pos 4',
    name: 'Neck + Mid',
    subtitle: 'Lows ↑ · Notch ↓↓ 1.85 kHz · Chime ↑ (glassy R&B quack)',
    why: 'Two spaced coils sum in parallel: phase cancellation carves a deep upper-mid notch (~1.85 kHz) while preserving warm lows and glassy 5 kHz chime.',
    positions: [6.375, 3.875],
    weights: [0.55, 0.55],
    lpfHz: 7200,
    midNotchDb: -9.5,
    midNotchHz: 1850,
    warmthDb: 3.0,
    biteDb: 4.5,
  },
  {
    id: 'pos3',
    short: 'Pos 3',
    name: 'Middle',
    subtitle: 'Lows — · Mid — · Highs ↑ (balanced single-coil)',
    why: 'Single coil in the center—no two-pickup phase dip, giving an even reference balance of lows, mids, and highs.',
    positions: [3.875],
    weights: [1],
    lpfHz: 5800,
    midNotchDb: 0,
    midNotchHz: 1100,
    warmthDb: 0,
    biteDb: 1.5,
  },
  {
    id: 'pos2',
    short: 'Pos 2',
    name: 'Mid + Bridge Split',
    subtitle: 'Lows ↓ · Notch ↓↓ 2.8 kHz · Highs ↑↑ (crisp funk cluck)',
    why: 'Two closer coils shift the phase-cancellation notch higher (~2.8 kHz) while tightening lows and boosting crisp 5 kHz pick sparkle.',
    positions: [3.875, 2.05],
    weights: [0.55, 0.55],
    lpfHz: 9200,
    midNotchDb: -8.0,
    midNotchHz: 2800,
    warmthDb: -3.0,
    biteDb: 6.5,
  },
  {
    id: 'pos1',
    short: 'Pos 1',
    name: 'Bridge HB',
    subtitle: 'Lows ↓↓ · Mid ↑↑ 1.25 kHz · Highs ↓ 4.2 kHz (thick punch)',
    why: 'Two coils wired in series (humbucker) tighten sub lows, push midrange punch (+5 dB @ 1.25 kHz), and smooth ultra-highs compared to a single coil.',
    positions: [2.05, 1.25],
    weights: [0.6, 0.6],
    lpfHz: 4200,
    midNotchDb: 6.5,
    midNotchHz: 1250,
    warmthDb: -4.5,
    biteDb: 3.0,
  },
];

export const DEFAULT_EQ = {
  hpfHz: 40,
  mudDb: 0,
  midDb: 0,
  snapDb: 0,
  lpfHz: 10000,
};

export const SOUND_LINGO = [
  {
    id: 'flat',
    word: 'Flat',
    eqMove: '0 dB · HPF 40 Hz · LPF 10 kHz',
    meaning: 'Neutral EQ baseline — pure pickup & tone knob character for A/B comparison.',
    pickupId: null,
    toneKnob: null,
    eq: { hpfHz: 40, mudDb: 0, midDb: 0, snapDb: 0, lpfHz: 10000 },
  },
  {
    id: 'dark',
    word: 'Dark / Velvet',
    eqMove: 'LPF 2.4–3.4 kHz · Tone 2–4',
    meaning:
      'Highs rolled off so chords feel smooth & moody — e.g. Get You, Japanese Denim (Daniel Caesar), Matter to You (RINI), Self Control (Frank Ocean).',
    pickupId: 'pos5',
    toneKnob: 3.0,
    eq: { hpfHz: 95, mudDb: 2, midDb: -4, snapDb: -2, lpfHz: 3000 },
  },
  {
    id: 'glassy',
    word: 'Glassy / Quack',
    eqMove: '−5 dB @ ~950 Hz · +2.5 dB @ 2.6 kHz',
    meaning:
      'Two pickups combined (Pos 4) create a hollow midrange scoop + liquid sparkle — e.g. Meet Me in Amsterdam (RINI), back & forth, Smoking In The Park, It Runs Through Me.',
    pickupId: 'pos4',
    toneKnob: 7.5,
    eq: { hpfHz: 95, mudDb: -3, midDb: -5, snapDb: 2.5, lpfHz: 5200 },
  },
  {
    id: 'bright',
    word: 'Bright / Chime',
    eqMove: '+3.5 dB @ 2.6 kHz · LPF > 7 kHz',
    meaning:
      'Open upper-mids and highs so every string rings with crisp pick sparkle — e.g. Officially Missing You (Tamia), Slow Dancing in a Burning Room.',
    pickupId: 'pos3',
    toneKnob: 9.5,
    eq: { hpfHz: 90, mudDb: -2, midDb: 0, snapDb: 3.5, lpfHz: 7500 },
  },
  {
    id: 'warm',
    word: 'Warm / Woody',
    eqMove: '+3 dB @ 250 Hz · smooth highs',
    meaning:
      'Full low-mid body without harsh bite; round & cozy like a neck pickup — e.g. Kill Bill (SZA).',
    pickupId: 'pos5',
    toneKnob: 5.5,
    eq: { hpfHz: 80, mudDb: 3, midDb: -1, snapDb: -1, lpfHz: 4200 },
  },
  {
    id: 'punchy',
    word: 'Punchy / Cluck',
    eqMove: 'HPF 110 Hz · +3 dB @ 2.6 kHz',
    meaning:
      'Tight lows + fast pick attack that locks into funk/R&B drum pockets — e.g. Disco Yes (Tom Misch), The Adults Are Talking (The Strokes).',
    pickupId: 'pos2',
    toneKnob: 8.5,
    eq: { hpfHz: 110, mudDb: -4, midDb: -2, snapDb: 3, lpfHz: 5800 },
  },
  {
    id: 'muddy',
    word: 'Muddy / Boxy',
    eqMove: '+8 dB @ 280 Hz · dull snap',
    meaning:
      'Anti-pattern: too much 250–350 Hz clouds chords and clashes with bass & vocals. Cut here to clean up.',
    pickupId: 'pos5',
    toneKnob: 4.0,
    eq: { hpfHz: 30, mudDb: 8, midDb: 2, snapDb: -5, lpfHz: 2600 },
  },
  {
    id: 'nasal',
    word: 'Nasal / Honky',
    eqMove: '+7 dB @ 1 kHz',
    meaning:
      'Narrow midrange peak (half-cocked wah / megaphone) that fights lead vocals.',
    pickupId: 'pos1',
    toneKnob: 7.0,
    eq: { hpfHz: 110, mudDb: -3, midDb: 7, snapDb: -1, lpfHz: 4500 },
  },
  {
    id: 'airy',
    word: 'Airy / Fizzy',
    eqMove: 'LPF wide open (10+ kHz)',
    meaning:
      'Ultra-high energy above 5 kHz adds acoustic-like shimmer—or harsh cab hiss if overdone on electric.',
    pickupId: 'pos3',
    toneKnob: 10.0,
    eq: { hpfHz: 95, mudDb: -3, midDb: -1, snapDb: 2, lpfHz: 11000 },
  },
];

// Measured via `open-mic guitar analyze` on separated htdemucs_6s guitar stems
export const SONG_PRESETS = [
  {
    id: 'japanese-denim',
    title: 'Japanese Denim',
    artist: 'Daniel Caesar',
    vibe: 'Dark / Velvet',
    pickupId: 'pos5',
    toneKnob: 4.5,
    eq: { hpfHz: 100, mudDb: 0, midDb: 0, snapDb: -2, lpfHz: 3100 },
    note: 'Warm Neck · Tone 4.5 · 95% roll-off 2.8 kHz',
  },
  {
    id: 'get-you',
    title: 'Get You',
    artist: 'Daniel Caesar',
    vibe: 'Dark / Velvet',
    pickupId: 'pos5',
    toneKnob: 1.5,
    eq: { hpfHz: 100, mudDb: 1, midDb: -4, snapDb: 0, lpfHz: 2400 },
    note: 'Ultra-dark Neck · Tone 1.5 · 95% roll-off 1.6 kHz',
  },
  {
    id: 'meet-me-in-amsterdam',
    title: 'Meet Me in Amsterdam',
    artist: 'RINI',
    vibe: 'Glassy / Quack',
    pickupId: 'pos4',
    toneKnob: 5.0,
    eq: { hpfHz: 100, mudDb: 0, midDb: 2, snapDb: 0, lpfHz: 3400 },
    note: 'Pos 4 Quack (−4.6 dB notch) · Tone 5.0 · 95% roll-off 3.1 kHz',
  },
  {
    id: 'back-and-forth',
    title: 'back & forth',
    artist: 'Salil Maharjan',
    vibe: 'Punchy / Cluck',
    pickupId: 'pos2',
    toneKnob: 6.0,
    eq: { hpfHz: 85, mudDb: 1, midDb: 1, snapDb: -2, lpfHz: 4200 },
    note: 'Crisp Pos 2 Split (−7.2 dB notch, 85% at 3.1 kHz) · Tone 6.0',
  },
  {
    id: 'smoking-in-the-park',
    title: 'Smoking In The Park (Paradise)',
    artist: 'Tone Stith',
    vibe: 'Glassy / Quack',
    pickupId: 'pos4',
    toneKnob: 5.5,
    eq: { hpfHz: 70, mudDb: -2, midDb: -4, snapDb: -1, lpfHz: 3800 },
    note: 'Deep Pos 4 Quack (−9.1 dB notch) · Tone 5.5 · 95% roll-off 3.4 kHz',
  },
  {
    id: 'she-likes-spring',
    title: 'she likes spring, I prefer winter',
    artist: 'slchld',
    vibe: 'Glassy / Quack',
    pickupId: 'pos4',
    toneKnob: 4.5,
    eq: { hpfHz: 100, mudDb: -4, midDb: 2, snapDb: -1, lpfHz: 3100 },
    note: 'Warm Pos 4 Quack (−7.1 dB notch) · Tone 4.5 · 95% roll-off 2.8 kHz',
  },
  {
    id: 'matter-to-you',
    title: 'Matter to You',
    artist: 'RINI',
    vibe: 'Glassy / Quack',
    pickupId: 'pos4',
    toneKnob: 4.5,
    eq: { hpfHz: 85, mudDb: 0, midDb: -1, snapDb: -1, lpfHz: 3000 },
    note: 'Smooth Pos 4 (−2.5 dB mid dip) · Tone 4.5 · 95% roll-off 2.7 kHz',
  },
  {
    id: 'officially-missing-you',
    title: 'Officially Missing You',
    artist: 'Tamia',
    vibe: 'Bright / Chime',
    pickupId: 'pos3',
    toneKnob: 7.0,
    eq: { hpfHz: 100, mudDb: 2, midDb: 4, snapDb: 3, lpfHz: 5300 },
    note: 'Bright Middle · Tone 7.0 · 95% roll-off 4.8 kHz',
  },
  {
    id: 'adults-are-talking',
    title: 'The Adults Are Talking',
    artist: 'The Strokes',
    vibe: 'Bright / Chime',
    pickupId: 'pos3',
    toneKnob: 5.5,
    eq: { hpfHz: 100, mudDb: 0, midDb: 0, snapDb: 0, lpfHz: 4000 },
    note: 'Balanced Middle · Tone 5.5 · 85% at 2.4 kHz · 95% roll-off 3.6 kHz',
  },
  {
    id: 'disco-yes',
    title: 'Disco Yes',
    artist: 'Tom Misch',
    vibe: 'Warm / Woody',
    pickupId: 'pos5',
    toneKnob: 5.0,
    eq: { hpfHz: 100, mudDb: -2, midDb: -2, snapDb: 0, lpfHz: 3600 },
    note: 'Warm Strat Neck funk comp · Tone 5.0 · 95% roll-off 3.3 kHz',
  },
  {
    id: 'slow-dancing',
    title: 'Slow Dancing in a Burning Room',
    artist: 'John Mayer',
    vibe: 'Glassy / Quack',
    pickupId: 'pos4',
    toneKnob: 5.0,
    eq: { hpfHz: 100, mudDb: -1, midDb: 0, snapDb: 0, lpfHz: 3600 },
    note: 'Strat Pos 4 chime (−2.2 dB mid dip) · Tone 5.0 · 95% roll-off 3.2 kHz',
  },
  {
    id: 'kill-bill',
    title: 'Kill Bill',
    artist: 'SZA',
    vibe: 'Warm / Woody',
    pickupId: 'pos1',
    toneKnob: 4.0,
    eq: { hpfHz: 100, mudDb: 1, midDb: -1, snapDb: 0, lpfHz: 2800 },
    note: 'Mid-forward Bridge HB (+3.9 dB @ ~1 kHz) · Tone 4.0 · 95% roll-off 2.5 kHz',
  },
  {
    id: 'self-control',
    title: 'Self Control',
    artist: 'Frank Ocean',
    vibe: 'Dark / Velvet',
    pickupId: 'pos5',
    toneKnob: 3.5,
    eq: { hpfHz: 100, mudDb: -2, midDb: 0, snapDb: 1, lpfHz: 2600 },
    note: 'Dry intimate Neck · Tone 3.5 · 95% roll-off 2.3 kHz',
  },
  {
    id: 'it-runs-through-me',
    title: 'It Runs Through Me',
    artist: 'Tom Misch',
    vibe: 'Warm / Woody',
    pickupId: 'pos5',
    toneKnob: 5.0,
    eq: { hpfHz: 100, mudDb: -2, midDb: -1, snapDb: 2, lpfHz: 3300 },
    note: 'Warm neo-soul Neck (+2 dB snap) · Tone 5.0 · 95% roll-off 3.0 kHz',
  },
];

export const LANDMARKS = [
  { hz: 82, label: '82 Hz', tag: 'Low E / Rumble' },
  { hz: 280, label: '280 Hz', tag: 'Mud / Body' },
  { hz: 1000, label: '1 kHz', tag: 'Nasal / Quack' },
  { hz: 2600, label: '2.6 kHz', tag: 'Pluck Snap' },
  { hz: 6000, label: '6 kHz', tag: 'Cab / Air' },
];

export const FREQ_DRILL_BANDS = [
  {
    id: 'boom',
    hz: 120,
    q: 1.1,
    color: '#f48b72',
    zone: 'Low end (below 200 Hz)',
    label: '120 Hz',
    name: 'Sub / Boom',
    clue: 'Heavy low-end thump that crowds the bass guitar; tame with a Low Cut (HPF) around 80–100 Hz.',
  },
  {
    id: 'mud',
    hz: 300,
    q: 1.2,
    color: '#f2c66e',
    zone: 'Low-mids (200–500 Hz)',
    label: '300 Hz',
    name: 'Mud / Boxy',
    clue: 'Cloudy low-mid wooliness; cutting 2–5 dB here opens up R&B chords (like Japanese Denim & Matter to You).',
  },
  {
    id: 'nasal',
    hz: 1000,
    q: 1.2,
    color: '#8fe0c1',
    zone: 'Midrange (700 Hz–1.5 kHz)',
    label: '1.0 kHz',
    name: 'Nasal / Honky',
    clue: 'Cardboard midrange honk; Pos 4 quack naturally scoops right here (Meet Me in Amsterdam, Smoking In The Park).',
  },
  {
    id: 'snap',
    hz: 2800,
    q: 1.4,
    color: '#87b5ff',
    zone: 'Upper-mids (2–4 kHz)',
    label: '2.8 kHz',
    name: 'Snap / Bite',
    clue: 'Pick attack and string definition; where clean funk & R&B chords cut through (It Runs Through Me, Disco Yes).',
  },
  {
    id: 'fizz',
    hz: 6500,
    q: 1.2,
    color: '#c084fc',
    zone: 'Top end (above 5 kHz)',
    label: '6.5 kHz',
    name: 'Fizz / Air',
    clue: 'Top-end sizzle above a typical guitar cab; roll down High Cut (LPF) to 3–5 kHz for smooth velvet warmth.',
  },
];

export const RIG_DRILL_PICKUPS = [
  {
    id: 'pos5',
    label: 'Pos 5 · Neck',
    hint: 'Listen for warm, round low-mid body with soft pick attack.',
    clue: 'Warm, round fundamental with soft pick attack.',
    songs: 'Get You, Japanese Denim, Self Control',
  },
  {
    id: 'pos4',
    label: 'Pos 4 · Neck + Mid',
    hint: 'Listen for a hollow ~900 Hz midrange scoop ("quack").',
    clue: 'Hollow ~900 Hz phase scoop gives the glassy R&B quack.',
    songs: 'Meet Me in Amsterdam, back & forth, Smoking In The Park',
  },
  {
    id: 'pos1',
    label: 'Pos 1 · Bridge HB',
    hint: 'Listen for focused, mid-forward punch with tighter lows.',
    clue: 'Focused, mid-forward punch with tighter lows and thicker mids.',
    songs: 'Kill Bill (SZA), driven indie/R&B lead & chord bite',
  },
];

export const RIG_DRILL_TONES = [
  {
    id: 'dark',
    value: 2.5,
    label: 'Dark (Tone ~2.5)',
    hint: 'The top-end pick click is heavily muffled/velvety.',
    clue: 'Top end rolled down near ~1.7 kHz (dark velvet).',
    songs: 'Get You, Self Control',
  },
  {
    id: 'warm',
    value: 5.5,
    label: 'Warm (Tone ~5.5)',
    hint: 'Smooth highs—neither muffled nor sparkly.',
    clue: 'Smooth upper highs around ~3.2 kHz (classic neo-soul).',
    songs: 'Japanese Denim, Slow Dancing, Disco Yes',
  },
  {
    id: 'bright',
    value: 9.5,
    label: 'Bright (Tone ~9.5)',
    hint: 'Wide-open sparkle—you can clearly hear the pick snap.',
    clue: 'Tone wide open near ~7.7 kHz with full pick snap.',
    songs: 'Officially Missing You, bright Strat chime',
  },
];

export const CHORD_FREQS = [110.0, 164.81, 196.0, 246.94, 261.63, 329.63]; // Am9

export function toneKnobToHz(toneValue) {
  // Log sweep from 1200 Hz (tone 1) to 8500 Hz (tone 10)
  const t = Math.max(0, Math.min(1, (toneValue - 1) / 9));
  return 1200 * Math.pow(8500 / 1200, t);
}

export function dbfsToGain(dbfs) {
  return Math.pow(10, dbfs / 20);
}

export function gainToDbfs(gain) {
  return 20 * Math.log10(Math.max(1e-5, gain));
}

export function pickupById(id) {
  return PICKUPS.find((p) => p.id === id) || PICKUPS[1];
}
