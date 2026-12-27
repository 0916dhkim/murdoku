import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import { case01 } from './game/puzzles/case01';
import {
  createEmptyBoard,
  eraseCell,
  finalizeCharacterPlacement,
  getPlacements,
  removeCharacterPlacement,
  setCellEliminated,
  submitBoard,
  tapGuestTile,
  toggleTileMarkOrClearPlacement,
} from './game/board';
import type { BoardTransition, SubmissionResult } from './game/board';
import { getClueHighlights, getRowColConflicts, getTile } from './game/solver';
import type { BoardState, CharacterId } from './game/types';
import {
  getCharacterColors,
  getRoomLabelCoords,
} from './ui/presentation';
import type { ToolMode } from './ui/presentation';
import { getLegendFeatureSprite, getRoomFloorSprites } from './ui/sprites';
import { Board } from './components/Board';
import type { FinalizeRipple } from './components/Board';
import { SuspectPanel } from './components/SuspectPanel';
import { Toolbar } from './components/Toolbar';
import { SolvedBanner } from './components/SolvedBanner';
import { TileSprite } from './components/TileSprite';

export function App() {
  const puzzle = case01;
  const roomFloorSprites = getRoomFloorSprites(puzzle);
  const roomLabelCoords = getRoomLabelCoords(puzzle);
  const characterColors = getCharacterColors(puzzle);

  const [board, setBoard] = createSignal<BoardState>(createEmptyBoard());
  const [history, setHistory] = createSignal<BoardState[]>([]);
  const [selectedCharId, setSelectedCharId] = createSignal<CharacterId>(
    puzzle.characters[0].id,
  );
  const [hoveredCharId, setHoveredCharId] = createSignal<CharacterId | null>(null);
  const [toolMode, setToolMode] = createSignal<ToolMode>('add');
  const [submission, setSubmission] = createSignal<SubmissionResult | null>(null);
  const [finalizeRipple, setFinalizeRipple] = createSignal<FinalizeRipple | null>(null);
  const [showRules, setShowRules] = createSignal(false);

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

  const applyTransition = (transition: BoardTransition, recordHistory = true) => {
    if (!transition.changed) return;
    if (recordHistory) {
      const prev = board();
      setHistory((h) => [...h.slice(-99), prev]);
    }
    setSubmission(null);
    setBoard(transition.board);
  };

  const handleCellTap = (row: number, col: number) => {
    applyTransition(tapGuestTile(puzzle, board(), row, col, selectedCharId()));
  };

  const handleCellFinalize = (row: number, col: number) => {
    const transition = finalizeCharacterPlacement(
      puzzle,
      board(),
      row,
      col,
      selectedCharId(),
    );
    applyTransition(transition);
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
    setSelectedCharId(id);
    if (toolMode() !== 'add') {
      setToolMode('add');
    }
  };

  const handleRemovePlacement = (charId: CharacterId) => {
    applyTransition(removeCharacterPlacement(board(), charId));
  };

  const handleSubmit = () => {
    setSubmission(submitBoard(puzzle, board()));
  };

  const handleUndo = () => {
    const h = history();
    if (h.length === 0) return;
    const previous = h[h.length - 1];
    clearRipple();
    setHistory(h.slice(0, -1));
    setSubmission(null);
    setBoard(previous);
  };

  const handleReset = () => {
    if (Object.keys(board()).length > 0) {
      setHistory((h) => [...h.slice(-99), board()]);
    }
    clearRipple();
    setSubmission(null);
    setBoard(createEmptyBoard());
  };

  const handleKeyDown = (e: KeyboardEvent) => {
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
          <div class="case-kicker">Case #{puzzle.number} · 6×6 Logic Mystery</div>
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
              <strong>One per row &amp; column:</strong> Finalize all six guests on the 6×6 map
              with exactly one person in each row and each column.
            </li>
            <li>
              <strong>Every clue is true:</strong> Use room boundaries, standable items (chairs,
              rugs), and blocked fixtures (desk, table, fireplace, fountain) to deduce each spot.
              &ldquo;Beside&rdquo; means directly up, down, left, or right in the same room.
            </li>
            <li>
              <strong>Find the killer:</strong> The victim was alone in a room with the murderer.
            </li>
            <li>
              <strong>Controls:</strong> Click a tile to toggle a note; <strong>press &amp; hold</strong>{' '}
              to finalize the selected guest. Right-click any tile to toggle ×. Click{' '}
              <strong>Submit</strong> once all six guests are finalized.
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
            canSubmit={canSubmit()}
            isSolved={Boolean(solvedOutcome())}
            placedCount={placedCount()}
            totalCount={puzzle.characters.length}
            onSelectMode={setToolMode}
            onUndo={handleUndo}
            onReset={handleReset}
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

          <div class="map-legend" aria-label="Map legend">
            <div class="legend-group">
              <span class="legend-heading">Standable</span>
              <span class="legend-item">
                <TileSprite sprite={getLegendFeatureSprite('chair')} class="legend-sprite" /> Chair
              </span>
              <span class="legend-item">
                <TileSprite sprite={getLegendFeatureSprite('rug')} class="legend-sprite" /> Rug
              </span>
            </div>
            <div class="legend-group">
              <span class="legend-heading">Blocked</span>
              <span class="legend-item">
                <TileSprite sprite={getLegendFeatureSprite('desk')} class="legend-sprite" /> Desk
              </span>
              <span class="legend-item">
                <TileSprite sprite={getLegendFeatureSprite('table')} class="legend-sprite" /> Dining
                Table
              </span>
              <span class="legend-item">
                <TileSprite sprite={getLegendFeatureSprite('fireplace')} class="legend-sprite" />{' '}
                Fireplace
              </span>
              <span class="legend-item">
                <TileSprite sprite={getLegendFeatureSprite('fountain')} class="legend-sprite" />{' '}
                Fountain
              </span>
            </div>
          </div>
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
          onRemovePlacement={handleRemovePlacement}
        />
      </main>
    </div>
  );
}
