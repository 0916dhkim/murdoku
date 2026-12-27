import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import { case01 } from './game/puzzles/case01';
import {
  createEmptyBoard,
  eraseCell,
  getPlacements,
  getSolvedOutcome,
  removeCharacterPlacement,
  setCellEliminated,
  toggleCharacterNote,
  toggleCharacterPlacement,
  toggleTileMarkOrClearPlacement,
} from './game/board';
import type { BoardTransition } from './game/board';
import { getClueHighlights, getRowColConflicts, getTile, validatePlacements } from './game/solver';
import type { BoardState, CharacterId } from './game/types';
import {
  getCharacterColors,
  getRoomColors,
  getRoomLabelCoords,
} from './ui/presentation';
import type { ToolMode } from './ui/presentation';
import { Board } from './components/Board';
import { SuspectPanel } from './components/SuspectPanel';
import { Toolbar } from './components/Toolbar';
import { SolvedBanner } from './components/SolvedBanner';
import { FeatureIcon } from './components/FeatureIcon';

export function App() {
  const puzzle = case01;
  const roomColors = getRoomColors(puzzle);
  const roomLabelCoords = getRoomLabelCoords(puzzle);
  const characterColors = getCharacterColors(puzzle);

  const [board, setBoard] = createSignal<BoardState>(createEmptyBoard());
  const [history, setHistory] = createSignal<BoardState[]>([]);
  const [selectedCharId, setSelectedCharId] = createSignal<CharacterId>(
    puzzle.characters[0].id,
  );
  const [hoveredCharId, setHoveredCharId] = createSignal<CharacterId | null>(null);
  const [toolMode, setToolMode] = createSignal<ToolMode>('place');
  const [checkedClues, setCheckedClues] = createSignal<Record<CharacterId, boolean>>({});
  const [showRules, setShowRules] = createSignal(false);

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
  const conflicts = createMemo(() => getRowColConflicts(placements()));
  const validation = createMemo(() => validatePlacements(puzzle, placements()));
  const solvedOutcome = createMemo(() => getSolvedOutcome(puzzle, board()));
  const clueHighlights = createMemo(() => {
    const hovered = hoveredCharId();
    return hovered ? getClueHighlights(puzzle, hovered) : null;
  });

  const applyTransition = (transition: BoardTransition, recordHistory = true) => {
    if (!transition.changed) return;
    if (recordHistory) {
      const prev = board();
      setHistory((h) => [...h.slice(-99), prev]);
    }
    setBoard(transition.board);
  };

  const handleCellPrimaryAction = (row: number, col: number) => {
    const mode = toolMode();
    const charId = selectedCharId();

    if (mode === 'place') {
      applyTransition(toggleCharacterPlacement(puzzle, board(), row, col, charId));
      return;
    }

    if (mode === 'note') {
      applyTransition(toggleCharacterNote(puzzle, board(), row, col, charId));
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
    if (toolMode() === 'eliminate' || toolMode() === 'erase') {
      setToolMode('place');
    }
  };

  const handleRemovePlacement = (charId: CharacterId) => {
    applyTransition(removeCharacterPlacement(board(), charId));
  };

  const handleToggleClueChecked = (charId: CharacterId) => {
    setCheckedClues((prev) => ({ ...prev, [charId]: !prev[charId] }));
  };

  const handleUndo = () => {
    const h = history();
    if (h.length === 0) return;
    const previous = h[h.length - 1];
    setHistory(h.slice(0, -1));
    setBoard(previous);
  };

  const handleReset = () => {
    if (Object.keys(board()).length > 0) {
      setHistory((h) => [...h.slice(-99), board()]);
    }
    setBoard(createEmptyBoard());
    setCheckedClues({});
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
    if (key === 'p') {
      setToolMode('place');
      return;
    }
    if (key === 'n') {
      setToolMode('note');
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
              <strong>One per row &amp; column:</strong> Place all six guests on the 6×6 map with
              exactly one person in each row and each column.
            </li>
            <li>
              <strong>Every clue is true:</strong> Use room boundaries, walkable items (chairs,
              rugs), and blocked fixtures (desk, table, fireplace, fountain) to deduce each spot.
              &ldquo;Beside&rdquo; means directly up, down, left, or right.
            </li>
            <li>
              <strong>Find the killer:</strong> The victim is alone in a room with exactly one
              other guest — that guest is the killer.
            </li>
            <li>
              <strong>Quick controls:</strong> Right-click any tile to toggle an × mark. Drag in
              Mark × or Erase mode to paint across tiles. Press 1–6 to pick guests.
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

      <Show when={validation().isComplete && !validation().isValid}>
        <div class="status-notice" role="status" aria-live="polite">
          {validation().hasRowColConflict
            ? 'Row or column conflict: only one person can occupy each row and each column.'
            : 'All 6 guests are placed, but at least one clue or the murder rule is not satisfied yet.'}
        </div>
      </Show>

      <main class="workspace">
        <div class="board-column">
          <Toolbar
            toolMode={toolMode()}
            canUndo={history().length > 0}
            placedCount={placedCount()}
            totalCount={puzzle.characters.length}
            onSelectMode={setToolMode}
            onUndo={handleUndo}
            onReset={handleReset}
          />

          <Board
            puzzle={puzzle}
            board={board()}
            roomColors={roomColors}
            roomLabelCoords={roomLabelCoords}
            characterColors={characterColors}
            selectedCharId={selectedCharId()}
            hoveredCharId={hoveredCharId()}
            clueHighlights={clueHighlights()}
            toolMode={toolMode()}
            conflicts={conflicts()}
            solvedKillerId={solvedOutcome()?.killer.id ?? null}
            solvedVictimId={solvedOutcome()?.victim.id ?? null}
            onCellPrimaryAction={handleCellPrimaryAction}
            onCellDragPaint={handleCellDragPaint}
            onCellRightClick={handleCellRightClick}
          />

          <div class="map-legend" aria-label="Map legend">
            <div class="legend-group">
              <span class="legend-heading">Standable</span>
              <span class="legend-item">
                <FeatureIcon feature="chair" size={15} /> Chair
              </span>
              <span class="legend-item">
                <FeatureIcon feature="rug" size={15} /> Rug
              </span>
            </div>
            <div class="legend-group">
              <span class="legend-heading">Blocked</span>
              <span class="legend-item">
                <FeatureIcon feature="desk" size={15} /> Desk
              </span>
              <span class="legend-item">
                <FeatureIcon feature="table" size={15} /> Dining Table
              </span>
              <span class="legend-item">
                <FeatureIcon feature="fireplace" size={15} /> Fireplace
              </span>
              <span class="legend-item">
                <FeatureIcon feature="fountain" size={15} /> Fountain
              </span>
            </div>
          </div>
        </div>

        <SuspectPanel
          characters={puzzle.characters}
          characterColors={characterColors}
          selectedCharId={selectedCharId()}
          placedRooms={placedRooms()}
          checkedClues={checkedClues()}
          solvedKillerId={solvedOutcome()?.killer.id ?? null}
          solvedVictimId={solvedOutcome()?.victim.id ?? null}
          onSelectCharacter={handleSelectCharacter}
          onHoverCharacter={setHoveredCharId}
          onToggleClueChecked={handleToggleClueChecked}
          onRemovePlacement={handleRemovePlacement}
        />
      </main>
    </div>
  );
}
