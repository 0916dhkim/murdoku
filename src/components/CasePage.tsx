import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import {
  createEmptyBoard,
  eraseSquare,
  finalizeCharacter,
  getFinalizedMap,
  getNextUnfinalizedCharacterId,
  hasBoardContent,
  setSquareCrossedOut,
  submitBoard,
  tapCharacterSquare,
  toggleSquareCrossOutOrUnfinalize,
} from '../game/board';
import type { BoardTransition, SubmissionResult } from '../game/board';
import { getClueHighlights, getRowColConflicts, getSquare } from '../game/solver';
import type { BoardState, CaseDef, CharacterId } from '../game/types';
import { getCharacterColors, getRoomLabelCoords } from '../ui/presentation';
import type { ToolMode } from '../ui/presentation';
import { getRoomFloorSprites } from '../ui/sprites';
import { Board } from './Board';
import type { FinalizeRipple } from './Board';
import { CharacterPanel } from './CharacterPanel';
import { Toolbar } from './Toolbar';
import { SolvedBanner } from './SolvedBanner';
import { ResetModal } from './ResetModal';

interface CasePageProps {
  caseDef: CaseDef;
  onBack: () => void;
  onSolved: (caseId: string) => void;
  onNextCase?: () => void;
}

export function CasePage(props: CasePageProps) {
  const caseDef = props.caseDef;
  const roomFloorSprites = getRoomFloorSprites(caseDef);
  const roomLabelCoords = getRoomLabelCoords(caseDef);
  const characterColors = getCharacterColors(caseDef);

  const [board, setBoard] = createSignal<BoardState>(createEmptyBoard());
  const [history, setHistory] = createSignal<BoardState[]>([]);
  const [selectedCharId, setSelectedCharId] = createSignal<CharacterId | null>(
    caseDef.characters[0]?.id ?? null,
  );
  const [hoveredCharId, setHoveredCharId] = createSignal<CharacterId | null>(null);
  const [toolMode, setToolMode] = createSignal<ToolMode>('add');
  const [submission, setSubmission] = createSignal<SubmissionResult | null>(null);
  const [finalizeRipple, setFinalizeRipple] = createSignal<FinalizeRipple | null>(null);
  const [showRules, setShowRules] = createSignal(false);
  const [showResetModal, setShowResetModal] = createSignal(false);

  let rippleCounter = 0;
  let rippleTimer: number | null = null;
  const clearRipple = () => {
    if (rippleTimer != null) {
      window.clearTimeout(rippleTimer);
      rippleTimer = null;
    }
    setFinalizeRipple(null);
  };
  onCleanup(clearRipple);

  const roomNameById: Record<string, string> = {};
  for (const room of caseDef.rooms) {
    roomNameById[room.id] = room.name;
  }

  const finalizedMap = createMemo(() => getFinalizedMap(caseDef, board()));
  const finalizedRooms = createMemo<Partial<Record<CharacterId, string>>>(() => {
    const map: Partial<Record<CharacterId, string>> = {};
    for (const [charId, coord] of Object.entries(finalizedMap())) {
      if (!coord) continue;
      const square = getSquare(caseDef, coord.row, coord.col);
      if (square) {
        map[charId] = roomNameById[square.roomId] ?? square.roomId;
      }
    }
    return map;
  });
  const finalizedCount = createMemo(() => Object.keys(finalizedMap()).length);
  const canReset = createMemo(() => hasBoardContent(board()));
  const canSubmit = createMemo(() => finalizedCount() === caseDef.characters.length);
  const conflicts = createMemo(() => getRowColConflicts(finalizedMap()));

  const solvedOutcome = createMemo(() => {
    const res = submission();
    return res?.status === 'solved' ? res.outcome : null;
  });

  const activeHighlightCharId = createMemo<CharacterId | null>(() => {
    if (solvedOutcome()) return null;
    return hoveredCharId() ?? selectedCharId();
  });

  const clueHighlights = createMemo(() => {
    const charId = activeHighlightCharId();
    return charId ? getClueHighlights(caseDef, charId) : null;
  });

  const syncSelectionForBoard = (
    nextBoard: BoardState,
    afterCharacterId?: CharacterId | null,
  ) => {
    const nextFinalized = getFinalizedMap(caseDef, nextBoard);
    const currentSel = selectedCharId();
    if (currentSel == null || nextFinalized[currentSel]) {
      setSelectedCharId(
        getNextUnfinalizedCharacterId(caseDef, nextBoard, afterCharacterId ?? currentSel),
      );
    }
    const currentHover = hoveredCharId();
    if (currentHover && nextFinalized[currentHover]) {
      setHoveredCharId(null);
    }
  };

  const applyTransition = (
    transition: BoardTransition,
    recordHistory = true,
    afterCharacterId?: CharacterId | null,
  ) => {
    if (!transition.changed) return;
    if (recordHistory) {
      const prev = board();
      setHistory((h) => [...h.slice(-99), prev]);
    }
    setSubmission(null);
    setBoard(transition.board);
    syncSelectionForBoard(transition.board, afterCharacterId);
  };

  const handleSquareTap = (row: number, col: number) => {
    const charId = selectedCharId();
    if (!charId) return;
    applyTransition(tapCharacterSquare(caseDef, board(), row, col, charId));
  };

  const handleSquareFinalize = (row: number, col: number) => {
    const charId = selectedCharId();
    if (!charId) return;
    const transition = finalizeCharacter(caseDef, board(), row, col, charId);
    applyTransition(transition, true, charId);
    if (transition.changed) {
      clearRipple();
      rippleCounter += 1;
      setFinalizeRipple({
        id: rippleCounter,
        origin: { row, col },
        crossedOutKeys: new Set(transition.autoCrossedOutKeys ?? []),
      });
      rippleTimer = window.setTimeout(() => {
        rippleTimer = null;
        setFinalizeRipple(null);
      }, 720);
    }
  };

  const handleSquareDragPaint = (
    row: number,
    col: number,
    action: 'cross-out-add' | 'cross-out-remove' | 'erase',
    isFirstInStroke: boolean,
  ) => {
    if (action === 'cross-out-add') {
      applyTransition(setSquareCrossedOut(caseDef, board(), row, col, true), isFirstInStroke);
      return;
    }
    if (action === 'cross-out-remove') {
      applyTransition(setSquareCrossedOut(caseDef, board(), row, col, false), isFirstInStroke);
      return;
    }
    applyTransition(eraseSquare(caseDef, board(), row, col), isFirstInStroke);
  };

  const handleSquareRightClick = (row: number, col: number) => {
    applyTransition(toggleSquareCrossOutOrUnfinalize(caseDef, board(), row, col));
  };

  const handleSelectCharacter = (id: CharacterId) => {
    if (finalizedMap()[id]) return;
    setSelectedCharId(id);
    if (toolMode() !== 'add') {
      setToolMode('add');
    }
  };

  const handleSubmit = () => {
    const result = submitBoard(caseDef, board());
    setSubmission(result);
    if (result.status === 'solved') {
      props.onSolved(caseDef.id);
    }
  };

  const handleUndo = () => {
    const h = history();
    if (h.length === 0) return;
    const previous = h[h.length - 1];
    clearRipple();
    setHistory(h.slice(0, -1));
    setSubmission(null);
    setBoard(previous);
    syncSelectionForBoard(previous);
  };

  const handleReset = () => {
    if (hasBoardContent(board())) {
      setHistory((h) => [...h.slice(-99), board()]);
    }
    clearRipple();
    setSubmission(null);
    setShowResetModal(false);
    const empty = createEmptyBoard();
    setBoard(empty);
    setSelectedCharId(caseDef.characters[0]?.id ?? null);
    setHoveredCharId(null);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (showResetModal()) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const key = e.key.toLowerCase();
    if (key === 'a') {
      setToolMode('add');
      return;
    }
    if (key === 'x') {
      setToolMode('cross-out');
      return;
    }
    if (key === 'e' && !e.shiftKey) {
      setToolMode('erase');
      return;
    }

    const num = Number(key);
    if (num >= 1 && num <= caseDef.characters.length) {
      handleSelectCharacter(caseDef.characters[num - 1].id);
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  onCleanup(() => window.removeEventListener('keydown', handleKeyDown));

  return (
    <div class="app-shell">
      <header class="app-header">
        <div class="case-heading">
          <div class="case-nav-row">
            <button type="button" class="back-link" onClick={props.onBack}>
              ← All Cases
            </button>
            <span class="case-kicker">
              Case #{caseDef.number} · {caseDef.size}×{caseDef.size} · {caseDef.difficulty}
            </span>
          </div>
          <h1 class="case-title">{caseDef.title}</h1>
          <p class="case-subtitle">{caseDef.subtitle}</p>
        </div>
        <button
          type="button"
          class="action-btn rules-toggle"
          aria-expanded={showRules()}
          onClick={() => setShowRules((v) => !v)}
        >
          {showRules() ? 'Hide Rules' : 'How to Play'}
        </button>
      </header>

      <Show when={showRules()}>
        <section class="rules-drawer" aria-label="How to play">
          <ol class="rules-list">
            <li>
              <strong>One per row &amp; column:</strong> Finalize all {caseDef.characters.length}{' '}
              characters on the {caseDef.size}×{caseDef.size} board with exactly one character in
              each row and each column.
            </li>
            <li>
              <strong>Every clue is true:</strong> Use room walls, standable objects (chairs,
              rugs), and blocked objects to deduce each square. &ldquo;Beside&rdquo; means directly
              up, down, left, or right in the same room.
            </li>
            <li>
              <strong>Find the murderer:</strong> The victim was alone in a room with the murderer.
            </li>
            <li>
              <strong>Controls:</strong> Tap a square to toggle a note; <strong>press &amp; hold</strong>{' '}
              to finalize the selected character. Right-click any square to cross out (×). Click{' '}
              <strong>Submit</strong> once all {caseDef.characters.length} characters are finalized.
            </li>
          </ol>
        </section>
      </Show>

      <Show when={solvedOutcome()}>
        {(solved) => (
          <SolvedBanner
            murderer={solved().murderer}
            victim={solved().victim}
            room={solved().room}
            characterColors={characterColors}
            onReset={handleReset}
            onNextCase={props.onNextCase}
            onAllCases={props.onBack}
          />
        )}
      </Show>

      <Show when={submission()?.status === 'incorrect' ? submission() : null}>
        {(res) => {
          const incorrect = () => res() as Extract<SubmissionResult, { status: 'incorrect' }>;
          return (
            <div class="status-notice" role="status" aria-live="polite">
              {incorrect().hasRowColConflict
                ? 'Row or column conflict: only one character can occupy each row and each column.'
                : `Not quite — ${incorrect().correctCount} of ${incorrect().totalCount} characters are on the right square.`}
            </div>
          );
        }}
      </Show>

      <main class="workspace">
        <div class="board-column">
          <Toolbar
            toolMode={toolMode()}
            canUndo={history().length > 0}
            canReset={canReset()}
            canSubmit={canSubmit()}
            isSolved={Boolean(solvedOutcome())}
            finalizedCount={finalizedCount()}
            totalCount={caseDef.characters.length}
            onSelectMode={setToolMode}
            onUndo={handleUndo}
            onRequestReset={() => setShowResetModal(true)}
            onSubmit={handleSubmit}
          />

          <Board
            caseDef={caseDef}
            board={board()}
            roomFloorSprites={roomFloorSprites}
            roomLabelCoords={roomLabelCoords}
            characterColors={characterColors}
            selectedCharId={selectedCharId()}
            activeHighlightCharId={activeHighlightCharId()}
            clueHighlights={clueHighlights()}
            finalizeRipple={finalizeRipple()}
            toolMode={toolMode()}
            conflicts={conflicts()}
            solvedMurdererId={solvedOutcome()?.murderer.id ?? null}
            solvedVictimId={solvedOutcome()?.victim.id ?? null}
            onSquareTap={handleSquareTap}
            onSquareFinalize={handleSquareFinalize}
            onSquareDragPaint={handleSquareDragPaint}
            onSquareRightClick={handleSquareRightClick}
          />
        </div>

        <CharacterPanel
          characters={caseDef.characters}
          generalClues={caseDef.generalClues}
          characterColors={characterColors}
          selectedCharId={selectedCharId()}
          finalizedRooms={finalizedRooms()}
          solvedMurdererId={solvedOutcome()?.murderer.id ?? null}
          solvedVictimId={solvedOutcome()?.victim.id ?? null}
          onSelectCharacter={handleSelectCharacter}
          onHoverCharacter={setHoveredCharId}
        />
      </main>

      <Show when={showResetModal()}>
        <ResetModal
          onCancel={() => setShowResetModal(false)}
          onConfirm={handleReset}
        />
      </Show>
    </div>
  );
}
