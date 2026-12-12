function createLesson(id, title, ref, mental, blueprint, cue, mastery, exercises) {
  return { id, title, ref, mental, blueprint, cue, mastery, exercises };
}

function createExercise(
  name,
  bpm,
  description,
  degrees,
  tab,
  frets,
  strings = [0, 1, 2, 3, 4, 5],
  options = {}
) {
  return { name, bpm, description, degrees, tab, frets, strings, ...options };
}

export const phases = [
  {
    title: 'Phase 1 · Fretboard GPS',
    goal: 'Strings 6 & 5, octaves, intervals',
    lessons: [
      createLesson(
        '1.1',
        'Meet the Six Open Strings',
        'Your starting point · No theory required',
        [
          'A guitar has six strings. The thickest string makes the lowest sound; the thinnest makes the highest.',
          'Their names, from thickest to thinnest, are E–A–D–G–B–E.',
          'The two E strings share a name, but the thin E sounds two octaves higher.',
        ],
        'THICKEST / LOWEST\nE — A — D — G — B — E\n                    THINNEST / HIGHEST',
        'Click each white circle from top to bottom. Listen before moving on, and say the letter aloud.',
        'Name all six open strings from memory, then name them backward.',
        [
          createExercise(
            'Meet E–A–D–G–B–E',
            60,
            'Click each white open-string circle slowly. Listen, then say its name.',
            'E A D G B E',
            'open strings',
            [],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'all',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 0]], label: 'String 6 · Low E' },
                { notes: [[1, 0]], label: 'String 5 · A' },
                { notes: [[2, 0]], label: 'String 4 · D' },
                { notes: [[3, 0]], label: 'String 3 · G' },
                { notes: [[4, 0]], label: 'String 2 · B' },
                { notes: [[5, 0]], label: 'String 1 · High e' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '1.2',
        'Walk the Low E String',
        'The first road across the neck',
        [
          'The thickest string starts on E. Each fret moves the sound one small step higher.',
          'The natural notes are E–F–G–A–B–C–D–E.',
          'Notice the close pairs: E–F and B–C sit on neighboring frets.',
        ],
        'LOW E STRING\nNote: E  F   G   A   B C   D   E\nFret: 0  1   3   5   7 8  10  12',
        'Use one finger for now. Click each coral note, listen, and say its name before continuing.',
        'Travel from open E to the 12th-fret E without looking at the note labels twice.',
        [
          createExercise(
            'E to E, one note at a time',
            60,
            'Follow the coral circles from left to right on the thickest string.',
            'E F G A B C D E',
            '0-1-3-5-7-8-10-12',
            [1, 3, 5, 7, 8, 10, 12],
            [0],
            {
              displayMode: 'all',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 0]], role: 'root', label: 'E (open)' },
                { notes: [[0, 1]], role: 'root', label: 'F (fret 1 · half step)' },
                { notes: [[0, 3]], role: 'root', label: 'G (fret 3)' },
                { notes: [[0, 5]], role: 'root', label: 'A (fret 5)' },
                { notes: [[0, 7]], role: 'root', label: 'B (fret 7)' },
                { notes: [[0, 8]], role: 'root', label: 'C (fret 8 · half step)' },
                { notes: [[0, 10]], role: 'root', label: 'D (fret 10)' },
                { notes: [[0, 12]], role: 'root', label: 'E (fret 12 · octave)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '1.3',
        'Walk the A String',
        'A second road with the same rule',
        [
          'The next string starts on A, but frets still move one small step at a time.',
          'Its natural notes are A–B–C–D–E–F–G–A.',
          'The close pairs have not changed: B–C and E–F are still neighbors.',
        ],
        'A STRING\nNote: A   B C   D   E F   G   A\nFret: 0   2 3   5   7 8  10  12',
        'Compare this string with the low E string. The spacing rule stays the same even though the starting note changes.',
        'Travel from open A to the 12th-fret A and say every note correctly.',
        [
          createExercise(
            'A to A, one note at a time',
            60,
            'Follow the coral circles from left to right on the A string.',
            'A B C D E F G A',
            '0-2-3-5-7-8-10-12',
            [2, 3, 5, 7, 8, 10, 12],
            [1],
            {
              displayMode: 'all',
              defaultLabel: 1,
              steps: [
                { notes: [[1, 0]], role: 'root', label: 'A (open)' },
                { notes: [[1, 2]], role: 'root', label: 'B (fret 2)' },
                { notes: [[1, 3]], role: 'root', label: 'C (fret 3 · half step)' },
                { notes: [[1, 5]], role: 'root', label: 'D (fret 5)' },
                { notes: [[1, 7]], role: 'root', label: 'E (fret 7)' },
                { notes: [[1, 8]], role: 'root', label: 'F (fret 8 · half step)' },
                { notes: [[1, 10]], role: 'root', label: 'G (fret 10)' },
                { notes: [[1, 12]], role: 'root', label: 'A (fret 12 · octave)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '1.4',
        'Join the Two-String Map',
        'Your first useful fretboard map',
        [
          'You now know two separate roads: low E and A. Together they locate the root of most common guitar shapes.',
          'The same note can appear on both strings at different frets. For example, A is open on the A string and fret 5 on low E.',
          'Use the fret dots at 3, 5, 7, 9, and 12 as visual landmarks—not as notes to memorize by themselves.',
        ],
        'LOW E: E F G A B C D E\nA:     A B C D E F G A\nShared landmarks: A, C, D, E, G',
        'Move slowly between the two strings. Say the note before clicking it; use the sound to check your answer.',
        'Find A, C, D, E, and G once on each of the two thickest strings.',
        [
          createExercise(
            'Find the same note twice',
            60,
            'Find each named note on low E, then on A.',
            'A C D E G',
            'two-string map',
            [0, 3, 5, 7, 8, 10, 12],
            [0, 1],
            {
              displayMode: 'all',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 5]], role: 'root', label: 'A (low E, fret 5)' },
                { notes: [[1, 0]], role: 'root', label: 'A (open A)' },
                { notes: [[0, 8]], role: 'root', label: 'C (low E, fret 8)' },
                { notes: [[1, 3]], role: 'root', label: 'C (A, fret 3)' },
                { notes: [[0, 10]], role: 'root', label: 'D (low E, fret 10)' },
                { notes: [[1, 5]], role: 'root', label: 'D (A, fret 5)' },
                { notes: [[0, 12]], role: 'root', label: 'E (low E, fret 12)' },
                { notes: [[1, 7]], role: 'root', label: 'E (A, fret 7)' },
                { notes: [[0, 3]], role: 'root', label: 'G (low E, fret 3)' },
                { notes: [[1, 10]], role: 'root', label: 'G (A, fret 10)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '1.5',
        'Octave Shapes — Cloning Notes',
        'Ch 2 · Tracking notes with octaves',
        [
          'An octave is the exact same note name, twelve frets higher.',
          '6→4 and 5→3 always move over 2 strings and up 2 frets.',
          'Crossing onto the B string (4→2 and 3→1) widens the shape by 1 fret (+3 frets).',
        ],
        '6 → 4 : over 2 strings, +2 frets\n5 → 3 : over 2 strings, +2 frets\n4 → 2 : over 2 strings, +3 frets  ← B-string shift\n3 → 1 : over 2 strings, +3 frets  ← B-string shift',
        'Rest your index finger lightly across the skipped string so only the two octave notes ring cleanly.',
        'Find G, A, B, and C octaves across all four string pairs without counting frets.',
        [
          createExercise(
            '6 → 4 octaves (+2 frets)',
            72,
            'Move over 2 strings and up 2 frets from the low E string to the D string.',
            'G · A · B · C',
            '6:3/4:5 → 6:5/4:7 → 6:7/4:9 → 6:8/4:10',
            [3, 5, 7, 8, 9, 10],
            [0, 2],
            {
              displayMode: 'step',
              steps: [
                { notes: [[0, 3, '1'], [2, 5, '3']], label: 'G · 6:3 → 4:5 (+2 frets)' },
                { notes: [[0, 5, '1'], [2, 7, '3']], label: 'A · 6:5 → 4:7 (+2 frets)' },
                { notes: [[0, 7, '1'], [2, 9, '3']], label: 'B · 6:7 → 4:9 (+2 frets)' },
                { notes: [[0, 8, '1'], [2, 10, '3']], label: 'C · 6:8 → 4:10 (+2 frets)' },
              ],
            }
          ),
          createExercise(
            '5 → 3 octaves (+2 frets)',
            72,
            'Exact same +2 fret shape from the A string to the G string.',
            'C · D · E · G',
            '5:3/3:5 → 5:5/3:7 → 5:7/3:9 → 5:10/3:12',
            [3, 5, 7, 9, 10, 12],
            [1, 3],
            {
              displayMode: 'step',
              steps: [
                { notes: [[1, 3, '1'], [3, 5, '3']], label: 'C · 5:3 → 3:5 (+2 frets)' },
                { notes: [[1, 5, '1'], [3, 7, '3']], label: 'D · 5:5 → 3:7 (+2 frets)' },
                { notes: [[1, 7, '1'], [3, 9, '3']], label: 'E · 5:7 → 3:9 (+2 frets)' },
                { notes: [[1, 10, '1'], [3, 12, '3']], label: 'G · 5:10 → 3:12 (+2 frets)' },
              ],
            }
          ),
          createExercise(
            '4 → 2 octaves (+3 frets · B-shift)',
            72,
            'Crossing onto the B string stretches the octave shape to +3 frets.',
            'G · A · B · C',
            '4:5/2:8 → 4:7/2:10 → 4:9/2:12 → 4:10/2:13',
            [5, 7, 8, 9, 10, 12, 13],
            [2, 4],
            {
              displayMode: 'step',
              steps: [
                { notes: [[2, 5, '1'], [4, 8, '4']], label: 'G · 4:5 → 2:8 (+3 frets)' },
                { notes: [[2, 7, '1'], [4, 10, '4']], label: 'A · 4:7 → 2:10 (+3 frets)' },
                { notes: [[2, 9, '1'], [4, 12, '4']], label: 'B · 4:9 → 2:12 (+3 frets)' },
                { notes: [[2, 10, '1'], [4, 13, '4']], label: 'C · 4:10 → 2:13 (+3 frets)' },
              ],
            }
          ),
          createExercise(
            '3 → 1 octaves (+3 frets · B-shift)',
            72,
            'Same +3 fret stretch from the G string to the high e string.',
            'C · D · E · G',
            '3:5/1:8 → 3:7/1:10 → 3:9/1:12 → 3:12/1:15',
            [5, 7, 8, 9, 10, 12, 15],
            [3, 5],
            {
              displayMode: 'step',
              steps: [
                { notes: [[3, 5, '1'], [5, 8, '4']], label: 'C · 3:5 → 1:8 (+3 frets)' },
                { notes: [[3, 7, '1'], [5, 10, '4']], label: 'D · 3:7 → 1:10 (+3 frets)' },
                { notes: [[3, 9, '1'], [5, 12, '4']], label: 'E · 3:9 → 1:12 (+3 frets)' },
                { notes: [[3, 12, '1'], [5, 15, '4']], label: 'G · 3:12 → 1:15 (+3 frets)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '1.6',
        '3-String Major Scale & Intervals',
        'Ch 2 · Fig. 2-14 & harmonic intervals',
        [
          'One major-scale octave fits cleanly on just 3 strings (W–W–H–W–W–W–H) and clones across 4 neck positions.',
          'Every interval from the 1st degree has a fixed fretboard shape: 2nd (+2), 3rd (over 1, back 1), 4th (over 1), 5th (over 1, +2), 6th (over 2, back 1), 7th (over 2, +1).',
          'Harmonized 3rds shortcut: if the 3rd spans WW (no half step), go over 1 string & back 1 fret (Major 3rd); if it contains an H (WH or HW), go back 2 frets (Minor 3rd).',
        ],
        'From 1st degree on string 6:\n2nd: +2 frets           5th: over 1, +2 frets\n3rd: over 1, −1 fret    6th: over 2, −1 fret\n4th: over 1, same fret  7th: over 2, +1 fret\n3rds rule: WW → −1 fret (Maj) · WH/HW → −2 frets (Min)',
        'Use one finger per fret (2–4 on string 6, 1–2–4 on string 5, 1–3–4 on string 4) so the 3-string shape locks into muscle memory.',
        'Play G major on 3 strings in all 4 positions, then walk harmonized 3rds up strings 6 & 5.',
        [
          createExercise(
            '3-string G major (Fig. 2-14, Pos. 1)',
            76,
            'Play one clean octave of G major on strings 6–5–4 using just 8 notes (degrees 1–2–3–4–5–6–7–1).',
            '1 2 3 4 5 6 7 1',
            '6:3-5 · 5:2-3-5 · 4:2-4-5',
            [2, 3, 4, 5],
            [0, 1, 2],
            {
              displayMode: 'all',
              defaultLabel: 0,
              steps: [
                { notes: [[0, 3, '2']], label: '1 · G (6:3) — root' },
                { notes: [[0, 5, '4']], label: '2 · A (6:5) — W' },
                { notes: [[1, 2, '1']], label: '3 · B (5:2) — W' },
                { notes: [[1, 3, '2']], label: '4 · C (5:3) — H' },
                { notes: [[1, 5, '4']], label: '5 · D (5:5) — W' },
                { notes: [[2, 2, '1']], label: '6 · E (4:2) — W' },
                { notes: [[2, 4, '3']], label: '7 · F♯ (4:4) — W' },
                { notes: [[2, 5, '4']], label: '1 · G (4:5) — H (octave)' },
              ],
            }
          ),
          createExercise(
            'G major in 4 positions (Fig. 2-14)',
            64,
            'Click each position to see the exact 3-string octave shape cloned across the neck (watch the B-string +1 fret shift in Pos. 2 & 4).',
            'Pos 1 · Pos 2 · Pos 3 · Pos 4',
            '6-5-4 · 4-3-2 · 5-4-3 · 3-2-1',
            [2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                {
                  notes: [
                    [0, 3, '2'], [0, 5, '4'],
                    [1, 2, '1'], [1, 3, '2'], [1, 5, '4'],
                    [2, 2, '1'], [2, 4, '3'], [2, 5, '4'],
                  ],
                  label: 'Pos 1 (6–5–4 · fret 3)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [2, 5, '2'], [2, 7, '4'],
                    [3, 4, '1'], [3, 5, '2'], [3, 7, '4'],
                    [4, 5, '1'], [4, 7, '3'], [4, 8, '4'],
                  ],
                  label: 'Pos 2 (4–3–2 · fret 5 · B-shift)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [1, 10, '2'], [1, 12, '4'],
                    [2, 9, '1'], [2, 10, '2'], [2, 12, '4'],
                    [3, 9, '1'], [3, 11, '3'], [3, 12, '4'],
                  ],
                  label: 'Pos 3 (5–4–3 · fret 10)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [3, 12, '1'], [3, 14, '3'],
                    [4, 12, '1'], [4, 13, '2'], [4, 15, '4'],
                    [5, 12, '1'], [5, 14, '3'], [5, 15, '4'],
                  ],
                  label: 'Pos 4 (3–2–1 · fret 12 · B-shift)',
                  arpeggiate: true,
                },
              ],
            }
          ),
          createExercise(
            'Intervals from the root (2nd–8th)',
            68,
            'See and hear each major-scale interval measured directly from G (string 6, fret 3).',
            '2nd · 3rd · 4th · 5th · 6th · 7th · 8th',
            '6:3 + each degree',
            [2, 3, 4, 5],
            [0, 1, 2],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[0, 3, '2'], [0, 5, '4']], label: '2nd (G–A) · +2 frets' },
                { notes: [[0, 3, '2'], [1, 2, '1']], label: '3rd (G–B) · over 1, −1 fret' },
                { notes: [[0, 3, '2'], [1, 3, '2']], label: '4th (G–C) · over 1, same fret' },
                { notes: [[0, 3, '2'], [1, 5, '4']], label: '5th (G–D) · over 1, +2 frets' },
                { notes: [[0, 3, '2'], [2, 2, '1']], label: '6th (G–E) · over 2, −1 fret' },
                { notes: [[0, 3, '2'], [2, 4, '3']], label: '7th (G–F♯) · over 2, +1 fret' },
                { notes: [[0, 3, '2'], [2, 5, '4']], label: '8th (G–G) · over 2, +2 frets' },
              ],
            }
          ),
          createExercise(
            'Harmonized 3rds (strings 6 & 5)',
            74,
            'Walk 3rds up the G major scale: WW = back 1 fret (Major 3rd); WH or HW = back 2 frets (Minor 3rd).',
            'Maj · min · min · Maj · Maj · min · min · Maj',
            '3/2 · 5/3 · 7/5 · 8/7 · 10/9 · 12/10 · 14/12 · 15/14',
            [2, 3, 5, 7, 8, 9, 10, 12, 14, 15],
            [0, 1],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 3, '2'], [1, 2, '1']], label: '3/2 · G–B (WW → Maj 3rd · −1)' },
                { notes: [[0, 5, '3'], [1, 3, '1']], label: '5/3 · A–C (WH → min 3rd · −2)' },
                { notes: [[0, 7, '3'], [1, 5, '1']], label: '7/5 · B–D (HW → min 3rd · −2)' },
                { notes: [[0, 8, '2'], [1, 7, '1']], label: '8/7 · C–E (WW → Maj 3rd · −1)' },
                { notes: [[0, 10, '2'], [1, 9, '1']], label: '10/9 · D–F♯ (WW → Maj 3rd · −1)' },
                { notes: [[0, 12, '3'], [1, 10, '1']], label: '12/10 · E–G (WH → min 3rd · −2)' },
                { notes: [[0, 14, '3'], [1, 12, '1']], label: '14/12 · F♯–A (HW → min 3rd · −2)' },
                { notes: [[0, 15, '2'], [1, 14, '1']], label: '15/14 · G–B (WW → Maj 3rd · −1)' },
              ],
            }
          ),
        ]
      ),
    ],
  },
  {
    title: 'Phase 2 · Chords from the Ground Up',
    goal: 'Triads, CAGED, lush extensions',
    lessons: [
      createLesson(
        '2.1',
        'The 7 Diatonic Triads',
        'Ch 3 · Harmonizing the major scale',
        [
          'Stack two 3rds from each scale note (1–3–5) to build all 7 chords of a key.',
          'Every major key yields the exact same formula: I IV V major · ii iii vi minor · vii° diminished.',
          'Three-string triads stay crystal clear above bass and keys.',
        ],
        'G major family (strings 4–3–2)\nI   ii  iii IV  V   vi  vii°\nG   Am  Bm  C   D   Em  F♯°',
        'Mute strings 6, 5, and 1 lightly so only the three triad notes speak.',
        'Play all seven G-major triads ascending on strings 4–3–2 while naming each Roman numeral.',
        [
          createExercise(
            'G-major triad ladder (strings 4–3–2)',
            72,
            'Climb all seven chords of G major using compact 3-string root-position triads.',
            'I · ii · iii · IV · V · vi · vii°',
            '5-4-3 · 7-5-5 · 9-7-7 · 10-9-8 · 12-11-10 · 14-12-12 · 4-2-1',
            [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 14],
            [2, 3, 4],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 5, '3'], [3, 4, '2'], [4, 3, '1']], label: 'I · G major (5–4–3)' },
                { notes: [[2, 7, '3'], [3, 5, '1'], [4, 5, '1']], label: 'ii · Am (7–5–5)' },
                { notes: [[2, 9, '3'], [3, 7, '1'], [4, 7, '1']], label: 'iii · Bm (9–7–7)' },
                { notes: [[2, 10, '3'], [3, 9, '2'], [4, 8, '1']], label: 'IV · C major (10–9–8)' },
                { notes: [[2, 12, '3'], [3, 11, '2'], [4, 10, '1']], label: 'V · D major (12–11–10)' },
                { notes: [[2, 14, '3'], [3, 12, '1'], [4, 12, '1']], label: 'vi · Em (14–12–12)' },
                { notes: [[2, 4, '3'], [3, 2, '2'], [4, 1, '1']], label: 'vii° · F♯dim (4–2–1)' },
              ],
            }
          ),
          createExercise(
            'Top-string triads (strings 3–2–1)',
            76,
            'Bright upper-structure triads on the top three strings—great for cutting over piano or bass.',
            'G · Am · Bm · C · D · Em',
            '4-3-3 · 5-5-5 · 7-7-7 · 9-8-8 · 11-10-10 · 12-12-12',
            [3, 4, 5, 7, 8, 9, 10, 11, 12],
            [3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[3, 4, '2'], [4, 3, '1'], [5, 3, '1']], label: 'I · G (4–3–3)' },
                { notes: [[3, 5, '1'], [4, 5, '1'], [5, 5, '1']], label: 'ii · Am (5–5–5)' },
                { notes: [[3, 7, '1'], [4, 7, '1'], [5, 7, '1']], label: 'iii · Bm (7–7–7)' },
                { notes: [[3, 9, '2'], [4, 8, '1'], [5, 8, '1']], label: 'IV · C (9–8–8)' },
                { notes: [[3, 11, '2'], [4, 10, '1'], [5, 10, '1']], label: 'V · D (11–10–10)' },
                { notes: [[3, 12, '1'], [4, 12, '1'], [5, 12, '1']], label: 'vi · Em (12–12–12)' },
              ],
            }
          ),
          createExercise(
            'I–vi–IV–V song progression',
            78,
            'Play the classic G–Em–C–D progression using close triads on strings 4–3–2.',
            'I · vi · IV · V',
            'G → Em → C → D',
            [3, 4, 5, 8, 9, 10, 11, 12, 14],
            [2, 3, 4],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 5, '3'], [3, 4, '2'], [4, 3, '1']], label: 'I · G (5–4–3)' },
                { notes: [[2, 2, '1'], [3, 4, '3'], [4, 5, '4']], label: 'vi · Em (2–4–5)' },
                { notes: [[2, 5, '2'], [3, 5, '3'], [4, 5, '4']], label: 'IV · C (5–5–5)' },
                { notes: [[2, 7, '2'], [3, 7, '3'], [4, 7, '4']], label: 'V · D (7–7–7)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '2.2',
        'CAGED I — Five Major Forms',
        'Ch 4 · Major CAGED forms',
        [
          'The five open chord shapes (C–A–G–E–D) tile the entire neck in C-A-G-E-D order.',
          'Each form shares at least one root note with the next form up the neck.',
          'Partial 3- and 4-string CAGED grips give the same sound without full-barre hand fatigue.',
        ],
        'One C major, five zones:\nC form (0–3) → A form (3–5) → G form (5–8)\n→ E form (8–10) → D form (10–13)',
        'Roll the index finger slightly toward the nut and let arm weight do the work instead of squeezing with your thumb.',
        'Play C major in all five CAGED zones and name each form before strumming.',
        [
          createExercise(
            'One C major, five CAGED forms',
            68,
            'Step through all five CAGED shapes for the exact same C major chord up the neck.',
            'C · A · G · E · D forms',
            '0-3 → 3-5 → 5-8 → 8-10 → 10-13',
            [0, 1, 2, 3, 5, 7, 8, 9, 10, 12, 13],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                {
                  notes: [[1, 3, '3'], [2, 2, '2'], [3, 0, '0'], [4, 1, '1'], [5, 0, '0']],
                  label: 'C form (frets 0–3)',
                },
                {
                  notes: [[1, 3, '1'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3'], [5, 3, '1']],
                  label: 'A form (frets 3–5)',
                },
                {
                  notes: [[0, 8, '4'], [1, 7, '3'], [2, 5, '1'], [3, 5, '1'], [4, 5, '1'], [5, 8, '4']],
                  label: 'G form (frets 5–8)',
                },
                {
                  notes: [[0, 8, '1'], [1, 10, '3'], [2, 10, '4'], [3, 9, '2'], [4, 8, '1'], [5, 8, '1']],
                  label: 'E form (frets 8–10)',
                },
                {
                  notes: [[2, 10, '1'], [3, 12, '2'], [4, 13, '4'], [5, 12, '3']],
                  label: 'D form (frets 10–13)',
                },
              ],
            }
          ),
          createExercise(
            'Partial CAGED (top 4 strings)',
            76,
            'Play the comfortable top-4-string slices of C, A, E, and D forms—no full 6-string barre needed.',
            'C · A · E · D slices',
            'strings 4–3–2–1',
            [0, 1, 2, 3, 5, 8, 9, 10, 12, 13],
            [2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[2, 2, '2'], [3, 0, '0'], [4, 1, '1'], [5, 0, '0']], label: 'C slice (0–2)' },
                { notes: [[2, 5, '3'], [3, 5, '3'], [4, 5, '3'], [5, 3, '1']], label: 'A slice (3–5)' },
                { notes: [[2, 10, '3'], [3, 9, '2'], [4, 8, '1'], [5, 8, '1']], label: 'E slice (8–10)' },
                { notes: [[2, 10, '1'], [3, 12, '2'], [4, 13, '4'], [5, 12, '3']], label: 'D slice (10–13)' },
              ],
            }
          ),
          createExercise(
            'G–C–D in one zone (frets 3–5)',
            82,
            'Combine E-form G and A-form C & D so your hand barely moves across I–IV–V.',
            'G (E-form) · C (A-form) · D (A-form)',
            '3 → 3 → 5',
            [3, 4, 5, 7],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 3, '1'], [1, 5, '3'], [2, 5, '4'], [3, 4, '2'], [4, 3, '1']], label: 'G · E form (fret 3)' },
                { notes: [[1, 3, '1'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'C · A form (fret 3)' },
                { notes: [[1, 5, '1'], [2, 7, '3'], [3, 7, '3'], [4, 7, '3']], label: 'D · A form (fret 5)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '2.3',
        'CAGED II — Minor Forms & Double-Stops',
        'Ch 4 · Minor CAGED forms',
        [
          'Lower any major chord’s 3rd by one fret (3 → ♭3) to turn it minor.',
          'Em, Am, and Dm are the three everyday minor workhorse shapes.',
          'Minor CAGED shapes sit right on top of the minor pentatonic boxes you solo with.',
        ],
        'Am across the neck:\nAm form (open) → Em form (fret 5)\n→ Dm form (fret 7) → Am form (fret 12)',
        'After a chord hit, relax left-hand finger pressure without lifting off the strings for a crisp R&B staccato.',
        'Switch between major and minor by moving one finger, then play Am in 3 zones.',
        [
          createExercise(
            'Major → minor (1-fret 3rd drop)',
            68,
            'Watch the single major 3rd drop one fret to become minor in both E-form (A→Am) and A-form (D→Dm).',
            'A → Am · D → Dm',
            '3 → ♭3',
            [5, 6, 7],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[0, 5, '1'], [1, 7, '3'], [2, 7, '4'], [3, 6, '2'], [4, 5, '1'], [5, 5, '1']], label: 'A major (3rd on G:6)' },
                { notes: [[0, 5, '1'], [1, 7, '3'], [2, 7, '4'], [3, 5, '1'], [4, 5, '1'], [5, 5, '1']], label: 'A minor (♭3 on G:5 · −1 fret)' },
                { notes: [[1, 5, '1'], [2, 7, '2'], [3, 7, '3'], [4, 7, '4'], [5, 5, '1']], label: 'D major (3rd on B:7)' },
                { notes: [[1, 5, '1'], [2, 7, '3'], [3, 7, '4'], [4, 6, '2'], [5, 5, '1']], label: 'D minor (♭3 on B:6 · −1 fret)' },
              ],
            }
          ),
          createExercise(
            'Am across the neck (workhorse shapes)',
            70,
            'Play the same A minor chord using open Am, fret-5 Em, fret-7 Dm, and fret-12 Am forms.',
            'Am · Em · Dm · Am(12)',
            '0 → 5 → 7 → 12',
            [0, 1, 2, 5, 7, 8, 9, 10, 12, 13, 14],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[1, 0, '0'], [2, 2, '2'], [3, 2, '3'], [4, 1, '1'], [5, 0, '0']], label: 'Am form (open)' },
                { notes: [[0, 5, '1'], [1, 7, '3'], [2, 7, '4'], [3, 5, '1'], [4, 5, '1'], [5, 5, '1']], label: 'Em form (fret 5)' },
                { notes: [[2, 7, '1'], [3, 9, '3'], [4, 10, '4'], [5, 8, '2']], label: 'Dm form (fret 7)' },
                { notes: [[1, 12, '1'], [2, 14, '3'], [3, 14, '4'], [4, 13, '2'], [5, 12, '1']], label: 'Am form (fret 12)' },
              ],
            }
          ),
          createExercise(
            'Hendrix / R&B double-stop fills',
            76,
            'Barre strings 4–3–2 at fret 5 (Am) and hammer fret 7 on D, then fret 7 on G for classic neo-soul fills.',
            'Am · 4:5h7 · 3:5h7 · Am',
            '5-5-5 → 7-5-5 → 5-7-5 → 5-5-5',
            [5, 7],
            [2, 3, 4],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[2, 5, '1'], [3, 5, '1'], [4, 5, '1']], label: 'Am7 base (5–5–5)' },
                { notes: [[2, 7, '3'], [3, 5, '1'], [4, 5, '1']], label: 'Hammer 4:7 (A root)' },
                { notes: [[2, 5, '1'], [3, 7, '3'], [4, 5, '1']], label: 'Hammer 3:7 (D · 11th color)' },
                { notes: [[2, 5, '1'], [3, 5, '1'], [4, 5, '1']], label: 'Resolve to Am7 (5–5–5)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '2.4',
        'Lush Chords — 7ths, 9ths & Sus',
        'Ch 5 · Extensions and chord color',
        [
          'Adding the 7th turns plain triads into dreamy maj7, warm m7, and tension-filled dominant 7/9 chords.',
          'Sus2 and sus4 temporarily replace the 3rd with 2 or 4, creating melody inside a single chord.',
          'Pluck the bass note with your thumb and upper notes with your fingers for an R&B piano attack.',
        ],
        'Gmaj7  3-x-4-4-3-x\nAm7    5-x-5-5-5-x\nCmaj7  x-3-5-4-5-x\nD9     x-5-4-5-5-5',
        'Use thumb for the lowest string and index/middle/ring for the upper strings—pluck them together smoothly.',
        'Play the four R&B 7th/9th shapes and the Dsus2→D→Dsus4 move cleanly without string buzz.',
        [
          createExercise(
            'Four essential R&B 7th & 9th grips',
            70,
            'Learn the four core neo-soul voicings: Gmaj7, Am7, Cmaj7, and D9.',
            'Gmaj7 · Am7 · Cmaj7 · D9',
            '3-x-4-4-3 · 5-x-5-5-5 · x-3-5-4-5 · x-5-4-5-5-5',
            [3, 4, 5],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 3, '1'], [2, 4, '3'], [3, 4, '4'], [4, 3, '2']], label: 'Gmaj7 (3–x–4–4–3–x)' },
                { notes: [[0, 5, '2'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'Am7 (5–x–5–5–5–x)' },
                { notes: [[1, 3, '1'], [2, 5, '3'], [3, 4, '2'], [4, 5, '4']], label: 'Cmaj7 (x–3–5–4–5–x)' },
                { notes: [[1, 5, '2'], [2, 4, '1'], [3, 5, '3'], [4, 5, '3'], [5, 5, '3']], label: 'D9 (x–5–4–5–5–5)' },
              ],
            }
          ),
          createExercise(
            'Sus2 → Major → Sus4 (D chord)',
            78,
            'Keep the D shape anchored and move only the top string (0 → 2 → 3 → 2) to hear sus2 and sus4.',
            'Dsus2 · D · Dsus4 · D',
            '1st string: 0 → 2 → 3 → 2',
            [0, 2, 3],
            [2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 0, '0'], [3, 2, '1'], [4, 3, '3'], [5, 0, '0']], label: 'Dsus2 (open e = 2nd)' },
                { notes: [[2, 0, '0'], [3, 2, '1'], [4, 3, '3'], [5, 2, '2']], label: 'D major (fret 2 = 3rd)' },
                { notes: [[2, 0, '0'], [3, 2, '1'], [4, 3, '3'], [5, 3, '4']], label: 'Dsus4 (fret 3 = 4th)' },
                { notes: [[2, 0, '0'], [3, 2, '1'], [4, 3, '3'], [5, 2, '2']], label: 'D major (resolve)' },
              ],
            }
          ),
          createExercise(
            'R&B turnaround (I∆–iii7–vi7–ii7–V9)',
            74,
            'Connect five lush R&B chords in G major: Gmaj7 → Bm7 → Em7 → Am7 → D9.',
            'Gmaj7 · Bm7 · Em7 · Am7 · D9',
            '3 → 7 → 7 → 5 → 5',
            [3, 4, 5, 7, 8, 9],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 3, '1'], [2, 4, '3'], [3, 4, '4'], [4, 3, '2']], label: 'I∆ · Gmaj7' },
                { notes: [[0, 7, '2'], [2, 7, '3'], [3, 7, '3'], [4, 7, '3']], label: 'iii7 · Bm7' },
                { notes: [[1, 7, '1'], [2, 9, '3'], [3, 7, '1'], [4, 8, '2']], label: 'vi7 · Em7' },
                { notes: [[0, 5, '2'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'ii7 · Am7' },
                { notes: [[1, 5, '2'], [2, 4, '1'], [3, 5, '3'], [4, 5, '3'], [5, 5, '3']], label: 'V9 · D9' },
              ],
            }
          ),
        ]
      ),
    ],
  },
  {
    title: 'Phase 3 · Keys, Numbers & Voice Leading',
    goal: 'Transpose, hear modes, connect chords',
    lessons: [
      createLesson(
        '3.1',
        'Nashville Numbers & Transposition',
        'Ch 6 · Progressions by numbers',
        [
          'Songs keep the exact same number pattern (I–IV–V–vi) even when you change keys.',
          'With I on string 6, IV sits directly below it on string 5, V is two frets higher, and vi is four frets higher.',
          'Use the Key selector above the fretboard to slide any progression into a singer’s range.',
        ],
        'I root: string 6, fret X\nIV:     string 5, fret X\nV:      string 5, fret X+2\nvi:     string 5, fret X+4',
        'Notice the L-shaped box formed by I, IV, V, and vi—memorize the shape once and you can play it in all 12 keys.',
        'Play I–IV–V–vi in G, then shift the Key up to A and C without losing the pattern.',
        [
          createExercise(
            'I–IV–V–vi number compass (G major)',
            76,
            'See how I (G), IV (C), V (D), and vi (Em) lock into one tight 4-fret box—try changing the Key above.',
            'I (G) · IV (C) · V (D) · vi (Em)',
            '6:3 → 5:3 → 5:5 → 5:7',
            [3, 4, 5, 7, 8, 9],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              transposable: true,
              steps: [
                { notes: [[0, 3, '1'], [1, 5, '3'], [2, 5, '4'], [3, 4, '2'], [4, 3, '1']], label: 'I · G major (6:3)' },
                { notes: [[1, 3, '1'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'IV · C major (5:3 · same fret)' },
                { notes: [[1, 5, '1'], [2, 7, '3'], [3, 7, '3'], [4, 7, '3']], label: 'V · D major (5:5 · +2 frets)' },
                { notes: [[1, 7, '1'], [2, 9, '3'], [3, 9, '4'], [4, 8, '2']], label: 'vi · Em (5:7 · +4 frets)' },
              ],
            }
          ),
          createExercise(
            'Pop loop: I–V–vi–IV',
            82,
            'The most common progression in pop and R&B, built from the exact same four shapes.',
            'I · V · vi · IV',
            'G → D → Em → C',
            [3, 4, 5, 7, 8, 9],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              transposable: true,
              steps: [
                { notes: [[0, 3, '1'], [1, 5, '3'], [2, 5, '4'], [3, 4, '2'], [4, 3, '1']], label: 'I · G' },
                { notes: [[1, 5, '1'], [2, 7, '3'], [3, 7, '3'], [4, 7, '3']], label: 'V · D' },
                { notes: [[1, 7, '1'], [2, 9, '3'], [3, 9, '4'], [4, 8, '2']], label: 'vi · Em' },
                { notes: [[1, 3, '1'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'IV · C' },
              ],
            }
          ),
          createExercise(
            'R&B turnaround: ii7–V9–I∆–vi7',
            74,
            'Smooth jazz/R&B cadence in G major (Am7 → D9 → Gmaj7 → Em7). Try transposing with − st / + st.',
            'ii7 · V9 · I∆ · vi7',
            'Am7 → D9 → Gmaj7 → Em7',
            [3, 4, 5, 7, 8, 9],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              transposable: true,
              steps: [
                { notes: [[0, 5, '2'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'ii7 · Am7' },
                { notes: [[1, 5, '2'], [2, 4, '1'], [3, 5, '3'], [4, 5, '3'], [5, 5, '3']], label: 'V9 · D9' },
                { notes: [[0, 3, '1'], [2, 4, '3'], [3, 4, '4'], [4, 3, '2']], label: 'I∆ · Gmaj7' },
                { notes: [[1, 7, '1'], [2, 9, '3'], [3, 7, '1'], [4, 8, '2']], label: 'vi7 · Em7' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '3.2',
        'Tonics, Relative Minor & Modes',
        'Ch 7 · Tonics, keys, and modes',
        [
          'Modes share the exact same scale notes—changing the home chord changes the mood.',
          'Relative minor always sits 3 frets below its major root (G ↔ Em, C ↔ Am).',
          'Dorian adds a bright major 6 (F♯ in A Dorian); Mixolydian adds a bluesy ♭7 (G in A Mixolydian).',
        ],
        'Relative minor: Major root − 3 frets\nA Ionian:     A∆ — D∆\nA Dorian:     Am7 — D9  (target F♯ = maj 6)\nA Mixolydian: A7 — G — D (target G = ♭7)',
        'Listen to how the single color note (F♯ in Dorian, G in Mixolydian) instantly changes the emotional color.',
        'Hear the difference between Ionian, Dorian, and Mixolydian from a two-chord vamp.',
        [
          createExercise(
            'Relative major ↔ minor (3 frets down)',
            70,
            'See how C major (6:8) and A minor (6:5) sit exactly 3 frets apart and share the same notes.',
            'C ↔ Am · G ↔ Em',
            '6:8 ↔ 6:5 · 6:3 ↔ 6:0',
            [0, 2, 3, 5, 7, 8, 9, 10],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 8, '1'], [1, 10, '3'], [2, 10, '4'], [3, 9, '2'], [4, 8, '1']], label: 'C major (6:8)' },
                { notes: [[0, 5, '1'], [1, 7, '3'], [2, 7, '4'], [3, 5, '1'], [4, 5, '1']], label: 'A minor (6:5 · −3 frets)' },
                { notes: [[0, 3, '1'], [1, 5, '3'], [2, 5, '4'], [3, 4, '2'], [4, 3, '1']], label: 'G major (6:3)' },
                { notes: [[0, 0, '0'], [1, 2, '2'], [2, 2, '3'], [3, 0, '0'], [4, 0, '0']], label: 'E minor (6:0 · −3 frets)' },
              ],
            }
          ),
          createExercise(
            'A Dorian vamp (Am7 ↔ D9)',
            82,
            'Classic Santana / Neo-Soul Dorian groove: listen for the bright F♯ (major 6th) inside D9.',
            'i7 · IV9',
            'Am7 → D9',
            [4, 5],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[0, 5, '2'], [2, 5, '3'], [3, 5, '3'], [4, 5, '3']], label: 'i7 · Am7 (home minor)' },
                { notes: [[1, 5, '2'], [2, 4, '1'], [3, 5, '3'], [4, 5, '3'], [5, 5, '3']], label: 'IV9 · D9 (F♯ on D:4 = Dorian 6!)' },
              ],
            }
          ),
          createExercise(
            'A Mixolydian (A7 → G → D)',
            82,
            'Bright rock/funk mode built on a dominant 7 chord and a ♭VII chord (G) two frets below A.',
            'I7 · ♭VII · IV',
            'A7 → G → D',
            [3, 4, 5, 6, 7],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              steps: [
                { notes: [[0, 5, '1'], [1, 7, '3'], [2, 5, '1'], [3, 6, '2'], [4, 5, '1']], label: 'I7 · A7 (G on D:5 = ♭7)' },
                { notes: [[0, 3, '1'], [1, 5, '3'], [2, 5, '4'], [3, 4, '2'], [4, 3, '1']], label: '♭VII · G major (−2 frets)' },
                { notes: [[1, 5, '1'], [2, 7, '3'], [3, 7, '3'], [4, 7, '3']], label: 'IV · D major' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '3.3',
        'Borrowed Chords & Passing Motion',
        'Ch 8–10 · Secondary dominants & color chords',
        [
          'A secondary dominant turns a minor chord into a dominant 7 to pull strongly into the next chord (E7 → Am).',
          'Borrowing iv minor (Cm in G major) or ♭VI (A♭maj7 in C major, like Meet Me in Amsterdam) adds bittersweet R&B nostalgia.',
          'A diminished-7 chord bridges two chords a whole step apart with smooth 1-fret chromatic motion.',
        ],
        'Secondary dominant: C → E7 → Am\nHeartbreak minor iv: G → B7 → C → Cm → G\nRINI climax (key C): Cmaj7 → Fmaj9 → Am9 → A♭maj7',
        'Keep your fingers close to the strings so you hear the single inner note sliding down by one fret.',
        'Play G–B7–C–Cm–G and the Meet Me in Amsterdam A♭maj7 borrowed chord smoothly.',
        [
          createExercise(
            'Heartbreak borrowed iv (G → B7 → C → Cm)',
            70,
            'Hear B7 pull into C, then watch the E drop one fret to E♭ (C → Cm) before resolving home to G.',
            'I · III7 · IV · iv · I',
            'G → B7 → C → Cm → G',
            [3, 4, 5, 7, 8, 9, 10],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[0, 3, '1'], [1, 5, '3'], [2, 5, '4'], [3, 4, '2'], [4, 3, '1']], label: 'I · G major' },
                { notes: [[0, 7, '1'], [1, 9, '3'], [2, 7, '1'], [3, 8, '2'], [4, 7, '1']], label: 'III7 · B7 (secondary pull)' },
                { notes: [[0, 8, '1'], [1, 10, '3'], [2, 10, '4'], [3, 9, '2'], [4, 8, '1']], label: 'IV · C major (E on G:9)' },
                { notes: [[0, 8, '1'], [1, 10, '3'], [2, 10, '4'], [3, 8, '1'], [4, 8, '1']], label: 'iv · C minor (E♭ on G:8 · −1 fret)' },
              ],
            }
          ),
          createExercise(
            'Diminished walk-up (C∆ → C♯°7 → Dm7 → Em7)',
            74,
            'Classic R&B/gospel passing move: insert a diminished-7 chord on the fret right between C and Dm7.',
            'I∆ · ♯I°7 · ii7 · iii7',
            '3 → 4 → 5 → 7',
            [3, 4, 5, 6, 7, 8, 9],
            [1, 2, 3, 4],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[1, 3, '1'], [2, 5, '3'], [3, 4, '2'], [4, 5, '4']], label: 'I∆ · Cmaj7 (5:3)' },
                { notes: [[1, 4, '2'], [2, 5, '3'], [3, 3, '1'], [4, 5, '4']], label: '♯I°7 · C♯dim7 (5:4 · chromatic bridge)' },
                { notes: [[1, 5, '1'], [2, 7, '3'], [3, 5, '1'], [4, 6, '2']], label: 'ii7 · Dm7 (5:5)' },
                { notes: [[1, 7, '1'], [2, 9, '3'], [3, 7, '1'], [4, 8, '2']], label: 'iii7 · Em7 (5:7)' },
              ],
            }
          ),
          createExercise(
            'R&B borrowed ♭VI (Meet Me in Amsterdam)',
            68,
            'The exact climax progression from RINI’s Meet Me in Amsterdam: Cmaj7 → Fmaj9 → Am9 → borrowed A♭maj7.',
            'I∆ · IV9 · vi9 · ♭VI∆',
            'Cmaj7 → Fmaj9 → Am9 → A♭maj7',
            [0, 5, 7, 8, 9, 10, 11, 12, 13],
            [1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 5, '2'], [3, 5, '3'], [4, 0, '0'], [5, 0, '0']], label: 'I∆ · Cmaj7 (open B & e shimmer)' },
                { notes: [[1, 8, '2'], [2, 7, '1'], [3, 9, '4'], [4, 8, '3']], label: 'IV9 · Fmaj9' },
                { notes: [[1, 12, '2'], [2, 10, '1'], [3, 12, '3'], [4, 12, '4']], label: 'vi9 · Am9' },
                { notes: [[1, 11, '1'], [2, 13, '3'], [3, 12, '2'], [4, 13, '4']], label: '♭VI∆ · A♭maj7 (borrowed from C minor)' },
              ],
            }
          ),
        ]
      ),
    ],
  },
  {
    title: 'Phase 4 · Scales That Sing',
    goal: 'Connect boxes, target tones, phrase',
    lessons: [
      createLesson(
        '4.1',
        'Pentatonic Patterns & Diagonal Highway',
        'Ch 11 · Pentatonic riffs and solos',
        [
          'Pentatonic removes the 2 tensest notes from the major/minor scale, leaving 5 zero-clash solo notes.',
          'A minor pentatonic (A–C–D–E–G) is identical to C major pentatonic—works over every C–F R&B loop.',
          'Sliding diagonally across frets 3 → 10 breaks you out of stiff up-and-down box playing.',
        ],
        'A minor / C major Box 1 (frets 5–8):\n6: 5—8 · 5: 5—7 · 4: 5—7\n3: 5—7 · 2: 5—8 · 1: 5—8',
        'Leave space between short 3-to-5-note phrases—breath and slides make pentatonic lines sound vocal.',
        'Play Box 1 cleanly, then glide from fret 3 to fret 10 using the Diagonal Soul Highway.',
        [
          createExercise(
            'A minor / C major Box 1 (frets 5–8)',
            84,
            'The #1 guitar solo pattern: two notes per string across frets 5–8 (A–C–D–E–G).',
            '1 ♭3 4 5 ♭7',
            '5-8 · 5-7 · 5-7 · 5-7 · 5-8 · 5-8',
            [5, 7, 8],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'all',
              defaultLabel: 0,
              transposable: true,
              steps: [
                { notes: [[0, 5, '1']], label: 'A (1)' },
                { notes: [[0, 8, '4']], label: 'C (♭3)' },
                { notes: [[1, 5, '1']], label: 'D (4)' },
                { notes: [[1, 7, '3']], label: 'E (5)' },
                { notes: [[2, 5, '1']], label: 'G (♭7)' },
                { notes: [[2, 7, '3']], label: 'A (1)' },
                { notes: [[3, 5, '1']], label: 'C (♭3)' },
                { notes: [[3, 7, '3']], label: 'D (4)' },
                { notes: [[4, 5, '1']], label: 'E (5)' },
                { notes: [[4, 8, '4']], label: 'G (♭7)' },
                { notes: [[5, 5, '1']], label: 'A (1)' },
                { notes: [[5, 8, '4']], label: 'C (♭3)' },
              ],
            }
          ),
          createExercise(
            'Diagonal R&B soul highway (frets 3 → 10)',
            80,
            'Slide smoothly across three boxes in one diagonal sweep—super natural for R&B solos.',
            'G → A → C → D → E → G → A → C',
            '6:3-5 · 5:3-5/7 · 4:5-7 · 3:5-7/9 · 2:8-10 · 1:8-10',
            [3, 5, 7, 8, 9, 10],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'all',
              defaultLabel: 1,
              transposable: true,
              steps: [
                { notes: [[0, 3, '1']], label: 'G (6:3)' },
                { notes: [[0, 5, '3']], label: 'A (6:5)' },
                { notes: [[1, 3, '1']], label: 'C (5:3)' },
                { notes: [[1, 5, '3']], label: 'D (5:5)' },
                { notes: [[1, 7, '3']], label: 'E (5:7 · slide)' },
                { notes: [[2, 5, '1']], label: 'G (4:5)' },
                { notes: [[2, 7, '3']], label: 'A (4:7)' },
                { notes: [[3, 5, '1']], label: 'C (3:5)' },
                { notes: [[3, 7, '3']], label: 'D (3:7)' },
                { notes: [[3, 9, '3']], label: 'E (3:9 · slide)' },
                { notes: [[4, 8, '1']], label: 'G (2:8)' },
                { notes: [[4, 10, '3']], label: 'A (2:10)' },
                { notes: [[5, 8, '1']], label: 'C (1:8)' },
                { notes: [[5, 10, '3']], label: 'D (1:10)' },
              ],
            }
          ),
          createExercise(
            'All 5 A-minor pentatonic boxes',
            64,
            'Click each box chip to see how the five pentatonic shapes connect seamlessly up the neck.',
            'Box 1 · Box 2 · Box 3 · Box 4 · Box 5',
            '5-8 · 7-10 · 9-13 · 12-15 · 2-5',
            [2, 3, 5, 7, 8, 9, 10, 12, 13, 14, 15],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'step',
              defaultLabel: 0,
              transposable: true,
              steps: [
                {
                  notes: [
                    [0, 5, '1'], [0, 8, '4'], [1, 5, '1'], [1, 7, '3'], [2, 5, '1'], [2, 7, '3'],
                    [3, 5, '1'], [3, 7, '3'], [4, 5, '1'], [4, 8, '4'], [5, 5, '1'], [5, 8, '4'],
                  ],
                  label: 'Box 1 (frets 5–8 · Em shape)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [0, 8, '2'], [0, 10, '4'], [1, 7, '1'], [1, 10, '4'], [2, 7, '1'], [2, 10, '4'],
                    [3, 7, '1'], [3, 9, '3'], [4, 8, '2'], [4, 10, '4'], [5, 8, '2'], [5, 10, '4'],
                  ],
                  label: 'Box 2 (frets 7–10 · Dm shape)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [0, 10, '2'], [0, 12, '4'], [1, 10, '2'], [1, 12, '4'], [2, 10, '2'], [2, 12, '4'],
                    [3, 9, '1'], [3, 12, '4'], [4, 10, '1'], [4, 13, '4'], [5, 10, '1'], [5, 12, '3'],
                  ],
                  label: 'Box 3 (frets 9–13 · Cm shape)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [0, 12, '1'], [0, 15, '4'], [1, 12, '1'], [1, 15, '4'], [2, 12, '1'], [2, 14, '3'],
                    [3, 12, '1'], [3, 14, '3'], [4, 13, '2'], [4, 15, '4'], [5, 12, '1'], [5, 15, '4'],
                  ],
                  label: 'Box 4 (frets 12–15 · Am shape)',
                  arpeggiate: true,
                },
                {
                  notes: [
                    [0, 3, '2'], [0, 5, '4'], [1, 3, '2'], [1, 5, '4'], [2, 2, '1'], [2, 5, '4'],
                    [3, 2, '1'], [3, 5, '4'], [4, 3, '2'], [4, 5, '4'], [5, 3, '2'], [5, 5, '4'],
                  ],
                  label: 'Box 5 (frets 2–5 · Gm shape)',
                  arpeggiate: true,
                },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '4.2',
        'Major Patterns, 3NPS & Chord-Tone Landing',
        'Ch 12 · The major scale in action',
        [
          'The full major scale just adds two expressive notes (4 and 7) to the pentatonic skeleton.',
          'Three notes per string (3NPS) makes smooth hammer-on and pull-off runs effortless.',
          'The secret to melodic solos: land on a chord tone (like the 3rd or 7th) right on Beat 1 when the chord changes.',
        ],
        'G major 3NPS (frets 3–8):\n6: 3-5-7 · 5: 3-5-7 · 4: 4-5-7\n3: 4-5-7 · 2: 5-7-8 · 1: 5-7-8',
        'When practicing chord-tone landing, play a short 3-note approach and hold the landing note for 2 full beats.',
        'Walk G major 3NPS cleanly, then target E/B on Cmaj7 and A/E on Fmaj9.',
        [
          createExercise(
            'G major 3-notes-per-string (3NPS)',
            86,
            'Smooth two-octave major scale layout with exactly three notes on every string.',
            '1 2 3 · 4 5 6 · 7 1 2 · 3 4 5 · 6 7 1',
            '6:3-5-7 · 5:3-5-7 · 4:4-5-7 · 3:4-5-7 · 2:5-7-8 · 1:5-7-8',
            [3, 4, 5, 7, 8],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'all',
              defaultLabel: 0,
              transposable: true,
              steps: [
                { notes: [[0, 3, '1']], label: '1 · G' },
                { notes: [[0, 5, '2']], label: '2 · A' },
                { notes: [[0, 7, '4']], label: '3 · B' },
                { notes: [[1, 3, '1']], label: '4 · C' },
                { notes: [[1, 5, '2']], label: '5 · D' },
                { notes: [[1, 7, '4']], label: '6 · E' },
                { notes: [[2, 4, '1']], label: '7 · F♯' },
                { notes: [[2, 5, '2']], label: '1 · G' },
                { notes: [[2, 7, '4']], label: '2 · A' },
                { notes: [[3, 4, '1']], label: '3 · B' },
                { notes: [[3, 5, '2']], label: '4 · C' },
                { notes: [[3, 7, '4']], label: '5 · D' },
                { notes: [[4, 5, '1']], label: '6 · E' },
                { notes: [[4, 7, '3']], label: '7 · F♯' },
                { notes: [[4, 8, '4']], label: '1 · G' },
                { notes: [[5, 5, '1']], label: '2 · A' },
                { notes: [[5, 7, '3']], label: '3 · B' },
                { notes: [[5, 8, '4']], label: '4 · C' },
              ],
            }
          ),
          createExercise(
            'Chord-tone landing (Cmaj7 ↔ Fmaj9)',
            74,
            'Target the signature RINI landing notes: A→B (4:7→9) over Cmaj7, then D→E (3:7→9) over Fmaj9.',
            'Cmaj7 (B/E) · Fmaj9 (E/A)',
            '4:7→9 · 3:7→9 · 2:8→10',
            [5, 7, 8, 9, 10],
            [2, 3, 4],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 7, '1'], [2, 9, '3']], label: 'On Cmaj7: slide A → B (4:7 → 4:9 · maj7)' },
                { notes: [[3, 7, '1'], [3, 9, '3']], label: 'On Fmaj9: slide D → E (3:7 → 3:9 · maj7)' },
                { notes: [[4, 8, '1'], [4, 10, '3']], label: 'On Fmaj9: slide G → A (2:8 → 2:10 · maj3)' },
                { notes: [[3, 5, '1'], [4, 5, '1']], label: 'On Cmaj7: double-stop C + E (3:5 + 2:5)' },
              ],
            }
          ),
        ]
      ),
      createLesson(
        '4.3',
        'Modal Lead, Harmonic Minor & Blues Curl',
        'Ch 13–15 · Adding color to minor solos',
        [
          'A Dorian = A minor pentatonic plus B (2) and F♯ (major 6)—the Santana / Neo-Soul sound.',
          'Harmonic minor raises ♭7 → 7 (G → G♯) strictly over the V7 chord (E7) for dramatic pull back to Am.',
          'The Blues scale adds ♭5 (E♭) and a micro-bend on ♭3 (C curled slightly toward C♯).',
        ],
        'A Dorian color:         F♯ (4:4 or 2:7)\nA Harmonic Minor over E7: G♯ (4:6 or 3:1)\nA Blues passing tone:   E♭ (5:6 or 3:8)',
        'Phrase like a singer: two beats of melody, two beats of silence.',
        'Hear and play the Dorian F♯, Harmonic Minor G♯, and Blues E♭ inside Box 1.',
        [
          createExercise(
            'A Dorian scale box (add B & F♯)',
            82,
            'A minor pentatonic Box 1 with the sweet Dorian major 6th (F♯ on 4:4 and 2:7) highlighted.',
            '1 2 ♭3 4 5 6 ♭7',
            '6:5-7-8 · 5:5-7 · 4:4-5-7 · 3:5-7 · 2:5-7-8',
            [4, 5, 7, 8],
            [0, 1, 2, 3, 4],
            {
              displayMode: 'all',
              defaultLabel: 0,
              transposable: true,
              steps: [
                { notes: [[0, 5, '1']], label: 'A (1)' },
                { notes: [[0, 7, '3']], label: 'B (2)' },
                { notes: [[0, 8, '4']], label: 'C (♭3)' },
                { notes: [[1, 5, '1']], label: 'D (4)' },
                { notes: [[1, 7, '3']], label: 'E (5)' },
                { notes: [[2, 4, '1']], label: 'F♯ (Dorian 6!)' },
                { notes: [[2, 5, '2']], label: 'G (♭7)' },
                { notes: [[2, 7, '4']], label: 'A (1)' },
                { notes: [[3, 5, '1']], label: 'C (♭3)' },
                { notes: [[3, 7, '3']], label: 'D (4)' },
                { notes: [[4, 5, '1']], label: 'E (5)' },
                { notes: [[4, 7, '3']], label: 'F♯ (Dorian 6!)' },
                { notes: [[4, 8, '4']], label: 'G (♭7)' },
              ],
            }
          ),
          createExercise(
            'Harmonic minor switch (G → G♯ over E7)',
            74,
            'Raise G (4:5) one fret to G♯ (4:6) when E7 hits, then resolve right up to A (4:7).',
            'Am (G) → E7 (G♯) → Am (A)',
            '4:5 → 4:6 → 4:7',
            [5, 6, 7],
            [2, 3],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 5, '1']], label: 'Over Am: G (4:5 · natural ♭7)' },
                { notes: [[2, 6, '2']], label: 'Over E7: G♯ (4:6 · raised 7th pull!)' },
                { notes: [[2, 7, '3']], label: 'Resolve to Am: A (4:7 · home root)' },
              ],
            }
          ),
          createExercise(
            'A Blues box (add ♭5 E♭)',
            80,
            'Box 1 pentatonic plus the gritty ♭5 blue note (E♭ on 5:6 and 3:8) as a quick passing tone.',
            '1 ♭3 4 ♭5 5 ♭7',
            '5:5-6-7 · 3:5-7-8',
            [5, 6, 7, 8],
            [0, 1, 2, 3, 4, 5],
            {
              displayMode: 'all',
              defaultLabel: 0,
              transposable: true,
              steps: [
                { notes: [[0, 5, '1']], label: 'A (1)' },
                { notes: [[0, 8, '4']], label: 'C (♭3)' },
                { notes: [[1, 5, '1']], label: 'D (4)' },
                { notes: [[1, 6, '2']], label: 'E♭ (♭5 · blue note)' },
                { notes: [[1, 7, '3']], label: 'E (5)' },
                { notes: [[2, 5, '1']], label: 'G (♭7)' },
                { notes: [[2, 7, '3']], label: 'A (1)' },
                { notes: [[3, 5, '1']], label: 'C (♭3)' },
                { notes: [[3, 7, '3']], label: 'D (4)' },
                { notes: [[3, 8, '4']], label: 'E♭ (♭5 · blue note)' },
                { notes: [[4, 5, '1']], label: 'E (5)' },
                { notes: [[4, 8, '4']], label: 'G (♭7)' },
                { notes: [[5, 5, '1']], label: 'A (1)' },
              ],
            }
          ),
        ]
      ),
    ],
  },
  {
    title: 'Phase 5 · Open-Mic Mastery',
    goal: 'Deconstruct, arrange, replace stems',
    lessons: [
      createLesson(
        '5.1',
        'Song Deconstruction & Open-Mic Layers',
        'Ch 16–18 · Putting theory into practice',
        [
          'Every song breaks down in 4 steps: find the key, number the chords, pick two CAGED zones, then target chord tones.',
          'Great R&B arrangements stack 3 clean layers: warm 7th-chord pocket, upper double-stops, and vocal-style single-note fills.',
          'Mute the guitar stem in Logic Pro and rehearse all three layers so you can switch smoothly live.',
        ],
        'SONG X-RAY (e.g. Meet Me in Amsterdam)\n1. Key: C major (relative Am)\n2. Core loop: I∆ (Cmaj7) ↔ IV9 (Fmaj9)\n3. Pocket + upper double-stops (G & B strings)\n4. Solo highway: C maj / A min pentatonic + B/E/A targets',
        'Lock in the pocket chords first. Lead fills should answer the vocal line during breaths, never talk over it.',
        'Play all three layers (pocket, double-stops, and lead) over a muted backing track from start to finish.',
        [
          createExercise(
            'Layer 1: Pocket 7th chords (Cmaj7 ↔ Fmaj9)',
            74,
            'Warm, wide rhythm foundation for a C–F R&B loop.',
            'Cmaj7 ↔ Fmaj9',
            'x-3-5-4-5-x ↔ x-8-7-9-8-x',
            [3, 4, 5, 7, 8, 9],
            [1, 2, 3, 4],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[1, 3, '1'], [2, 5, '3'], [3, 4, '2'], [4, 5, '4']], label: 'I∆ · Cmaj7 (pocket)' },
                { notes: [[1, 8, '2'], [2, 7, '1'], [3, 9, '4'], [4, 8, '3']], label: 'IV9 · Fmaj9 (pocket)' },
              ],
            }
          ),
          createExercise(
            'Layer 2: Upper R&B double-stops (G & B strings)',
            78,
            'Sweet two-note harmonies on strings 3 & 2 that sit cleanly above the bass and vocals.',
            'C+E · D+F · E+G · D+F',
            '5/5 → 7/6 → 9/8 → 7/6',
            [5, 6, 7, 8, 9],
            [3, 4],
            {
              displayMode: 'step',
              defaultLabel: 1,
              steps: [
                { notes: [[3, 5, '1'], [4, 5, '1']], label: 'C + E (3:5 + 2:5 · Maj 3rd)' },
                { notes: [[3, 7, '2'], [4, 6, '1']], label: 'D + F (3:7 + 2:6 · passing min 3rd)' },
                { notes: [[3, 9, '2'], [4, 8, '1']], label: 'E + G (3:9 + 2:8 · bright shimmer)' },
                { notes: [[3, 7, '2'], [4, 6, '1']], label: 'D + F (3:7 + 2:6 · walk back)' },
              ],
            }
          ),
          createExercise(
            'Layer 3: Singing vocal-style lead phrase',
            78,
            'A short, breathable 5-note solo phrase with slides and chord-tone landings.',
            'G → A → C → D → E',
            '4:5 → 4:7 → 3:5 → 3:7/9',
            [5, 7, 8, 9, 10],
            [2, 3, 4],
            {
              displayMode: 'all',
              defaultLabel: 1,
              steps: [
                { notes: [[2, 5, '1']], label: 'G (4:5)' },
                { notes: [[2, 7, '3']], label: 'A (4:7)' },
                { notes: [[3, 5, '1']], label: 'C (3:5)' },
                { notes: [[3, 7, '3']], label: 'D (3:7)' },
                { notes: [[3, 9, '3']], label: 'E (3:9 · slide & hold!)' },
                { notes: [[4, 8, '1']], label: 'G (2:8)' },
                { notes: [[4, 10, '3']], label: 'A (2:10 · hold on Fmaj9!)' },
              ],
            }
          ),
        ]
      ),
    ],
  },
];

export const allLessons = phases.flatMap((phase, phaseIndex) =>
  phase.lessons.map((lesson) => ({
    ...lesson,
    phaseIndex,
    phase: phase.title,
    goal: phase.goal,
  }))
);

export const notes = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

// Standard tuning MIDI numbers, strings 6 → 1: E2 A2 D3 G3 B3 E4
export const tuning = [40, 45, 50, 55, 59, 64];

export const degreeMap = {
  0: '1',
  1: '♭2',
  2: '2',
  3: '♭3',
  4: '3',
  5: '4',
  6: '♭5',
  7: '5',
  8: '♭6',
  9: '6',
  10: '♭7',
  11: '7',
};

export const stringNames = [
  'low E (6th)',
  'A (5th)',
  'D (4th)',
  'G (3rd)',
  'B (2nd)',
  'high e (1st)',
];

export const foundationHelp = {
  '1.1': 'Click the six white circles from the thickest string to the thinnest: E, A, D, G, B, E.',
  '1.2': 'Stay on the thickest string. Follow the coral notes from open E to fret 12.',
  '1.3': 'Move to the A string. The same spacing rule creates a new sequence of letters.',
  '1.4': 'Now use both thick strings. Find the same letter in two different places.',
};

export const lessonQuestionBanks = {
  '1.6': [
    ['interval', 'What is the fret pattern of a major scale?', 'Whole, whole, half, whole, whole, whole, half.'],
    ['interval', 'From a root, which interval makes the classic power-chord shape?', 'The perfect 5th.'],
    ['interval', 'How much separates a major 3rd from a minor 3rd?', 'One fret.'],
  ],
  '2.1': [
    ['chord family', 'Which three chord numbers are major in every major key?', 'I, IV, and V.'],
    ['chord family', 'Which three chord numbers are minor in a major key?', 'ii, iii, and vi.'],
    ['chord family', 'What quality belongs to vii?', 'Diminished: vii°.'],
  ],
  '2.2': [
    ['CAGED', 'Name the five forms in their repeating order.', 'C, A, G, E, D.'],
    ['CAGED', 'What acts as the movable nut in a barre chord?', 'Your index-finger barre.'],
    ['CAGED', 'Why use a partial CAGED shape?', 'It keeps the useful chord tones while reducing fatigue and muddiness.'],
  ],
  '2.3': [
    ['minor CAGED', 'How do you turn a major shape into minor?', 'Lower its major 3rd by one fret.'],
    ['minor CAGED', 'Which three minor forms are the main workhorses?', 'Em, Am, and Dm forms.'],
    ['minor CAGED', 'What scale overlaps a minor CAGED chord?', 'The minor pentatonic scale.'],
  ],
  '2.4': [
    ['chord color', 'What four notes spell a major-7 chord?', '1, 3, 5, 7.'],
    ['chord color', 'What changes when a chord becomes sus2 or sus4?', 'The 3rd is replaced by the 2nd or 4th.'],
    ['chord color', 'Which chord creates dominant tension?', 'V7: 1, 3, 5, ♭7.'],
  ],
  '3.1': [
    ['numbers', 'Transpose I–V–vi–IV from G to C.', 'C–G–Am–F.'],
    ['numbers', 'With I on string 6, where is IV?', 'Directly below it on string 5 at the same fret.'],
    ['numbers', 'What stays unchanged when a progression is transposed?', 'The chord-number pattern and relationships.'],
  ],
  '3.2': [
    ['modes', 'Which tone gives Dorian its characteristic lift?', 'The major 6.'],
    ['modes', 'Which tone distinguishes Mixolydian from major?', 'The flat 7.'],
    ['modes', 'How are a major key and its relative minor positioned?', 'The relative-minor root is three frets below the major root.'],
  ],
  '3.3': [
    ['harmonic motion', 'What does a secondary dominant do?', 'It acts as V7 of the next chord and pulls strongly toward it.'],
    ['harmonic motion', 'What is the borrowed-minor-IV move in C?', 'C–F–Fm–C.'],
    ['harmonic motion', 'What can connect two chord roots a whole step apart?', 'A diminished-7 chord on the fret between them.'],
  ],
  '4.1': [
    ['pentatonic', 'With Pattern 1, index finger on A gives which scale?', 'A minor pentatonic.'],
    ['pentatonic', 'With Pattern 1, pinky on A gives which scale?', 'A major pentatonic.'],
    ['pentatonic', 'What lets a solo escape one box?', 'Connecting adjacent boxes with slides and diagonal movement.'],
  ],
  '4.2': [
    ['major scale', 'Which two notes are added to major pentatonic to make the full major scale?', 'Scale degrees 4 and 7.'],
    ['targeting', 'Where should a melodic phrase land on beat 1?', 'On a chord tone of the chord that just arrived.'],
    ['technique', 'Why use three notes per string?', 'It creates a consistent layout for fast alternate picking and legato.'],
  ],
  '4.3': [
    ['modal lead', 'What two notes are added to minor pentatonic for Dorian?', 'The 2 and major 6.'],
    ['harmonic minor', 'In A minor, which note changes over E7?', 'G rises to G♯, the major 3rd of E7.'],
    ['blues', 'What is the blues curl?', 'A slight bend of ♭3 toward the major 3rd.'],
  ],
  '5.1': [
    ['song workflow', 'What is the first step when deconstructing a song?', 'Find the tonic and mode.'],
    ['song workflow', 'What comes after numbering the progression?', 'Choose two adjacent CAGED zones for the rhythm part.'],
    ['arrangement', 'Put the three looper layers in order.', 'Pocket chords, upper-triad sparkle, then vocal-style lead.'],
  ],
};

export const lessonFretQuizzes = {
  '1.5': [
    {
      anchor: [0, 3],
      target: [2, 5],
      prompt: 'Find the octave of G (string 6, fret 3) on the D string.',
      hint: '6 → 4 moves over 2 strings and up 2 frets (+2).',
      answer: 'G on the D (4th) string, fret 5 (+2 frets).',
    },
    {
      anchor: [0, 5],
      target: [2, 7],
      prompt: 'Find the octave of A (string 6, fret 5) on the D string.',
      hint: '6 → 4 moves over 2 strings and up 2 frets (+2).',
      answer: 'A on the D (4th) string, fret 7 (+2 frets).',
    },
    {
      anchor: [1, 3],
      target: [3, 5],
      prompt: 'Find the octave of C (string 5, fret 3) on the G string.',
      hint: '5 → 3 moves over 2 strings and up 2 frets (+2).',
      answer: 'C on the G (3rd) string, fret 5 (+2 frets).',
    },
    {
      anchor: [1, 7],
      target: [3, 9],
      prompt: 'Find the octave of E (string 5, fret 7) on the G string.',
      hint: '5 → 3 moves over 2 strings and up 2 frets (+2).',
      answer: 'E on the G (3rd) string, fret 9 (+2 frets).',
    },
    {
      anchor: [2, 5],
      target: [4, 8],
      prompt: 'Find the octave of G (string 4, fret 5) on the B string.',
      hint: 'Crossing onto the B string widens the octave to +3 frets.',
      answer: 'G on the B (2nd) string, fret 8 (+3 frets · B-string shift).',
    },
    {
      anchor: [2, 7],
      target: [4, 10],
      prompt: 'Find the octave of A (string 4, fret 7) on the B string.',
      hint: '4 → 2 crosses the B string: over 2 strings and up 3 frets (+3).',
      answer: 'A on the B (2nd) string, fret 10 (+3 frets · B-string shift).',
    },
    {
      anchor: [3, 5],
      target: [5, 8],
      prompt: 'Find the octave of C (string 3, fret 5) on the high e string.',
      hint: '3 → 1 crosses the B string: over 2 strings and up 3 frets (+3).',
      answer: 'C on the high e (1st) string, fret 8 (+3 frets · B-string shift).',
    },
    {
      anchor: [3, 7],
      target: [5, 10],
      prompt: 'Find the octave of D (string 3, fret 7) on the high e string.',
      hint: '3 → 1 crosses the B string: over 2 strings and up 3 frets (+3).',
      answer: 'D on the high e (1st) string, fret 10 (+3 frets · B-string shift).',
    },
  ],
  '1.6': [
    {
      anchor: [0, 3],
      target: [0, 5],
      prompt: 'From G (string 6, fret 3), click the 2nd interval.',
      hint: '2nd: one whole step (+2 frets) on the same string.',
      answer: 'A on string 6, fret 5 (+2 frets).',
    },
    {
      anchor: [0, 3],
      target: [1, 2],
      prompt: 'From G (string 6, fret 3), click the Major 3rd.',
      hint: '3rd (WW): over 1 string and back 1 fret.',
      answer: 'B on string 5, fret 2 (over 1 string, −1 fret).',
    },
    {
      anchor: [0, 3],
      target: [1, 3],
      prompt: 'From G (string 6, fret 3), click the 4th interval.',
      hint: '4th: straight over 1 string (same fret).',
      answer: 'C on string 5, fret 3 (over 1 string, same fret).',
    },
    {
      anchor: [0, 3],
      target: [1, 5],
      prompt: 'From G (string 6, fret 3), click the 5th interval.',
      hint: '5th: over 1 string and up 2 frets (power-chord shape).',
      answer: 'D on string 5, fret 5 (over 1 string, +2 frets).',
    },
    {
      anchor: [0, 3],
      target: [2, 2],
      prompt: 'From G (string 6, fret 3), click the 6th interval.',
      hint: '6th: over 2 strings and back 1 fret.',
      answer: 'E on string 4, fret 2 (over 2 strings, −1 fret).',
    },
    {
      anchor: [0, 3],
      target: [2, 4],
      prompt: 'From G (string 6, fret 3), click the 7th interval.',
      hint: '7th: over 2 strings and up 1 fret (one fret shy of the octave).',
      answer: 'F♯ on string 4, fret 4 (over 2 strings, +1 fret).',
    },
    {
      anchor: [0, 5],
      target: [1, 3],
      prompt: 'In G major, click the harmonized 3rd above A (string 6, fret 5).',
      hint: 'A → B → C is W–H (contains an H), so go over 1 string and back 2 frets (Minor 3rd).',
      answer: 'C on string 5, fret 3 (Minor 3rd · back 2 frets).',
    },
    {
      anchor: [0, 7],
      target: [1, 5],
      prompt: 'In G major, click the harmonized 3rd above B (string 6, fret 7).',
      hint: 'B → C → D is H–W (contains an H), so go over 1 string and back 2 frets (Minor 3rd).',
      answer: 'D on string 5, fret 5 (Minor 3rd · back 2 frets).',
    },
    {
      anchor: [0, 8],
      target: [1, 7],
      prompt: 'In G major, click the harmonized 3rd above C (string 6, fret 8).',
      hint: 'C → D → E is W–W (no H), so go over 1 string and back 1 fret (Major 3rd).',
      answer: 'E on string 5, fret 7 (Major 3rd · back 1 fret).',
    },
    {
      anchor: [0, 10],
      target: [1, 9],
      prompt: 'In G major, click the harmonized 3rd above D (string 6, fret 10).',
      hint: 'D → E → F♯ is W–W (no H), so go over 1 string and back 1 fret (Major 3rd).',
      answer: 'F♯ on string 5, fret 9 (Major 3rd · back 1 fret).',
    },
  ],
};

export function defaultKey(lessonId) {
  if (lessonId === '2.2' || lessonId === '5.1') return 0; // C major
  if (lessonId === '2.3' || lessonId === '3.2' || lessonId === '4.1' || lessonId === '4.3') return 9; // A minor / A
  return 7; // G major default
}

export function isFoundationLesson(lessonId) {
  return ['1.1', '1.2', '1.3', '1.4'].includes(lessonId);
}
