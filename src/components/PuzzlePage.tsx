import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import {
  createEmptyBoard,
  eraseCell,
  finalizeCharacterPlacement,
  getNextUnplacedCharacterId,
  getPlacements,
  hasBoardContent,
  setCellEliminated,
  submitBoard,
  tapGuestTile,
  toggleTileMarkOrClearPlacement,
} from '../game/board';
import type { BoardTransition, SubmissionResult } from '../game/board';
import { getClueHighlights, getRowColConflicts, getTile } from '../game/solver';
import type { BoardState, CharacterId, PuzzleDef } from '../game/types';
import { getCharacterColors, getRoomLabelCoords } from '../ui/presentation';
import type { ToolMode } from '../ui/presentation';
import { getRoomFloorSprites } from '../ui/sprites';
import { Board } from './Board';
import type { FinalizeRipple } from './Board';
import { SuspectPanel } from './SuspectPanel';
import { Toolbar } from './Toolbar';
import { SolvedBanner } from './SolvedBanner';
import { ResetModal } from './ResetModal';

interface PuzzlePageProps {
  puzzle: PuzzleDef;
  onBack: () => void;
  onSolved: (puzzleId: string) => void;
  onNextCase?: () => void;
}

export function PuzzlePage(props: PuzzlePageProps) {
  const puzzle = props.puzzle;
  const roomFloorSprites = getRoomFloorSprites(puzzle);
  const roomLabelCoords = getRoomLabelCoords(puzzle);
  const characterColors = getCharacterColors(puzzle);

  const [board, setBoard] = createSignal<BoardState>(createEmptyBoard());
  const [history, setHistory] = createSignal<BoardState[]>([]);
  const [selectedCharId, setSelectedCharId] = createSignal<CharacterId | null>(
    puzzle.characters[0]?.id ?? null,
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
  for (const room of puzzle.rooms) {
    roomNameById[room.id] = room.name;
  }

  const placements = createMemo(() => getPlacements(puzzle, board()));
  const placedRooms = createMemo<Partial<Record<CharacterId, string>>>(() => {
    const map: Partial<Record<CharacterId, string>> = {};
    for (const [charId, coord] of Object.entries(placements())) {
      if (!coord) continue;
      const tile = getTile(puzzle, coord.row, coord.col);
      if (tile) {
        map[charId] = roomNameById[tile.roomId] ?? tile.roomId;
      }
    }
    return map;
  });
  const placedCount = createMemo(() => Object.keys(placements()).length);
  const canReset = createMemo(() => hasBoardContent(board()));
  const canSubmit = createMemo(() => placedCount() === puzzle.characters.length);
  const conflicts = createMemo(() => getRowColConflicts(placements()));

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
    return charId ? getClueHighlights(puzzle, charId) : null;
  });

  const syncSelectionForBoard = (
    nextBoard: BoardState,
    afterCharacterId?: CharacterId | null,
  ) => {
    const nextPlacements = getPlacements(puzzle, nextBoard);
    const currentSel = selectedCharId();
    if (currentSel == null || nextPlacements[currentSel]) {
      setSelectedCharId(
        getNextUnplacedCharacterId(puzzle, nextBoard, afterCharacterId ?? currentSel),
      );
    }
    const currentHover = hoveredCharId();
    if (currentHover && nextPlacements[currentHover]) {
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

  const handleCellTap = (row: number, col: number) => {
    const charId = selectedCharId();
    if (!charId) return;
    applyTransition(tapGuestTile(puzzle, board(), row, col, charId));
  };

  const handleCellFinalize = (row: number, col: number) => {
    const charId = selectedCharId();
    if (!charId) return;
    const transition = finalizeCharacterPlacement(
      puzzle,
      board(),
      row,
      col,
      charId,
    );
    applyTransition(transition, true, charId);
    if (transition.changed) {
      clearRipple();
      rippleCounter += 1;
      setFinalizeRipple({
        id: rippleCounter,
        origin: { row, col },
        eliminatedKeys: new Set(transition.autoEliminatedKeys ?? []),
      });
      rippleTimer = window.setTimeout(() => {
        rippleTimer = null;
        setFinalizeRipple(null);
      }, 720);
    }
  };

  const handleCellDragPaint = (
    row: number,
    col: number,
    action: 'eliminate-add' | 'eliminate-remove' | 'erase',
    isFirstInStroke: boolean,
  ) => {
    if (action === 'eliminate-add') {
      applyTransition(setCellEliminated(puzzle, board(), row, col, true), isFirstInStroke);
      return;
    }
    if (action === 'eliminate-remove') {
      applyTransition(setCellEliminated(puzzle, board(), row, col, false), isFirstInStroke);
      return;
    }
    applyTransition(eraseCell(puzzle, board(), row, col), isFirstInStroke);
  };

  const handleCellRightClick = (row: number, col: number) => {
    applyTransition(toggleTileMarkOrClearPlacement(puzzle, board(), row, col));
  };

  const handleSelectCharacter = (id: CharacterId) => {
    if (placements()[id]) return;
    setSelectedCharId(id);
    if (toolMode() !== 'add') {
      setToolMode('add');
    }
  };

  const handleSubmit = () => {
    const result = submitBoard(puzzle, board());
    setSubmission(result);
    if (result.status === 'solved') {
      props.onSolved(puzzle.id);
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
    setSelectedCharId(puzzle.characters[0]?.id ?? null);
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
      setToolMode('eliminate');
      return;
    }
    if (key === 'e' && !e.shiftKey) {
      setToolMode('erase');
      return;
    }

    const num = Number(key);
    if (num >= 1 && num <= puzzle.characters.length) {
      handleSelectCharacter(puzzle.characters[num - 1].id);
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
              Case #{puzzle.number} · {puzzle.size}×{puzzle.size} · {puzzle.difficulty}
            </span>
          </div>
          <h1 class="case-title">{puzzle.title}</h1>
          <p class="case-subtitle">{puzzle.subtitle}</p>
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
              <strong>One per row &amp; column:</strong> Finalize all {puzzle.characters.length}{' '}
              guests on the {puzzle.size}×{puzzle.size} map with exactly one person in each row and
              each column.
            </li>
            <li>
              <strong>Every clue is true:</strong> Use room boundaries, standable items (chairs,
              rugs), and blocked fixtures to deduce each spot. &ldquo;Beside&rdquo; means directly
              up, down, left, or right in the same room.
            </li>
            <li>
              <strong>Find the killer:</strong> The victim was alone in a room with the murderer.
            </li>
            <li>
              <strong>Controls:</strong> Click a tile to toggle a note; <strong>press &amp; hold</strong>{' '}
              to finalize the selected guest. Right-click any tile to toggle ×. Click{' '}
              <strong>Submit</strong> once all {puzzle.characters.length} guests are finalized.
            </li>
          </ol>
        </section>
      </Show>

      <Show when={solvedOutcome()}>
        {(solved) => (
          <SolvedBanner
            killer={solved().killer}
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
                ? 'Row or column conflict: only one person can occupy each row and each column.'
                : `Not quite — ${incorrect().correctCount} of ${incorrect().totalCount} guests are in the right spot.`}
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
            placedCount={placedCount()}
            totalCount={puzzle.characters.length}
            onSelectMode={setToolMode}
            onUndo={handleUndo}
            onRequestReset={() => setShowResetModal(true)}
            onSubmit={handleSubmit}
          />

          <Board
            puzzle={puzzle}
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
            solvedKillerId={solvedOutcome()?.killer.id ?? null}
            solvedVictimId={solvedOutcome()?.victim.id ?? null}
            onCellTap={handleCellTap}
            onCellFinalize={handleCellFinalize}
            onCellDragPaint={handleCellDragPaint}
            onCellRightClick={handleCellRightClick}
          />
        </div>

        <SuspectPanel
          characters={puzzle.characters}
          characterColors={characterColors}
          selectedCharId={selectedCharId()}
          placedRooms={placedRooms()}
          solvedKillerId={solvedOutcome()?.killer.id ?? null}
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
