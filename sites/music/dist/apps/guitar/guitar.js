import {
  html,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'htm/preact';
import {
  readStorage,
  readStorageJson,
  writeStorage,
  writeStorageJson,
} from '../../js/shared/storage.js';
import { click, pluck, preloadGuitarSamples } from './audio.js';
import { LessonDiagrams } from './diagrams.js';
import {
  allLessons,
  defaultKey,
  degreeMap,
  foundationHelp,
  isFoundationLesson,
  lessonFretQuizzes,
  lessonQuestionBanks,
  notes,
  phases,
  stringNames,
  tuning,
} from './data.js';

export const COMPLETION_STORAGE_KEY = 'guitar-room-complete';
export const HIDE_CIRCLES_STORAGE_KEY = 'guitar-room-hide-circles';
export const OCTAVE_HELPER_STORAGE_KEY = 'guitar-room-octave-helper';

const IDLE_PRACTICE_INTRO =
  'Press Start practicing to quiz yourself using material from the current story step.';

const LABEL_START_INDEX = allLessons.findIndex((item) => item.id === '1.6');
const KEY_START_INDEX = allLessons.findIndex((item) => item.id === '3.1');
const TRAINER_START_INDEX = allLessons.findIndex((item) => item.id === '4.1');

const LABEL_MODES = [
  { name: 'Degrees', help: 'Numbers show each note’s job in the selected key' },
  { name: 'Notes', help: 'E–A–D–G–B–E on the open strings' },
  { name: 'Fingers', help: 'Suggested fretting-hand fingers' },
];

const FRET_NUMBERS = Array.from({ length: 15 }, (_, index) => index + 1);
const DOTMARK_FRETS = [3, 5, 7, 9, 12, 15];

const SUPPORTS_INVOKER_COMMANDS =
  typeof HTMLButtonElement !== 'undefined' &&
  Object.hasOwn(HTMLButtonElement.prototype, 'commandForElement');

const INITIAL_QUIZ_STATE = {
  active: false,
  kind: null,
  anchor: null,
  target: null,
  answer: null,
  answered: false,
  result: '',
  intro: IDLE_PRACTICE_INTRO,
  prompt: '',
  hint: '',
  feedback: '',
};

/**
 * Loads per-lesson completion status from localStorage as a normalized
 * { [lessonId]: boolean } map covering all 17 lessons in the curriculum.
 */
function loadCompletionMap() {
  const base = Object.fromEntries(allLessons.map((lesson) => [lesson.id, false]));
  const parsed = readStorageJson(COMPLETION_STORAGE_KEY, null);
  if (parsed && typeof parsed === 'object') {
    for (const lesson of allLessons) {
      if (Object.hasOwn(parsed, lesson.id)) {
        base[lesson.id] = Boolean(parsed[lesson.id]);
      }
    }
  }
  return base;
}

function saveCompletionMap(map) {
  const normalized = Object.fromEntries(
    allLessons.map((lesson) => [lesson.id, Boolean(map[lesson.id])])
  );
  writeStorageJson(COMPLETION_STORAGE_KEY, normalized);
  return normalized;
}

function loadCirclesHidden() {
  return readStorage(HIDE_CIRCLES_STORAGE_KEY) === 'true';
}

function saveCirclesHidden(hidden) {
  writeStorage(HIDE_CIRCLES_STORAGE_KEY, Boolean(hidden));
}

function loadOctaveHelperOn() {
  return readStorage(OCTAVE_HELPER_STORAGE_KEY) === 'true';
}

function saveOctaveHelperOn(enabled) {
  writeStorage(OCTAVE_HELPER_STORAGE_KEY, Boolean(enabled));
}

function fretFromKeyboardEvent(event) {
  const match = event.code.match(/^(?:Digit|Numpad)([0-9])$/);
  if (!match) return null;
  const digit = Number(match[1]);
  if (!event.shiftKey) return digit;
  return digit <= 5 ? 10 + digit : null;
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function drawBalanced(bagState, items, scope, signatureOf) {
  if (bagState.scope !== scope || !bagState.bag?.length) {
    const bag = shuffled(items);
    if (bag.length > 1 && signatureOf(bag[0]) === bagState.lastSignature) {
      const swapIndex = bag.findIndex(
        (item, index) => index > 0 && signatureOf(item) !== bagState.lastSignature
      );
      if (swapIndex > 0) {
        [bag[0], bag[swapIndex]] = [bag[swapIndex], bag[0]];
      }
    }
    bagState.bag = bag;
    bagState.scope = scope;
  }
  const chosen = bagState.bag.shift();
  bagState.lastSignature = signatureOf(chosen);
  return chosen;
}

function buildQuizPositions(lesson, exIndex, keyPc) {
  const exercise = lesson.exercises[exIndex];
  const shift = (keyPc - defaultKey(lesson.id) + 12) % 12;

  let frets = [
    ...new Set(
      exercise.frets
        .map((fret) => (fret + shift) % 12)
        .map((fret) => (fret === 0 && shift ? 12 : fret))
        .filter((fret) => fret >= 0 && fret <= 15)
    ),
  ];

  if (isFoundationLesson(lesson.id) || !frets.length) {
    frets = [0, ...frets];
  }

  const positions = [];
  for (const string of exercise.strings) {
    for (const fret of frets) {
      positions.push({
        string,
        fret,
        midi: tuning[string] + fret,
        pc: (tuning[string] + fret) % 12,
      });
    }
  }

  return positions.length
    ? positions
    : tuning.map((midi, string) => ({ string, fret: 0, midi, pc: midi % 12 }));
}

function pickNextQuestion(bagState, lesson, exIndex, keyPc) {
  const fretQuiz = lessonFretQuizzes[lesson.id];
  if (fretQuiz?.length) {
    const candidates = fretQuiz.map((item) => {
      const [anchorString, anchorFret] = item.anchor;
      const [targetString, targetFret] = item.target;
      const anchorMidi = tuning[anchorString] + anchorFret;
      const targetMidi = tuning[targetString] + targetFret;
      return {
        kind: 'name',
        intro: 'Interactive fretboard drill: start from the glowing anchor note and click the target fret.',
        prompt: item.prompt,
        hint: `${item.hint} Press R to replay or Space to reveal.`,
        anchor: {
          string: anchorString,
          fret: anchorFret,
          midi: anchorMidi,
          pc: anchorMidi % 12,
        },
        target: {
          string: targetString,
          fret: targetFret,
          midi: targetMidi,
          pc: targetMidi % 12,
        },
        answer: item.answer,
      };
    });

    return drawBalanced(
      bagState,
      candidates,
      `${lesson.id}|fret-quiz`,
      (q) =>
        `${lesson.id}|${q.anchor.string}:${q.anchor.fret}->${q.target.string}:${q.target.fret}`
    );
  }

  const bank = lessonQuestionBanks[lesson.id];
  if (bank) {
    const candidates = bank.map(([topic, prompt, answer]) => ({
      kind: 'recall',
      intro: `${topic[0].toUpperCase() + topic.slice(1)} questions for this lesson.`,
      prompt,
      hint: `Think in terms of this lesson’s ${topic}. Space reveals the answer.`,
      anchor: null,
      target: null,
      answer,
    }));

    return drawBalanced(
      bagState,
      candidates,
      `${lesson.id}|${exIndex}|recall`,
      (q) => `${lesson.id}|${q.kind}|${q.prompt}`
    );
  }

  const positions = buildQuizPositions(lesson, exIndex, keyPc);
  const scope = `${lesson.id}|${exIndex}|${positions.map((p) => `${p.string}:${p.fret}`).join(',')}`;
  const target = drawBalanced(
    bagState,
    positions,
    scope,
    (item) => `${lesson.id}|name|${item.string}|${item.fret}|${item.pc}`
  );

  return {
    kind: 'name',
    intro: 'Every fretboard question trains your ear: listen, then find the exact pitch.',
    prompt: `Which fret makes the note you hear on the ${stringNames[target.string]} string?`,
    hint: 'Click the matching fret. The note plays automatically; press R to replay.',
    anchor: null,
    target,
    answer: `${notes[target.pc]} on the ${stringNames[target.string]} string, fret ${target.fret}.`,
  };
}

function transposeStepNotes(stepNotes, rawShift) {
  if (!rawShift) return stepNotes;
  const frets = stepNotes.map(([, fret]) => fret);
  const minFret = Math.min(...frets);
  const maxFret = Math.max(...frets);
  let delta = rawShift;
  if (maxFret + delta > 15 && minFret + delta - 12 >= 0) {
    delta -= 12;
  }
  return stepNotes
    .map(([string, fret, finger]) => [string, fret + delta, finger])
    .filter(([, fret]) => fret >= 0 && fret <= 15);
}

function buildFretboardModel({ lesson, exIndex, stepIndex, keyPc, labelIndex }) {
  const exercise = lesson.exercises[exIndex];

  const openNotes = Array.from({ length: 6 }, (_, string) => {
    const y = 90 - string * 16;
    const pc = tuning[string] % 12;
    const rel = (pc - keyPc + 12) % 12;
    return {
      id: `open:${string}`,
      string,
      fret: 0,
      midi: tuning[string],
      y,
      thickness: 2.8 - string * 0.28,
      label: [degreeMap[rel], notes[pc], '-'][labelIndex],
      title: `Open string ${6 - string}: ${notes[pc]}`,
    };
  });

  const rawShift = exercise.transposable ? (keyPc - defaultKey(lesson.id) + 12) % 12 : 0;
  const resolvedSteps = (exercise.steps || []).map((step) => ({
    ...step,
    notes: transposeStepNotes(step.notes, rawShift),
  }));

  const safeStepIndex = Math.max(0, Math.min(stepIndex, Math.max(0, resolvedSteps.length - 1)));
  const visibleSteps =
    exercise.displayMode === 'step' && resolvedSteps.length
      ? [resolvedSteps[safeStepIndex]]
      : resolvedSteps;

  const seen = new Set();
  const theoryNotes = [];
  for (const step of visibleSteps) {
    for (const entry of step.notes) {
      const [string, fret, finger] = entry;
      if (fret <= 0 || fret > 15) continue;
      const coord = `${string}:${fret}`;
      if (seen.has(coord)) continue;
      seen.add(coord);

      const pc = (tuning[string] + fret) % 12;
      const rel = (pc - keyPc + 12) % 12;
      const type =
        step.role ||
        (rel === 0 ? 'root' : [3, 4, 7, 10, 11].includes(rel) ? 'chord' : 'scale');

      theoryNotes.push({
        id: `theory:${string}:${fret}`,
        string,
        fret,
        midi: tuning[string] + fret,
        type,
        x: ((fret - 0.5) / 15) * 100,
        y: 90 - string * 16,
        label: [degreeMap[rel], notes[pc], finger || '-'][labelIndex],
        title: `String ${6 - string}, fret ${fret}: ${notes[pc]} (${degreeMap[rel]})`,
      });
    }
  }

  const playableSteps = resolvedSteps.map((step, idx) => ({
    stepIndex: idx,
    label: step.label || '',
    arpeggiate: Boolean(step.arpeggiate),
    notes: step.notes.map(([string, fret]) => ({
      id: fret === 0 ? `open:${string}` : `theory:${string}:${fret}`,
      string,
      fret,
      midi: tuning[string] + fret,
    })),
  }));

  return {
    openNotes,
    theoryNotes,
    playableNotes: playableSteps.flatMap((s) => s.notes),
    playableSteps,
  };
}

function buildHoverHelper({ lessonId, hoveredCoord, enabled }) {
  if (!enabled || !hoveredCoord) return null;
  const { string, fret } = hoveredCoord;
  const pc = (tuning[string] + fret) % 12;

  if (lessonId === '1.4') {
    const otherString = string === 0 ? 1 : string === 1 ? 0 : null;
    if (otherString === null) return null;
    const otherFret = (pc - (tuning[otherString] % 12) + 12) % 12;
    const nodes = [
      { string, fret, pc, isOrigin: true },
      { string: otherString, fret: otherFret, pc, isOrigin: false },
    ];
    return {
      nodes,
      links: [{ from: nodes[0], to: nodes[1], label: `Same ${notes[pc]}` }],
    };
  }

  let curS = string;
  let curF = fret;
  while (curS - 2 >= 0) {
    const prevS = curS - 2;
    const step = curS >= 4 ? 3 : 2;
    const prevF = curF - step;
    if (prevF < 0) break;
    curS = prevS;
    curF = prevF;
  }

  const nodes = [
    { string: curS, fret: curF, pc, isOrigin: curS === string && curF === fret },
  ];
  const links = [];
  while (curS + 2 <= 5) {
    const nextS = curS + 2;
    const step = nextS >= 4 ? 3 : 2;
    const nextF = curF + step;
    if (nextF > 15) break;
    const prevNode = nodes[nodes.length - 1];
    const nextNode = {
      string: nextS,
      fret: nextF,
      pc,
      isOrigin: nextS === string && nextF === fret,
    };
    nodes.push(nextNode);
    links.push({
      from: prevNode,
      to: nextNode,
      label: step === 3 ? 'over 2, +3 (B)' : 'over 2, +2',
    });
    curS = nextS;
    curF = nextF;
  }

  return nodes.length > 1 ? { nodes, links } : null;
}

function PageHeader() {
  return html`
    <header class="page-header">
      <h1>Guitar</h1>
      <p>Interactive fretboard, drills, and curriculum.</p>
    </header>
  `;
}

function Fretboard({
  model,
  circlesHidden,
  pressedCoord,
  flashedNoteIds,
  hoverHelper,
  anchorIndicator,
  answerIndicator,
  onPlayFret,
  onHoverFret,
}) {
  const preventFocus = (event) => event.preventDefault();
  const nodeX = (fret) => (fret === 0 ? 0 : ((fret - 0.5) / 15) * 100);
  const nodeY = (string) => 90 - string * 16;

  return html`
    <div class="fret-wrap">
      <div
        class="fretboard ${circlesHidden ? 'hide-circles' : ''}"
        id="fretboard"
        onPointerLeave=${() => onHoverFret?.(null)}
      >
        ${FRET_NUMBERS.map(
          (fret) => html`<i key="wire-${fret}" class="fret" style="left:${(fret / 15) * 100}%"></i>`
        )}

        ${model.openNotes.map(
          (openNote) => html`
            <i
              key="string-${openNote.string}"
              class="string"
              style="top:${openNote.y}%;height:${openNote.thickness}px"
            ></i>
            <button
              key=${openNote.id}
              type="button"
              tabIndex=${-1}
              class="note open-note ${pressedCoord === `${openNote.string}:0` ? 'pressed' : ''} ${
                flashedNoteIds.has(openNote.id) ? 'flash' : ''
              }"
              data-fret="0"
              data-string=${openNote.string}
              style="top:${openNote.y}%"
              title=${openNote.title}
              onPointerDown=${preventFocus}
              onPointerEnter=${() => onHoverFret?.({ string: openNote.string, fret: 0 })}
              onClick=${() => onPlayFret(openNote.string, 0)}
            >
              ${openNote.label}
            </button>
            ${FRET_NUMBERS.map((fret) => {
              const coord = `${openNote.string}:${fret}`;
              const noteName = notes[(tuning[openNote.string] + fret) % 12];
              return html`
                <button
                  key="hit-${coord}"
                  type="button"
                  tabIndex=${-1}
                  class="fret-hit ${pressedCoord === coord ? 'pressed' : ''}"
                  data-fret=${fret}
                  data-string=${openNote.string}
                  style="left:${((fret - 1) / 15) * 100}%;top:${openNote.y}%;width:${
                    100 / 15
                  }%;height:16%"
                  title="String ${6 - openNote.string}, fret ${fret}: ${noteName}"
                  onPointerDown=${preventFocus}
                  onPointerEnter=${() => onHoverFret?.({ string: openNote.string, fret })}
                  onClick=${() => onPlayFret(openNote.string, fret)}
                ></button>
              `;
            })}
          `
        )}

        ${DOTMARK_FRETS.flatMap((fret) =>
          (fret === 12 ? [38, 70] : [54]).map(
            (y) => html`
              <i
                key="dot-${fret}-${y}"
                class="dotmark"
                style="left:${((fret - 0.5) / 15) * 100}%;top:${y}%"
              ></i>
            `
          )
        )}

        ${hoverHelper
          ? html`
              <svg
                class="fret-helper-svg"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                ${hoverHelper.links.map(
                  (link, idx) => html`
                    <line
                      key="link-${idx}"
                      x1=${nodeX(link.from.fret)}
                      y1=${nodeY(link.from.string)}
                      x2=${nodeX(link.to.fret)}
                      y2=${nodeY(link.to.string)}
                      vector-effect="non-scaling-stroke"
                    />
                  `
                )}
              </svg>
              ${hoverHelper.nodes.map(
                (node) => html`
                  <i
                    key="ghost-${node.string}-${node.fret}"
                    class="note octave-ghost ${node.isOrigin ? 'origin' : ''}"
                    style="left:${
                      node.fret === 0 ? '-30px' : `${nodeX(node.fret)}%`
                    };top:${nodeY(node.string)}%"
                    aria-hidden="true"
                  >
                    ${notes[node.pc]}
                  </i>
                `
              )}
              ${hoverHelper.links.map(
                (link, idx) => html`
                  <span
                    key="pill-${idx}"
                    class="octave-pill"
                    style="left:${(nodeX(link.from.fret) + nodeX(link.to.fret)) / 2}%;top:${
                      (nodeY(link.from.string) + nodeY(link.to.string)) / 2
                    }%"
                    aria-hidden="true"
                  >
                    ${link.label}
                  </span>
                `
              )}
            `
          : null}

        ${model.theoryNotes.map(
          (item) => html`
            <button
              key=${item.id}
              type="button"
              tabIndex=${-1}
              class="note theory-note ${item.type} ${
                pressedCoord === `${item.string}:${item.fret}` ? 'pressed' : ''
              } ${flashedNoteIds.has(item.id) ? 'flash' : ''}"
              data-fret=${item.fret}
              data-string=${item.string}
              style="left:${item.x}%;top:${item.y}%"
              title=${item.title}
              onPointerDown=${preventFocus}
              onPointerEnter=${() => onHoverFret?.({ string: item.string, fret: item.fret })}
              onClick=${() => onPlayFret(item.string, item.fret)}
            >
              ${item.label}
            </button>
          `
        )}

        ${anchorIndicator
          ? html`
              <i
                class="note anchor-indicator"
                style="left:${
                  anchorIndicator.fret === 0
                    ? '-30px'
                    : `${((anchorIndicator.fret - 0.5) / 15) * 100}%`
                };top:${90 - anchorIndicator.string * 16}%"
                title="Starting note: ${notes[anchorIndicator.pc]}, ${
                  stringNames[anchorIndicator.string]
                }, fret ${anchorIndicator.fret}"
              >
                ${notes[anchorIndicator.pc]}
              </i>
            `
          : null}

        ${answerIndicator
          ? html`
              <i
                class="note answer-indicator ${answerIndicator.result}"
                style="left:${
                  answerIndicator.target.fret === 0
                    ? '-30px'
                    : `${((answerIndicator.target.fret - 0.5) / 15) * 100}%`
                };top:${90 - answerIndicator.target.string * 16}%"
                title="Correct answer: ${notes[answerIndicator.target.pc]}, ${
                  stringNames[answerIndicator.target.string]
                }, fret ${answerIndicator.target.fret}"
              >
                ${notes[answerIndicator.target.pc]}
              </i>
            `
          : null}
      </div>

      <div class="fret-numbers" id="fretNumbers">
        ${FRET_NUMBERS.map((fret) => html`<span key=${fret}>${fret}</span>`)}
      </div>
    </div>
  `;
}

function LessonPractice({
  quiz,
  onTogglePractice,
  onPlayOpenAnchor,
  onReplay,
}) {
  const replayAvailable = quiz.active && Boolean(quiz.target);
  const replayTitle = replayAvailable
    ? 'Replay the current note'
    : quiz.active
      ? 'This question has no audio note'
      : 'Start practicing to hear a note';

  return html`
    <section class="practice-questions" id="practiceSection">
      <div class="practice-head">
        <div>
          <h3>Lesson practice</h3>
          <p class="question-intro" id="practiceSummary">
            Ear & fretboard recall drills for the current story step.
          </p>
        </div>
      </div>

      <div class="practice-content" id="practiceContent">
        <div class="practice-controls">
          <button
            type="button"
            class="guided practice-start ${quiz.active ? 'active' : ''}"
            id="startPracticeBtn"
            aria-pressed=${String(quiz.active)}
            onClick=${onTogglePractice}
          >
            ${quiz.active ? '■ Stop practicing' : '▶ Start practicing'}
          </button>
          <button
            type="button"
            class="quiz-action"
            id="openAnchorButton"
            title="Play open string anchor without submitting a guess (O)"
            onClick=${onPlayOpenAnchor}
          >
            🎵 Open · O
          </button>
          <button
            type="button"
            class="quiz-action"
            id="replayButton"
            disabled=${!replayAvailable}
            title=${replayTitle}
            onClick=${onReplay}
          >
            🔊 Replay · R
          </button>
        </div>

        <p class="question-intro" id="questionIntro">${quiz.intro}</p>

        <div class="quiz-body ${quiz.active ? 'visible' : ''}" id="quizBody">
          <div class="quiz-question-row">
            <i
              class=${`quiz-current ${quiz.result}`.trim()}
              id="quizCurrent"
              aria-label="Question ${quiz.result || 'unanswered'}"
            ></i>
            <div class="quiz-prompt" id="quizPrompt">${quiz.prompt}</div>
          </div>
          <div class="quiz-hint" id="quizHint">${quiz.hint}</div>
          <div class="quiz-answers" id="quizAnswers"></div>
          <div class="quiz-actions" id="quizActions">
            <span class="muted">
              ${quiz.target
                ? 'Fret keys: 0–9 · Shift+0–5: frets 10–15 · O: open string · R: replay · Space: reveal'
                : 'Space: reveal answer'}
            </span>
          </div>
          <div class="quiz-feedback ${quiz.result}" id="quizFeedback">${quiz.feedback}</div>
        </div>
      </div>
    </section>
  `;
}

function Curriculum({
  activeLessonId,
  completionMap,
  openPhases,
  onSelectLesson,
  onSetLessonComplete,
  onPhaseToggle,
  onToggleAllFallback,
}) {
  const completedCount = allLessons.reduce(
    (sum, item) => sum + (completionMap[item.id] ? 1 : 0),
    0
  );
  const allOpen = openPhases.length === phases.length;

  return html`
    <section class="card drawer">
      <div class="drawer-head">
        <h2>Curriculum</h2>
        <div class="drawer-actions">
          <span class="progress" id="progress">
            ${completedCount} / ${allLessons.length} complete
          </span>
          <button
            type="button"
            class="tiny"
            id="toggleAllPhases"
            commandfor="curriculum"
            command="--toggle-all"
            aria-expanded=${String(allOpen)}
            onClick=${SUPPORTS_INVOKER_COMMANDS ? undefined : onToggleAllFallback}
          >
            <span class="expand">Expand lessons</span>
            <span class="collapse">Collapse lessons</span>
          </button>
        </div>
      </div>

      <div id="curriculum">
        ${phases.map(
          (phase, phaseIndex) => html`
            <details
              key=${phase.title}
              class="phase"
              data-phase=${phaseIndex}
              open=${openPhases.includes(phaseIndex)}
              onToggle=${(event) => onPhaseToggle(phaseIndex, event.currentTarget.open)}
            >
              <summary class="phase-title">
                <span class="phase-copy">
                  ${phase.title}
                  <span class="muted">${phase.goal}</span>
                </span>
              </summary>
              <div class="phase-lessons">
                ${phase.lessons.map((item) => {
                  const isDone = Boolean(completionMap[item.id]);
                  const isActive = item.id === activeLessonId;
                  const checkId = `complete-${item.id.replace('.', '-')}`;
                  return html`
                    <div key=${item.id} class="lesson-row ${isActive ? 'active' : ''}">
                      <label class="lesson-check-wrap" for=${checkId}>
                        <input
                          type="checkbox"
                          class="lesson-check"
                          id=${checkId}
                          data-complete=${item.id}
                          checked=${isDone}
                          onChange=${(event) =>
                            onSetLessonComplete(item.id, event.currentTarget.checked)}
                        />
                        <span class="visually-hidden">
                          Mark lesson ${item.id} ${item.title} complete
                        </span>
                      </label>
                      <button
                        type="button"
                        class="lesson-link ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}"
                        data-lesson=${item.id}
                        onClick=${() => onSelectLesson(item.id)}
                      >
                        ${item.id} · ${item.title}
                      </button>
                    </div>
                  `;
                })}
              </div>
            </details>
          `
        )}
      </div>
    </section>
  `;
}

export function GuitarApp({ active, param: routeLessonId, onNavigate, onTitleChange }) {
  const initialLesson = useMemo(
    () => allLessons.find((item) => item.id === routeLessonId) || allLessons[0],
    []
  );

  const [lessonId, setLessonId] = useState(initialLesson.id);
  const [exIndex, setExIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [bpm, setBpm] = useState(initialLesson.exercises[0].bpm);
  const [keyPc, setKeyPc] = useState(() => defaultKey(initialLesson.id));
  const [labelIndex, setLabelIndex] = useState(() =>
    initialLesson.exercises[0].defaultLabel ?? 1
  );
  const [clickMode, setClickMode] = useState('standard');
  const [playing, setPlaying] = useState(false);
  const [transportPos, setTransportPos] = useState({ bar: 1, beat: 0 });
  const [flashedNoteIds, setFlashedNoteIds] = useState(() => new Set());
  const [pressedCoord, setPressedCoord] = useState(null);
  const [hoveredCoord, setHoveredCoord] = useState(null);
  const [octaveHelperOn, setOctaveHelperOn] = useState(() => loadOctaveHelperOn());
  const [circlesHidden, setCirclesHidden] = useState(() => loadCirclesHidden());
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [completionMap, setCompletionMap] = useState(() => saveCompletionMap(loadCompletionMap()));
  const [openPhases, setOpenPhases] = useState(() => [initialLesson.phaseIndex]);
  const [quiz, setQuiz] = useState(INITIAL_QUIZ_STATE);
  const [sampleStatus, setSampleStatus] = useState({
    text: 'loading acoustic guitar…',
    state: '',
  });

  const lesson = useMemo(
    () => allLessons.find((item) => item.id === lessonId) || allLessons[0],
    [lessonId]
  );
  const lessonIndex = useMemo(
    () => allLessons.findIndex((item) => item.id === lesson.id),
    [lesson.id]
  );
  const exercise = lesson.exercises[exIndex];
  const foundation = isFoundationLesson(lesson.id);

  const fretboardModel = useMemo(
    () => buildFretboardModel({ lesson, exIndex, stepIndex, keyPc, labelIndex }),
    [lesson, exIndex, stepIndex, keyPc, labelIndex]
  );

  const hoverHelper = useMemo(
    () =>
      buildHoverHelper({
        lessonId: lesson.id,
        hoveredCoord,
        enabled: octaveHelperOn && !(quiz.active && !quiz.answered),
      }),
    [hoveredCoord, lesson.id, octaveHelperOn, quiz.active, quiz.answered]
  );

  const pressedTimerRef = useRef(null);
  const arpeggioTimersRef = useRef([]);
  const quizAudioTimerRef = useRef(null);
  const quizAdvanceTimerRef = useRef(null);
  const quizBagRef = useRef({ bag: null, scope: null, lastSignature: '' });
  const transportRunRef = useRef({ beat: 0, step: 0, loops: 0 });

  const playNote = useCallback((midi) => {
    pluck(midi, 2.2, setSampleStatus);
  }, []);

  const clearArpeggioTimers = useCallback(() => {
    for (const t of arpeggioTimersRef.current) clearTimeout(t);
    arpeggioTimersRef.current = [];
  }, []);

  const playStepAudio = useCallback(
    (stepObj) => {
      clearArpeggioTimers();
      if (!stepObj?.notes?.length) return;
      if (stepObj.arpeggiate) {
        stepObj.notes.forEach((n, idx) => {
          const t = setTimeout(() => {
            setFlashedNoteIds(new Set([n.id]));
            playNote(n.midi);
          }, idx * 140);
          arpeggioTimersRef.current.push(t);
        });
      } else {
        setFlashedNoteIds(new Set(stepObj.notes.map((n) => n.id)));
        stepObj.notes.forEach((n, idx) => {
          if (idx === 0) {
            playNote(n.midi);
          } else {
            const t = setTimeout(() => playNote(n.midi), idx * 28);
            arpeggioTimersRef.current.push(t);
          }
        });
      }
    },
    [clearArpeggioTimers, playNote]
  );

  const playDiagramNotes = useCallback(
    (midis, arpeggiate = false) => {
      clearArpeggioTimers();
      if (!midis?.length) return;
      const spacing = arpeggiate ? 160 : 28;
      midis.forEach((midi, idx) => {
        if (idx === 0) {
          playNote(midi);
        } else {
          const t = setTimeout(() => playNote(midi), idx * spacing);
          arpeggioTimersRef.current.push(t);
        }
      });
    },
    [clearArpeggioTimers, playNote]
  );

  const clearQuizTimers = useCallback(() => {
    clearTimeout(quizAudioTimerRef.current);
    clearTimeout(quizAdvanceTimerRef.current);
  }, []);

  const resetPractice = useCallback(() => {
    clearQuizTimers();
    quizBagRef.current = { bag: null, scope: null, lastSignature: '' };
    setQuiz(INITIAL_QUIZ_STATE);
  }, [clearQuizTimers]);

  const stopPlayback = useCallback(() => {
    clearArpeggioTimers();
    setPlaying(false);
    setFlashedNoteIds(new Set());
  }, [clearArpeggioTimers]);

  const resetTransport = useCallback(() => {
    clearArpeggioTimers();
    transportRunRef.current = { beat: 0, step: 0, loops: 0 };
    setTransportPos({ bar: 1, beat: 0 });
    setFlashedNoteIds(new Set());
  }, [clearArpeggioTimers]);

  const setLessonComplete = useCallback((targetId, done) => {
    setCompletionMap((prev) => {
      if (!Object.hasOwn(prev, targetId)) return prev;
      const next = { ...prev, [targetId]: Boolean(done) };
      return saveCompletionMap(next);
    });
  }, []);

  const selectLesson = useCallback(
    (nextId, updateHash = true) => {
      const nextLesson = allLessons.find((item) => item.id === nextId);
      if (!nextLesson) return;

      stopPlayback();
      resetTransport();
      resetPractice();
      setLessonId(nextLesson.id);
      setExIndex(0);
      setStepIndex(0);
      setHoveredCoord(null);
      setBpm(nextLesson.exercises[0].bpm);
      setKeyPc(defaultKey(nextLesson.id));
      if (nextLesson.exercises[0].defaultLabel !== undefined) {
        setLabelIndex(nextLesson.exercises[0].defaultLabel);
      }
      setOpenPhases((prev) =>
        prev.includes(nextLesson.phaseIndex) ? prev : [...prev, nextLesson.phaseIndex]
      );

      if (updateHash) {
        onNavigate?.(nextLesson.id);
      }
    },
    [onNavigate, resetPractice, resetTransport, stopPlayback]
  );

  const selectExercise = useCallback(
    (nextIndex) => {
      stopPlayback();
      resetTransport();
      resetPractice();
      setExIndex(nextIndex);
      setStepIndex(0);
      const nextEx = lesson.exercises[nextIndex];
      setBpm(nextEx.bpm);
      if (nextEx.defaultLabel !== undefined) {
        setLabelIndex(nextEx.defaultLabel);
      }
    },
    [lesson, resetPractice, resetTransport, stopPlayback]
  );

  const selectStep = useCallback(
    (nextStepIdx) => {
      stopPlayback();
      resetTransport();
      setStepIndex(nextStepIdx);
      const stepObj = fretboardModel.playableSteps[nextStepIdx];
      if (stepObj) {
        playStepAudio(stepObj);
      }
    },
    [fretboardModel.playableSteps, playStepAudio, resetTransport, stopPlayback]
  );

  const startNextQuestion = useCallback(
    (targetLesson = lesson, targetExIndex = exIndex, targetKeyPc = keyPc) => {
      clearQuizTimers();
      const picked = pickNextQuestion(quizBagRef.current, targetLesson, targetExIndex, targetKeyPc);
      setQuiz({
        active: true,
        kind: picked.kind,
        anchor: picked.anchor || null,
        target: picked.target,
        answer: picked.answer,
        answered: false,
        result: '',
        intro: picked.intro,
        prompt: picked.prompt,
        hint: picked.hint,
        feedback: '',
      });

      if (picked.anchor) {
        quizAudioTimerRef.current = setTimeout(() => {
          playNote(picked.anchor.midi);
        }, 120);
      } else if (picked.target) {
        quizAudioTimerRef.current = setTimeout(() => {
          playNote(picked.target.midi);
        }, 120);
      }
    },
    [clearQuizTimers, exIndex, keyPc, lesson, playNote]
  );

  const togglePractice = useCallback(() => {
    if (quiz.active) {
      resetPractice();
    } else {
      quizBagRef.current = { bag: null, scope: null, lastSignature: '' };
      startNextQuestion();
    }
  }, [quiz.active, resetPractice, startNextQuestion]);

  const recordQuizResult = useCallback(
    (currentQuiz, correct, revealed = false) => {
      clearQuizTimers();
      const result = revealed ? 'revealed' : correct ? 'correct' : 'wrong';
      const isMobile = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
      const nextText = isMobile
        ? ' Next question shortly.'
        : ' Press Space for the next question.';
      const answer = currentQuiz.answer || '';
      const feedback = revealed
        ? `Answer: ${answer}${nextText}`
        : correct
          ? `Correct.${nextText}`
          : `Not yet. The answer is ${answer}${nextText}`;

      setQuiz((prev) => ({
        ...prev,
        answered: true,
        result,
        feedback,
      }));

      if (currentQuiz.anchor && currentQuiz.target) {
        quizAudioTimerRef.current = setTimeout(() => {
          playNote(currentQuiz.anchor.midi);
          setTimeout(() => playNote(currentQuiz.target.midi), 35);
        }, correct ? 60 : 180);
      } else if (result === 'wrong' && currentQuiz.target) {
        quizAudioTimerRef.current = setTimeout(() => {
          playNote(currentQuiz.target.midi);
        }, 180);
      }

      if (isMobile) {
        quizAdvanceTimerRef.current = setTimeout(() => {
          startNextQuestion();
        }, 1800);
      }
    },
    [clearQuizTimers, playNote, startNextQuestion]
  );

  const lastStringRef = useRef(0);
  useEffect(() => {
    lastStringRef.current = exercise.strings?.[0] ?? 0;
  }, [exercise]);

  const handlePlayFret = useCallback(
    (string, fret) => {
      lastStringRef.current = string;
      playNote(tuning[string] + fret);
      clearTimeout(pressedTimerRef.current);
      setPressedCoord(`${string}:${fret}`);
      pressedTimerRef.current = setTimeout(() => setPressedCoord(null), 180);

      if (quiz.active && quiz.kind === 'name' && !quiz.answered && quiz.target) {
        const playedMidi = tuning[string] + fret;
        const correct = string === quiz.target.string && playedMidi === quiz.target.midi;
        recordQuizResult(quiz, correct, false);
      }
    },
    [playNote, quiz, recordQuizResult]
  );

  const playOpenAnchor = useCallback(() => {
    const anchorString =
      quiz.active && quiz.target ? quiz.target.string : lastStringRef.current;
    playNote(tuning[anchorString]);
    clearTimeout(pressedTimerRef.current);
    setPressedCoord(`${anchorString}:0`);
    pressedTimerRef.current = setTimeout(() => setPressedCoord(null), 180);
  }, [playNote, quiz.active, quiz.target]);

  const replayCurrentNote = useCallback(() => {
    if (!quiz.active) return;
    if (quiz.anchor && quiz.answered && quiz.target) {
      playNote(quiz.anchor.midi);
      setTimeout(() => playNote(quiz.target.midi), 35);
    } else if (quiz.anchor) {
      playNote(quiz.anchor.midi);
    } else if (quiz.target) {
      playNote(quiz.target.midi);
    }
  }, [playNote, quiz.active, quiz.anchor, quiz.answered, quiz.target]);

  const revealOrAdvance = useCallback(() => {
    if (!quiz.active) return;
    if (quiz.answered) {
      startNextQuestion();
    } else {
      if (!quiz.anchor && quiz.target) playNote(quiz.target.midi);
      recordQuizResult(quiz, false, true);
    }
  }, [playNote, quiz, recordQuizResult, startNextQuestion]);

  const toggleCircles = useCallback(() => {
    setCirclesHidden((prev) => {
      const next = !prev;
      saveCirclesHidden(next);
      return next;
    });
  }, []);

  const toggleOctaveHelper = useCallback(() => {
    setOctaveHelperOn((prev) => {
      const next = !prev;
      saveOctaveHelperOn(next);
      if (!next) setHoveredCoord(null);
      return next;
    });
  }, []);

  const toggleAllPhases = useCallback(() => {
    setOpenPhases((prev) =>
      prev.length === phases.length ? [] : phases.map((_, index) => index)
    );
  }, []);

  const handlePhaseToggle = useCallback((phaseIndex, isOpen) => {
    setOpenPhases((prev) => {
      const has = prev.includes(phaseIndex);
      if (has === isOpen) return prev;
      return isOpen ? [...prev, phaseIndex] : prev.filter((item) => item !== phaseIndex);
    });
  }, []);

  const handleGuidedStep = useCallback(() => {
    if (exIndex + 1 < lesson.exercises.length) {
      selectExercise(exIndex + 1);
      return;
    }
    setLessonComplete(lesson.id, true);
    if (lessonIndex + 1 < allLessons.length) {
      selectLesson(allLessons[lessonIndex + 1].id);
    }
  }, [exIndex, lesson, lessonIndex, selectExercise, selectLesson, setLessonComplete]);

  const guitarPreloadedRef = useRef(false);

  // Lazy-preload acoustic guitar samples on first Guitar tab activation.
  useEffect(() => {
    if (active && !guitarPreloadedRef.current) {
      guitarPreloadedRef.current = true;
      preloadGuitarSamples(setSampleStatus);
    }
  }, [active]);

  // Keep document title in sync with the active lesson.
  useEffect(() => {
    onTitleChange?.(`Lesson ${lesson.id} · Guitar`);
  }, [lesson.id, onTitleChange]);

  // Clean up timers on unmount.
  useEffect(() => {
    return () => {
      clearTimeout(pressedTimerRef.current);
      clearArpeggioTimers();
      clearQuizTimers();
    };
  }, [clearArpeggioTimers, clearQuizTimers]);

  // Sync lesson selection from top-level hash router.
  useEffect(() => {
    if (routeLessonId && routeLessonId !== lessonId) {
      const target = allLessons.find((item) => item.id === routeLessonId);
      if (target) {
        selectLesson(target.id, false);
      }
    }
  }, [lessonId, routeLessonId, selectLesson]);

  // Pause metronome/exercise playback and timers when navigating away from Guitar.
  useEffect(() => {
    if (!active) {
      stopPlayback();
      clearQuizTimers();
    }
  }, [active, clearQuizTimers, stopPlayback]);

  // Cross-tab localStorage completion synchronization.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === COMPLETION_STORAGE_KEY) {
        setCompletionMap(loadCompletionMap());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Invoker command events (--toggle-all on #curriculum).
  useEffect(() => {
    if (!active) return undefined;
    const onCommand = (event) => {
      if (event.command === '--toggle-all' && event.target.id === 'curriculum') {
        toggleAllPhases();
      }
    };

    document.addEventListener('command', onCommand, { capture: true });
    return () => {
      document.removeEventListener('command', onCommand, { capture: true });
    };
  }, [active, toggleAllPhases]);

  // Metronome and fretboard exercise playback loop.
  useEffect(() => {
    if (!playing) return undefined;

    const steps = fretboardModel.playableSteps;
    const runStep = () => {
      const run = transportRunRef.current;
      const nextBeat = (run.beat % 4) + 1;
      let nextLoops = run.loops;

      if (nextBeat === 1 && run.step > 0) {
        nextLoops += 1;
        if (clickMode === 'trainer' && nextLoops % 4 === 0) {
          setBpm((current) => Math.min(180, current + 2));
        }
      }

      run.beat = nextBeat;
      run.loops = nextLoops;
      setTransportPos({ bar: nextLoops + 1, beat: nextBeat });

      if (clickMode !== 'backbeat' || nextBeat === 2 || nextBeat === 4) {
        click(nextBeat === 1 || nextBeat === 2, setSampleStatus);
      }

      if (steps.length > 0) {
        const currentStep = steps[run.step % steps.length];
        if (exercise.steps?.length) {
          setStepIndex(currentStep.stepIndex);
        }
        playStepAudio(currentStep);
      }

      run.step += 1;
    };

    const prevStep =
      steps.length > 0 && transportRunRef.current.step > 0
        ? steps[(transportRunRef.current.step - 1) % steps.length]
        : null;
    const baseMs = 60000 / bpm;
    const delayMs =
      transportRunRef.current.step === 0
        ? 0
        : prevStep?.arpeggiate
          ? Math.max(baseMs, prevStep.notes.length * 150 + 280)
          : baseMs;

    const timer = setTimeout(runStep, delayMs);
    return () => clearTimeout(timer);
  }, [bpm, clickMode, exercise.steps, fretboardModel.playableSteps, playStepAudio, playing, transportPos]);

  // Global keyboard shortcuts (H for circles; 0–9, Shift+0–5, R, Space during active practice).
  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (event) => {
      if (
        ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName) ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const fret = fretFromKeyboardEvent(event);
      if (fret !== null && fret >= 0 && fret <= 15) {
        event.preventDefault();
        const targetString =
          quiz.active && quiz.kind === 'name' && quiz.target
            ? quiz.target.string
            : lastStringRef.current;
        handlePlayFret(targetString, fret);
        return;
      }

      if (event.key.toLowerCase() === 'o') {
        event.preventDefault();
        playOpenAnchor();
        return;
      }

      if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        toggleCircles();
        return;
      }

      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        toggleOctaveHelper();
        return;
      }

      if (!quiz.active) return;

      if (event.code === 'Space') {
        if (['BUTTON', 'SUMMARY', 'A'].includes(event.target.tagName)) return;
        event.preventDefault();
        revealOrAdvance();
      } else if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        replayCurrentNote();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, handlePlayFret, playOpenAnchor, quiz, replayCurrentNote, revealOrAdvance, toggleCircles, toggleOctaveHelper]);

  const lastStep = exIndex === lesson.exercises.length - 1;
  const lastLesson = lessonIndex === allLessons.length - 1;
  const guidedLabel = !lastStep
    ? 'Next story step →'
    : !lastLesson
      ? 'Finish chapter →'
      : completionMap[lesson.id]
        ? 'Curriculum complete ✓'
        : 'Finish chapter ✓';

  const anchorIndicator = quiz.active && quiz.anchor ? quiz.anchor : null;
  const answerIndicator =
    quiz.active && quiz.answered && quiz.target
      ? { target: quiz.target, result: quiz.result }
      : null;

  const showStepStrip =
    exercise.steps?.length > 1 && exercise.displayMode === 'step';
  const doneCount = allLessons.filter((item) => completionMap[item.id]).length;
  const prevLesson = lessonIndex > 0 ? allLessons[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < allLessons.length - 1 ? allLessons[lessonIndex + 1] : null;

  return html`
    <section
      class="route-page guitar-room"
      id="guitarPage"
      data-route-page="guitar"
      hidden=${!active}
    >
      <${PageHeader} />

      <div class="lesson-nav-bar">
        <button
          type="button"
          class="curriculum-toggle ${curriculumOpen ? 'active' : ''}"
          aria-expanded=${String(curriculumOpen)}
          onClick=${() => setCurriculumOpen((open) => !open)}
        >
          ${curriculumOpen ? '✕ Hide curriculum' : '📚 Curriculum'} · ${doneCount}/${allLessons.length}
        </button>
        <div class="lesson-step-nav">
          <button
            type="button"
            class="nav-pill"
            disabled=${!prevLesson}
            onClick=${() => prevLesson && selectLesson(prevLesson.id, true)}
          >
            ← ${prevLesson ? prevLesson.id : 'Start'}
          </button>
          <button
            type="button"
            class="nav-pill"
            disabled=${!nextLesson}
            onClick=${() => nextLesson && selectLesson(nextLesson.id, true)}
          >
            ${nextLesson ? nextLesson.id : 'End'} →
          </button>
        </div>
      </div>

      ${curriculumOpen
        ? html`
            <div class="curriculum-panel">
              <${Curriculum}
                activeLessonId=${lesson.id}
                completionMap=${completionMap}
                openPhases=${openPhases}
                onSelectLesson=${(id) => {
                  selectLesson(id, true);
                  setCurriculumOpen(false);
                }}
                onSetLessonComplete=${setLessonComplete}
                onPhaseToggle=${handlePhaseToggle}
                onToggleAllFallback=${toggleAllPhases}
              />
            </div>
          `
        : null}

      <div class="lesson-flow">
      <article class="card lesson-intro" id="lessonDoc">
        <div class="lesson-head">
          <div>
            <div class="ref">${lesson.phase} · ${lesson.ref}</div>
            <h2 id="playerLesson">${lesson.id} · ${lesson.title}</h2>
            <p id="playerPhase">${lesson.goal}</p>
          </div>
          <button type="button" class="guided" id="guided" onClick=${handleGuidedStep}>
            ${guidedLabel}
          </button>
        </div>

        <section class="doc-section">
          <h3>The idea</h3>
          <ul class="idea-list">
            ${lesson.mental.map((point) => html`<li key=${point}>${point}</li>`)}
          </ul>
        </section>

        <section class="doc-section">
          <div class="section-head-row">
            <h3>See it on the fretboard</h3>
            <span class="muted diagram-hint">Click any diagram to hear it</span>
          </div>
          <${LessonDiagrams}
            lesson=${lesson}
            exercise=${exercise}
            stepIndex=${stepIndex}
            keyPc=${keyPc}
            onPlayNotes=${playDiagramNotes}
            onSelectStep=${selectStep}
          />
        </section>
      </article>

      <section class="card player">

        <div
          class="exercise-tabs ${lesson.exercises.length > 1 ? 'visible' : ''}"
          id="exerciseTabs"
          role="tablist"
          aria-label="Lesson exercises"
        >
          ${lesson.exercises.length > 1
            ? lesson.exercises.map(
                (item, idx) => html`
                  <button
                    key=${item.name}
                    type="button"
                    role="tab"
                    aria-selected=${String(idx === exIndex)}
                    class="exercise-tab ${idx === exIndex ? 'active' : ''}"
                    onClick=${() => selectExercise(idx)}
                  >
                    ${idx + 1}. ${item.name}
                  </button>
                `
              )
            : null}
        </div>

        <div class="now">
          <div>
            <div class="now-label">Now loaded</div>
            <h3 id="nowName">${exercise.name}</h3>
            <p id="nowDescription">${exercise.description}</p>
          </div>
          <button
            type="button"
            class="play ${playing ? 'active' : ''}"
            id="play"
            aria-label=${playing ? 'Pause exercise' : 'Play exercise'}
            onClick=${() => (playing ? stopPlayback() : setPlaying(true))}
          >
            ${playing ? 'Ⅱ' : '▶'}
          </button>
        </div>

        <div class="transport" id="transport" hidden=${foundation}>
          <div class="lcd">
            <span>
              <small>BAR</small>
              <b id="bar">${transportPos.bar}</b>
            </span>
            <span>
              <small>BEAT</small>
              <b id="beat">${transportPos.beat || 1}</b>
            </span>
            <span>
              <small>DIV</small>
              <b id="division">1</b>
            </span>
            <div class="beat-dots" id="beatDots">
              ${[1, 2, 3, 4].map(
                (dot) => html`
                  <i
                    key=${dot}
                    class="beat ${playing && transportPos.beat === dot ? 'on' : ''}"
                  ></i>
                `
              )}
            </div>
          </div>

          <div class="tempo">
            <button
              type="button"
              id="tempoDown"
              aria-label="Decrease tempo"
              onClick=${() => setBpm((value) => Math.max(40, value - 1))}
            >
              −
            </button>
            <span id="tempoValue">${bpm} BPM</span>
            <button
              type="button"
              id="tempoUp"
              aria-label="Increase tempo"
              onClick=${() => setBpm((value) => Math.min(180, value + 1))}
            >
              +
            </button>
          </div>

          <button
            type="button"
            class="mode-btn ${clickMode === 'standard' ? 'active' : ''}"
            data-click="standard"
            onClick=${() => setClickMode('standard')}
          >
            Count 1·2·3·4
          </button>
          <button
            type="button"
            class="mode-btn ${clickMode === 'backbeat' ? 'active' : ''}"
            data-click="backbeat"
            hidden=${lessonIndex < KEY_START_INDEX}
            onClick=${() => setClickMode('backbeat')}
          >
            Backbeat 2 & 4
          </button>
          <button
            type="button"
            class="mode-btn ${clickMode === 'trainer' ? 'active' : ''}"
            data-click="trainer"
            hidden=${lessonIndex < TRAINER_START_INDEX}
            onClick=${() => setClickMode('trainer')}
          >
            Speed trainer
          </button>
        </div>

        <div class="toolbar" id="toolbar" hidden=${foundation || !exercise.transposable}>
          <span class="toolbar-group" id="keyControls">
            <label for="key">Key</label>
            <select
              id="key"
              value=${String(keyPc)}
              onChange=${(event) => setKeyPc(Number(event.currentTarget.value))}
            >
              ${notes.map(
                (name, index) => html`<option key=${name} value=${String(index)}>${name}</option>`
              )}
            </select>
            <button
              type="button"
              class="tiny"
              id="downKey"
              onClick=${() => setKeyPc((value) => (value + 11) % 12)}
            >
              − st
            </button>
            <button
              type="button"
              class="tiny"
              id="upKey"
              onClick=${() => setKeyPc((value) => (value + 1) % 12)}
            >
              + st
            </button>
          </span>
        </div>

        ${showStepStrip
          ? html`
              <div class="step-strip" role="tablist" aria-label="Shape steps">
                ${exercise.steps.map(
                  (st, idx) => html`
                    <button
                      key=${`${st.label}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected=${String(idx === stepIndex)}
                      class="step-chip ${idx === stepIndex ? 'active' : ''}"
                      onClick=${() => selectStep(idx)}
                    >
                      ${st.label || `Step ${idx + 1}`}
                    </button>
                  `
                )}
              </div>
            `
          : null}

        <${Fretboard}
          model=${fretboardModel}
          circlesHidden=${circlesHidden}
          pressedCoord=${pressedCoord}
          flashedNoteIds=${flashedNoteIds}
          hoverHelper=${hoverHelper}
          anchorIndicator=${anchorIndicator}
          answerIndicator=${answerIndicator}
          onPlayFret=${handlePlayFret}
          onHoverFret=${setHoveredCoord}
        />

        ${(() => {
          const types = circlesHidden
            ? new Set()
            : new Set(fretboardModel.theoryNotes.map((n) => n.type));
          const showColors = types.size > 1;
          return html`
            <div class="fretboard-bar" id="practiceGuide">
              <div class="fretboard-legend" aria-label="Fretboard legend">
                ${showColors
                  ? html`
                      ${types.has('root')
                        ? html`<span class="legend-chip"><i class="swatch root"></i>Root (1)</span>`
                        : null}
                      ${types.has('chord')
                        ? html`<span class="legend-chip"><i class="swatch chord"></i>Chord (3·5·7)</span>`
                        : null}
                      ${types.has('scale')
                        ? html`<span class="legend-chip"><i class="swatch scale"></i>Scale (2·4·6)</span>`
                        : null}
                    `
                  : foundation
                    ? html`<span><strong>Your job:</strong> ${foundationHelp[lesson.id]}</span>`
                    : null}
              </div>

              <div class="fretboard-toggles">
                ${lessonIndex >= LABEL_START_INDEX
                  ? html`
                      <button
                        type="button"
                        class="board-toggle"
                        id="labelMode"
                        title=${LABEL_MODES[labelIndex].help}
                        onClick=${() => setLabelIndex((value) => (value + 1) % LABEL_MODES.length)}
                      >
                        Labels: <b>${LABEL_MODES[labelIndex].name}</b>
                      </button>
                    `
                  : null}
                <button
                  type="button"
                  class="board-toggle"
                  id="circleToggle"
                  aria-pressed=${String(circlesHidden)}
                  title="Hide or show fretboard note circles (H)"
                  onClick=${toggleCircles}
                >
                  ${circlesHidden ? '👁 Show circles · H' : '👁 Hide circles · H'}
                </button>
                <button
                  type="button"
                  class="board-toggle"
                  id="octaveHelperToggle"
                  aria-pressed=${String(octaveHelperOn)}
                  title="Hover any fret to trace its octave chain across strings (+2 / +3 B-shift) (M)"
                  onClick=${toggleOctaveHelper}
                >
                  ${octaveHelperOn ? '🔗 Octaves on · M' : '🔗 Octaves · M'}
                </button>
              </div>
            </div>
          `;
        })()}

        <${LessonPractice}
          quiz=${quiz}
          onTogglePractice=${togglePractice}
          onPlayOpenAnchor=${playOpenAnchor}
          onReplay=${replayCurrentNote}
        />

      </section>

      <section class="card lesson-outro">
        <div class="outro-grid">
          <div class="outro-block">
            <h3>What your hands should feel</h3>
            <div class="cue"><strong>Stay relaxed.</strong> ${lesson.cue}</div>
          </div>
          <div class="outro-block">
            <h3>Finish this chapter</h3>
            <label class="checkpoint" for="complete">
              <input
                type="checkbox"
                id="complete"
                checked=${Boolean(completionMap[lesson.id])}
                onChange=${(event) => setLessonComplete(lesson.id, event.currentTarget.checked)}
              />
              <span>${lesson.mastery}</span>
            </label>
          </div>
        </div>

        <div class="audio-footer">
          <span class="muted sample-status ${sampleStatus.state}" id="sampleStatus">
            ${sampleStatus.text}
          </span>
          <a
            class="muted sample-credit"
            href="https://github.com/nbrosowsky/tonejs-instruments"
            target="_blank"
            rel="noreferrer"
          >
            Tone.js Instruments · CC BY 3.0
          </a>
        </div>
      </section>
    </div>
    </section>
  `;
}
