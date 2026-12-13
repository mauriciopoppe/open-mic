import { html } from 'htm/preact';
import { degreeMap, notes, tuning } from './data.js';

const DOTMARK_FRETS = new Set([3, 5, 7, 9, 12, 15]);
const STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'];

const ROLE_FILL = {
  root: '#f48b72',
  chord: '#f2c66e',
  scale: '#8fe0c1',
  open: '#f5f1e7',
  accent: '#87b5ff',
};

function inferRole(string, fret, keyPc, explicitRole) {
  if (explicitRole) return explicitRole;
  if (fret === 0) return 'open';
  const pc = (tuning[string] + fret) % 12;
  const rel = (pc - keyPc + 12) % 12;
  if (rel === 0) return 'root';
  if ([3, 4, 7, 10, 11].includes(rel)) return 'chord';
  return 'scale';
}

function inferLabel(string, fret, keyPc, labelMode, explicitLabel) {
  if (explicitLabel !== undefined && explicitLabel !== null) return explicitLabel;
  const pc = (tuning[string] + fret) % 12;
  if (labelMode === 'degree') {
    const rel = (pc - keyPc + 12) % 12;
    return degreeMap[rel];
  }
  return notes[pc];
}

function computeFretWindow(noteEntries, minFretOpt, maxFretOpt) {
  const frets = noteEntries.map((n) => n[1]);
  const hasOpen = frets.some((f) => f === 0);
  const fretted = frets.filter((f) => f > 0);

  let minF = minFretOpt !== undefined ? minFretOpt : hasOpen ? 0 : Math.max(1, Math.min(...fretted) - 1);
  let maxF = maxFretOpt !== undefined ? maxFretOpt : Math.max(minF + 4, ...(fretted.length ? fretted : [4]));

  if (minF === 0 && maxF < 4) maxF = 4;
  if (minF > 0 && maxF - minF < 3) maxF = minF + 3;
  if (maxF > 15) {
    maxF = 15;
    minF = Math.max(0, Math.min(minF, maxF - 4));
  }
  return { minF, maxF };
}

export function FretDiagramSvg({ diagram, keyPc = 7, onPlay, active = false }) {
  const {
    title,
    subtitle,
    notes: rawNotes = [],
    arrows = [],
    minFret,
    maxFret,
    labelMode = 'note',
    arpeggiate = false,
    wide = false,
  } = diagram;

  const { minF, maxF } = computeFretWindow(rawNotes, minFret, maxFret);
  const firstShownFret = minF === 0 ? 1 : minF;
  const fretCount = Math.max(1, maxF - firstShownFret + 1);

  const leftPad = 36;
  const rightPad = 14;
  const topPad = 16;
  const bottomPad = 24;
  const stringGap = 17;
  const fretWidth = wide ? Math.max(34, Math.min(54, 620 / fretCount)) : Math.max(32, Math.min(46, 220 / fretCount));

  const gridWidth = fretCount * fretWidth;
  const gridHeight = 5 * stringGap;
  const svgWidth = leftPad + gridWidth + rightPad;
  const svgHeight = topPad + gridHeight + bottomPad;

  // string 0 = low E (bottom), string 5 = high e (top)
  const yOf = (s) => topPad + (5 - s) * stringGap;
  const xOf = (f) => {
    if (f === 0) return leftPad - 15;
    return leftPad + (f - firstShownFret + 0.5) * fretWidth;
  };

  const handleClick = () => {
    if (!onPlay || !rawNotes.length) return;
    const midis = rawNotes.map(([s, f]) => tuning[s] + f);
    onPlay(midis, arpeggiate);
  };

  const markerId = `arrow-${title.replace(/[^a-z0-9]/gi, '').slice(0, 12)}-${minF}-${maxF}`;

  return html`
    <button
      type="button"
      class="diagram-card ${wide ? 'wide' : ''} ${active ? 'active' : ''}"
      onClick=${handleClick}
      title="Click to hear ${title}"
    >
      <div class="diagram-head">
        <div class="diagram-titles">
          <span class="diagram-title">${title}</span>
          ${subtitle ? html`<span class="diagram-sub">${subtitle}</span>` : null}
        </div>
        <span class="diagram-play" aria-hidden="true">▶</span>
      </div>

      <svg
        class="fret-svg"
        viewBox="0 0 ${svgWidth} ${svgHeight}"
        role="img"
        aria-label="${title}${subtitle ? ` — ${subtitle}` : ''}"
      >
        <defs>
          <marker
            id=${markerId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1 L 9 5 L 1 9 z" fill="#87b5ff" />
          </marker>
        </defs>

        <!-- Fretboard wood surface -->
        <rect
          x=${leftPad}
          y=${topPad - 4}
          width=${gridWidth}
          height=${gridHeight + 8}
          rx="5"
          fill="#221e28"
          stroke="rgba(255,255,255,0.1)"
          stroke-width="1"
        />

        <!-- Nut (when showing fret 1) -->
        ${minF === 0
          ? html`
              <rect
                x=${leftPad - 2.5}
                y=${topPad - 4}
                width="5"
                height=${gridHeight + 8}
                rx="2"
                fill="#ebe5d8"
              />
            `
          : null}

        <!-- Fret wires & numbers -->
        ${Array.from({ length: fretCount + 1 }, (_, i) => {
          const x = leftPad + i * fretWidth;
          const fretNum = firstShownFret + i;
          return html`
            <g key=${`fw-${i}`}>
              ${i > 0 || minF > 0
                ? html`
                    <line
                      x1=${x}
                      y1=${topPad - 4}
                      x2=${x}
                      y2=${topPad + gridHeight + 4}
                      stroke="rgba(220,215,205,0.34)"
                      stroke-width="1.3"
                    />
                  `
                : null}
              ${i < fretCount
                ? html`
                    <text
                      x=${x + fretWidth / 2}
                      y=${topPad + gridHeight + 18}
                      text-anchor="middle"
                      fill="#8a8b99"
                      font-size="9.5"
                      font-weight="700"
                      font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      ${fretNum}
                    </text>
                  `
                : null}
            </g>
          `;
        })}

        <!-- Inlay dot markers -->
        ${Array.from({ length: fretCount }, (_, i) => {
          const fretNum = firstShownFret + i;
          if (!DOTMARK_FRETS.has(fretNum)) return null;
          const cx = leftPad + (i + 0.5) * fretWidth;
          if (fretNum === 12) {
            return html`
              <g key=${`dot-${fretNum}`}>
                <circle cx=${cx} cy=${topPad + stringGap * 1.5} r="3.4" fill="rgba(255,255,255,0.14)" />
                <circle cx=${cx} cy=${topPad + stringGap * 3.5} r="3.4" fill="rgba(255,255,255,0.14)" />
              </g>
            `;
          }
          return html`
            <circle
              key=${`dot-${fretNum}`}
              cx=${cx}
              cy=${topPad + gridHeight / 2}
              r="3.4"
              fill="rgba(255,255,255,0.14)"
            />
          `;
        })}

        <!-- Strings & left open-string names -->
        ${[0, 1, 2, 3, 4, 5].map((s) => {
          const y = yOf(s);
          const strokeW = 2.1 - s * 0.22;
          return html`
            <g key=${`str-${s}`}>
              <line
                x1=${leftPad}
                y1=${y}
                x2=${leftPad + gridWidth}
                y2=${y}
                stroke="rgba(235,232,224,0.45)"
                stroke-width=${strokeW}
              />
              ${minF > 0
                ? html`
                    <text
                      x=${leftPad - 12}
                      y=${y + 3.2}
                      text-anchor="middle"
                      fill="#7f8090"
                      font-size="9"
                      font-weight="700"
                      font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      ${STRING_LABELS[s]}
                    </text>
                  `
                : null}
            </g>
          `;
        })}

        <!-- Annotation arrows -->
        ${arrows.map((arrow, idx) => {
          const x1 = xOf(arrow.from[1]);
          const y1 = yOf(arrow.from[0]);
          const x2 = xOf(arrow.to[1]);
          const y2 = yOf(arrow.to[0]);
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const sameString = arrow.from[0] === arrow.to[0];
          const cy = sameString ? my - 15 : my - 4;
          const pillW = Math.max(22, (arrow.label?.length || 0) * 6.2 + 10);
          return html`
            <g key=${`arr-${idx}`}>
              ${sameString
                ? html`
                    <path
                      d="M ${x1} ${y1 - 8} Q ${mx} ${cy - 4} ${x2} ${y2 - 8}"
                      fill="none"
                      stroke="#87b5ff"
                      stroke-width="1.6"
                      stroke-dasharray="3 2.5"
                      marker-end="url(#${markerId})"
                    />
                  `
                : html`
                    <line
                      x1=${x1}
                      y1=${y1}
                      x2=${x2}
                      y2=${y2}
                      stroke="#87b5ff"
                      stroke-width="1.8"
                      stroke-dasharray="4 3"
                      marker-end="url(#${markerId})"
                    />
                  `}
              ${arrow.label
                ? html`
                    <g>
                      <rect
                        x=${mx - pillW / 2}
                        y=${(sameString ? cy - 8 : my) - 8}
                        width=${pillW}
                        height="15"
                        rx="7.5"
                        fill="#12141e"
                        stroke="rgba(135,181,255,0.75)"
                        stroke-width="1"
                      />
                      <text
                        x=${mx}
                        y=${(sameString ? cy - 8 : my) + 2.8}
                        text-anchor="middle"
                        fill="#dceaff"
                        font-size="8.5"
                        font-weight="800"
                        font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        ${arrow.label}
                      </text>
                    </g>
                  `
                : null}
            </g>
          `;
        })}

        <!-- Note circles -->
        ${rawNotes.map((entry, idx) => {
          const [s, f, explicitLabel, explicitRole] = entry;
          const cx = xOf(f);
          const cy = yOf(s);
          const role = inferRole(s, f, keyPc, explicitRole);
          const fill = ROLE_FILL[role] || ROLE_FILL.scale;
          const label = inferLabel(s, f, keyPc, labelMode, explicitLabel);
          return html`
            <g key=${`n-${idx}-${s}-${f}`}>
              <circle
                cx=${cx}
                cy=${cy}
                r="8.5"
                fill=${fill}
                stroke="rgba(255,255,255,0.78)"
                stroke-width="1.3"
              />
              <text
                x=${cx}
                y=${cy + 3.1}
                text-anchor="middle"
                fill="#161219"
                font-size=${label.length > 2 ? '7' : '8.5'}
                font-weight="900"
                font-family="Inter, system-ui, sans-serif"
              >
                ${label}
              </text>
            </g>
          `;
        })}
      </svg>
    </button>
  `;
}

export const LESSON_DIAGRAMS = {
  '1.1': [
    {
      title: 'The 6 Open Strings (Thickest → Thinnest)',
      subtitle: 'Eddie Ate Dynamite, Good Bye Eddie — click to hear all 6',
      wide: true,
      arpeggiate: true,
      minFret: 0,
      maxFret: 5,
      notes: [
        [0, 0, 'E', 'open'],
        [1, 0, 'A', 'open'],
        [2, 0, 'D', 'open'],
        [3, 0, 'G', 'open'],
        [4, 0, 'B', 'open'],
        [5, 0, 'E', 'open'],
      ],
    },
  ],
  '1.2': [
    {
      title: 'Low E String (Natural Notes 0–12)',
      subtitle: 'Only E→F (0–1) and B→C (7–8) are 1-fret half steps (H); all others skip a fret (W)',
      wide: true,
      arpeggiate: true,
      minFret: 0,
      maxFret: 12,
      notes: [
        [0, 0, 'E', 'open'],
        [0, 1, 'F', 'root'],
        [0, 3, 'G', 'root'],
        [0, 5, 'A', 'root'],
        [0, 7, 'B', 'root'],
        [0, 8, 'C', 'root'],
        [0, 10, 'D', 'root'],
        [0, 12, 'E', 'root'],
      ],
      arrows: [
        { from: [0, 0], to: [0, 1], label: 'H' },
        { from: [0, 7], to: [0, 8], label: 'H' },
      ],
    },
  ],
  '1.3': [
    {
      title: 'A String (Natural Notes 0–12)',
      subtitle: 'Same rule: B→C (2–3) and E→F (7–8) sit right next door (H)',
      wide: true,
      arpeggiate: true,
      minFret: 0,
      maxFret: 12,
      notes: [
        [1, 0, 'A', 'open'],
        [1, 2, 'B', 'root'],
        [1, 3, 'C', 'root'],
        [1, 5, 'D', 'root'],
        [1, 7, 'E', 'root'],
        [1, 8, 'F', 'root'],
        [1, 10, 'G', 'root'],
        [1, 12, 'A', 'root'],
      ],
      arrows: [
        { from: [1, 2], to: [1, 3], label: 'H' },
        { from: [1, 7], to: [1, 8], label: 'H' },
      ],
    },
  ],
  '1.4': [
    {
      title: 'Same Note: A (6:5 = 5:0)',
      subtitle: 'Fret 5 on low E equals open A',
      arpeggiate: true,
      minFret: 0,
      maxFret: 6,
      notes: [
        [0, 5, 'A', 'root'],
        [1, 0, 'A', 'open'],
      ],
      arrows: [{ from: [0, 5], to: [1, 0], label: 'same A' }],
    },
    {
      title: 'Same Note: C (6:8 = 5:3)',
      subtitle: 'Drop 5 frets when moving from string 6 → 5',
      arpeggiate: true,
      minFret: 2,
      maxFret: 9,
      notes: [
        [0, 8, 'C', 'root'],
        [1, 3, 'C', 'chord'],
      ],
      arrows: [{ from: [0, 8], to: [1, 3], label: '−5 frets' }],
    },
    {
      title: 'Same Note: D (6:10 = 5:5)',
      subtitle: 'Same −5 fret rule across strings 6 & 5',
      arpeggiate: true,
      minFret: 4,
      maxFret: 11,
      notes: [
        [0, 10, 'D', 'root'],
        [1, 5, 'D', 'chord'],
      ],
      arrows: [{ from: [0, 10], to: [1, 5], label: '−5 frets' }],
    },
  ],
  '1.5': [
    {
      title: 'Strings 6 → 4 (+2 frets)',
      subtitle: 'G at 6:3 clones to G at 4:5',
      arpeggiate: true,
      minFret: 2,
      maxFret: 6,
      notes: [
        [0, 3, 'G', 'root'],
        [2, 5, 'G', 'accent'],
      ],
      arrows: [{ from: [0, 3], to: [2, 5], label: '+2' }],
    },
    {
      title: 'Strings 5 → 3 (+2 frets)',
      subtitle: 'C at 5:3 clones to C at 3:5',
      arpeggiate: true,
      minFret: 2,
      maxFret: 6,
      notes: [
        [1, 3, 'C', 'root'],
        [3, 5, 'C', 'accent'],
      ],
      arrows: [{ from: [1, 3], to: [3, 5], label: '+2' }],
    },
    {
      title: 'Strings 4 → 2 (+3 · B-shift)',
      subtitle: 'Crossing onto B widens to +3 frets',
      arpeggiate: true,
      minFret: 4,
      maxFret: 9,
      notes: [
        [2, 5, 'G', 'root'],
        [4, 8, 'G', 'accent'],
      ],
      arrows: [{ from: [2, 5], to: [4, 8], label: '+3 (B)' }],
    },
    {
      title: 'Strings 3 → 1 (+3 · B-shift)',
      subtitle: 'Crossing over B also widens to +3',
      arpeggiate: true,
      minFret: 4,
      maxFret: 9,
      notes: [
        [3, 5, 'C', 'root'],
        [5, 8, 'C', 'accent'],
      ],
      arrows: [{ from: [3, 5], to: [5, 8], label: '+3 (B)' }],
    },
  ],
  '1.6': [
    {
      title: 'Pos 1 · Strings 6–5–4',
      subtitle: 'Root G at 6:3 (degrees 1–2–3–4–5–6–7–1)',
      arpeggiate: true,
      labelMode: 'degree',
      minFret: 1,
      maxFret: 6,
      notes: [
        [0, 3], [0, 5],
        [1, 2], [1, 3], [1, 5],
        [2, 2], [2, 4], [2, 5],
      ],
    },
    {
      title: 'Pos 2 · Strings 4–3–2 (B-shift)',
      subtitle: 'Same shape from G at 4:5 (B string shifts +1)',
      arpeggiate: true,
      labelMode: 'degree',
      minFret: 3,
      maxFret: 9,
      notes: [
        [2, 5], [2, 7],
        [3, 4], [3, 5], [3, 7],
        [4, 5], [4, 7], [4, 8],
      ],
    },
    {
      title: 'Pos 3 · Strings 5–4–3',
      subtitle: 'Exact Pos 1 shape cloned to G at 5:10',
      arpeggiate: true,
      labelMode: 'degree',
      minFret: 8,
      maxFret: 13,
      notes: [
        [1, 10], [1, 12],
        [2, 9], [2, 10], [2, 12],
        [3, 9], [3, 11], [3, 12],
      ],
    },
    {
      title: 'Pos 4 · Strings 3–2–1 (B-shift)',
      subtitle: 'Top octave from G at 3:12',
      arpeggiate: true,
      labelMode: 'degree',
      minFret: 11,
      maxFret: 15,
      notes: [
        [3, 12], [3, 14],
        [4, 12], [4, 13], [4, 15],
        [5, 12], [5, 14], [5, 15],
      ],
    },
  ],
  '1.7': [
    {
      title: 'Major Intervals 1–8 from G (6:3)',
      subtitle: 'All 7 scale degrees sit inside one 4-fret box',
      arpeggiate: true,
      labelMode: 'degree',
      minFret: 1,
      maxFret: 6,
      notes: [
        [0, 3, '1', 'root'],
        [0, 5, '2', 'scale'],
        [1, 2, '3', 'chord'],
        [1, 3, '4', 'scale'],
        [1, 5, '5', 'chord'],
        [2, 2, '6', 'scale'],
        [2, 4, '7', 'chord'],
        [2, 5, '8', 'root'],
      ],
    },
    {
      title: 'All 5 Chromatic Gaps (♭2, ♭3, ♭5, ♭6, ♭7)',
      subtitle: '7 major degrees + 5 flat gaps = all 12 notes (♭2 = Phrygian/metal tension)',
      arpeggiate: true,
      labelMode: 'degree',
      minFret: 1,
      maxFret: 5,
      notes: [
        [0, 3, '1', 'root'],
        [0, 4, '♭2', 'accent'],
        [1, 1, '♭3', 'accent'],
        [1, 4, '♭5', 'accent'],
        [2, 1, '♭6', 'accent'],
        [2, 3, '♭7', 'accent'],
      ],
    },
  ],
  '1.8': [
    {
      title: 'Major 3rd (WW → −1 fret)',
      subtitle: 'G–B on strings 6 & 5 (no half step)',
      minFret: 1,
      maxFret: 5,
      notes: [
        [0, 3, 'G', 'root'],
        [1, 2, 'B', 'chord'],
      ],
      arrows: [{ from: [0, 3], to: [1, 2], label: '−1' }],
    },
    {
      title: 'Minor 3rd (WH/HW → −2 frets)',
      subtitle: 'A–C on strings 6 & 5 (contains a half step)',
      minFret: 2,
      maxFret: 6,
      notes: [
        [0, 5, 'A', 'root'],
        [1, 3, 'C', 'accent'],
      ],
      arrows: [{ from: [0, 5], to: [1, 3], label: '−2' }],
    },
    {
      title: 'Major 6th (Same Fret · 3 & 1)',
      subtitle: 'Inverted Minor 3rd: C–A (5/5)',
      minFret: 3,
      maxFret: 7,
      notes: [
        [3, 5, 'C', 'root'],
        [5, 5, 'A', 'chord'],
      ],
      arrows: [{ from: [3, 5], to: [5, 5], label: 'same' }],
    },
    {
      title: 'Minor 6th (−1 Fret · 3 & 1)',
      subtitle: 'Inverted Major 3rd: E–C (9/8)',
      minFret: 7,
      maxFret: 11,
      notes: [
        [3, 9, 'E', 'root'],
        [5, 8, 'C', 'accent'],
      ],
      arrows: [{ from: [3, 9], to: [5, 8], label: '−1' }],
    },
  ],
  '1.9': [
    {
      title: 'Perfect 5th (Power Chord)',
      subtitle: 'G–D: over 1 string, +2 frets',
      minFret: 2,
      maxFret: 6,
      notes: [
        [0, 3, 'G', 'root'],
        [1, 5, 'D', 'chord'],
      ],
      arrows: [{ from: [0, 3], to: [1, 5], label: '+2' }],
    },
    {
      title: 'Perfect 4th (Inverted 5th)',
      subtitle: 'G–C: same fret on adjacent strings',
      minFret: 3,
      maxFret: 7,
      notes: [
        [2, 5, 'G', 'root'],
        [3, 5, 'C', 'scale'],
      ],
      arrows: [{ from: [2, 5], to: [3, 5], label: 'same' }],
    },
    {
      title: '4th Across B String (+1 Shift)',
      subtitle: 'D–G on strings 3 & 2 shifts +1 fret',
      minFret: 6,
      maxFret: 10,
      notes: [
        [3, 7, 'D', 'root'],
        [4, 8, 'G', 'accent'],
      ],
      arrows: [{ from: [3, 7], to: [4, 8], label: '+1 (B)' }],
    },
  ],
  '2.1': [
    {
      title: 'G Major (1–3–5)',
      subtitle: '5–4–3 · Major 3rd + Minor 3rd (bright)',
      minFret: 1,
      maxFret: 6,
      notes: [
        [2, 5, '1', 'root'],
        [3, 4, '3', 'chord'],
        [4, 3, '5', 'chord'],
      ],
    },
    {
      title: 'G Minor (1–♭3–5)',
      subtitle: '5–3–3 · 3rd drops 1 fret (moody)',
      minFret: 1,
      maxFret: 6,
      notes: [
        [2, 5, '1', 'root'],
        [3, 3, '♭3', 'accent'],
        [4, 3, '5', 'chord'],
      ],
    },
    {
      title: 'G Diminished (1–♭3–♭5)',
      subtitle: '5–3–2 · 3rd & 5th both drop 1 fret (tense)',
      minFret: 1,
      maxFret: 6,
      notes: [
        [2, 5, '1', 'root'],
        [3, 3, '♭3', 'accent'],
        [4, 2, '♭5', 'accent'],
      ],
    },
  ],
};

export function LessonDiagrams({
  lesson,
  exercise,
  stepIndex,
  keyPc,
  onPlayNotes,
  onSelectStep,
}) {
  const custom = LESSON_DIAGRAMS[lesson.id];

  if (custom?.length) {
    return html`
      <div class="diagram-grid ${custom.length === 1 && custom[0].wide ? 'single' : ''}">
        ${custom.map(
          (diag, idx) => html`
            <${FretDiagramSvg}
              key=${`${lesson.id}-d-${idx}`}
              diagram=${diag}
              keyPc=${keyPc}
              onPlay=${onPlayNotes}
            />
          `
        )}
      </div>
    `;
  }

  // Auto-generate clickable SVG cards from the current exercise's steps
  const steps = exercise?.steps || [];
  if (!steps.length) return null;

  // If displayMode === 'all', show one combined wide diagram of the full shape
  if (exercise.displayMode === 'all') {
    const combinedNotes = steps.flatMap((st) => st.notes.map(([s, f]) => [s, f]));
    const diag = {
      title: exercise.name,
      subtitle: `${exercise.pattern} · click to hear`,
      notes: combinedNotes,
      labelMode: exercise.defaultLabel === 0 ? 'degree' : 'note',
      arpeggiate: true,
      wide: true,
    };
    return html`
      <div class="diagram-grid single">
        <${FretDiagramSvg}
          diagram=${diag}
          keyPc=${keyPc}
          onPlay=${onPlayNotes}
        />
      </div>
    `;
  }

  return html`
    <div class="diagram-grid">
      ${steps.map((st, idx) => {
        const diag = {
          title: st.label || `Step ${idx + 1}`,
          notes: st.notes.map(([s, f]) => [s, f]),
          labelMode: exercise.defaultLabel === 0 ? 'degree' : 'note',
          arpeggiate: Boolean(st.arpeggiate),
        };
        return html`
          <${FretDiagramSvg}
            key=${`${lesson.id}-${exercise.name}-s-${idx}`}
            diagram=${diag}
            keyPc=${keyPc}
            active=${idx === stepIndex}
            onPlay=${(midis, arp) => {
              onSelectStep?.(idx);
              onPlayNotes?.(midis, arp);
            }}
          />
        `;
      })}
    </div>
  `;
}
