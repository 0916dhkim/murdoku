import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import { case01 } from './game/puzzles/case01';
import {
  coordKey,
  getRowColConflicts,
  getTile,
  validatePlacements,
} from './game/solver';
import type {
  CellMarkState,
  CharacterId,
  Coord,
  ToolMode,
} from './game/types';
import { Board } from './components/Board';
import { SuspectPanel } from './components/SuspectPanel';
import { Toolbar } from './components/Toolbar';
import { SolvedBanner } from './components/SolvedBanner';
import { FeatureIcon } from './components/FeatureIcon';

type CellMap = Record<string, CellMarkState>;

function cloneCells(cells: CellMap): CellMap {
  const next: CellMap = {};
  for (const [k, v] of Object.entries(cells)) {
    next[k] = {
      placed: v.placed,
      eliminated: v.eliminated,
      notes: [...v.notes],
    };
  }
  return next;
}

function emptyCell(): CellMarkState {
  return { placed: null, eliminated: false, notes: [] };
}

export function App() {
  const puzzle = case01;

  const [cells, setCells] = createSignal<CellMap>({});
  const [history, setHistory] = createSignal<CellMap[]>([]);
  const [selectedCharId, setSelectedCharId] = createSignal<CharacterId>(
    puzzle.characters[0].id,
  );
  const [toolMode, setToolMode] = createSignal<ToolMode>('place');
  const [checkedClues, setCheckedClues] = createSignal<Record<CharacterId, boolean>>({});
  const [showRules, setShowRules] = createSignal(false);

  const placements = createMemo<Partial<Record<CharacterId, Coord>>>(() => {
    const map: Partial<Record<CharacterId, Coord>> = {};
    const current = cells();
    for (const tile of puzzle.tiles) {
      const state = current[coordKey(tile.row, tile.col)];
      if (state?.placed) {
        map[state.placed] = { row: tile.row, col: tile.col };
      }
    }
    return map;
  });

  const placedCount = createMemo(() => Object.keys(placements()).length);
  const conflicts = createMemo(() => getRowColConflicts(placements()));
  const validation = createMemo(() => validatePlacements(puzzle, placements()));

  const solvedDetails = createMemo(() => {
    const res = validation();
    if (!res.isValid || !res.killerId) return null;

    const killer = puzzle.characters.find((c) => c.id === res.killerId);
    const victim = puzzle.characters.find((c) => c.id === res.victimId);
    const victimCoord = placements()[res.victimId];
    if (!killer || !victim || !victimCoord) return null;

    const tile = getTile(puzzle, victimCoord.row, victimCoord.col);
    const room = puzzle.rooms.find((r) => r.id === tile?.roomId);
    if (!room) return null;

    return { killer, victim, room };
  });

  const commitCells = (updater: (draft: CellMap) => boolean, recordHistory = true) => {
    const prev = cells();
    const draft = cloneCells(prev);
    const changed = updater(draft);
    if (!changed) return;
    if (recordHistory) {
      setHistory((h) => [...h.slice(-99), prev]);
    }
    setCells(draft);
  };

  const handleCellPrimaryAction = (row: number, col: number) => {
    const tile = getTile(puzzle, row, col);
    if (!tile || tile.blocked) return;

    const key = coordKey(row, col);
    const mode = toolMode();
    const charId = selectedCharId();

    if (mode === 'place') {
      commitCells((draft) => {
        const current = draft[key] ?? emptyCell();

        // Clicking the same character removes them from the cell
        if (current.placed === charId) {
          draft[key] = { ...current, placed: null };
          return true;
        }

        // Remove this character from any previous tile so each character appears at most once
        for (const [k, cell] of Object.entries(draft)) {
          if (cell.placed === charId) {
            draft[k] = { ...cell, placed: null };
          }
        }

        draft[key] = {
          placed: charId,
          eliminated: false,
          notes: current.notes,
        };
        return true;
      });
      return;
    }

    if (mode === 'note') {
      commitCells((draft) => {
        const current = draft[key] ?? emptyCell();
        if (current.placed) return false;
        const exists = current.notes.includes(charId);
        const notes = exists
          ? current.notes.filter((id) => id !== charId)
          : [...current.notes, charId];
        draft[key] = {
          placed: null,
          eliminated: false,
          notes,
        };
        return true;
      });
    }
  };

  const handleCellDragPaint = (
    row: number,
    col: number,
    action: 'eliminate-add' | 'eliminate-remove' | 'erase',
    isFirstInStroke: boolean,
  ) => {
    const tile = getTile(puzzle, row, col);
    if (!tile || tile.blocked) return;

    const key = coordKey(row, col);
    commitCells((draft) => {
      const current = draft[key] ?? emptyCell();

      if (action === 'eliminate-add') {
        if (current.placed || current.eliminated) return false;
        draft[key] = { ...current, eliminated: true };
        return true;
      }

      if (action === 'eliminate-remove') {
        if (!current.eliminated) return false;
        draft[key] = { ...current, eliminated: false };
        return true;
      }

      // erase
      if (!current.placed && !current.eliminated && current.notes.length === 0) {
        return false;
      }
      draft[key] = emptyCell();
      return true;
    }, isFirstInStroke);
  };

  const handleCellRightClick = (row: number, col: number) => {
    const tile = getTile(puzzle, row, col);
    if (!tile || tile.blocked) return;

    const key = coordKey(row, col);
    commitCells((draft) => {
      const current = draft[key] ?? emptyCell();
      if (current.placed) {
        draft[key] = { ...current, placed: null };
        return true;
      }
      draft[key] = { ...current, eliminated: !current.eliminated };
      return true;
    });
  };

  const handleSelectCharacter = (id: CharacterId) => {
    setSelectedCharId(id);
    if (toolMode() === 'eliminate' || toolMode() === 'erase') {
      setToolMode('place');
    }
  };

  const handleRemovePlacement = (charId: CharacterId) => {
    commitCells((draft) => {
      let changed = false;
      for (const [k, cell] of Object.entries(draft)) {
        if (cell.placed === charId) {
          draft[k] = { ...cell, placed: null };
          changed = true;
        }
      }
      return changed;
    });
  };

  const handleToggleClueChecked = (charId: CharacterId) => {
    setCheckedClues((prev) => ({ ...prev, [charId]: !prev[charId] }));
  };

  const handleUndo = () => {
    const h = history();
    if (h.length === 0) return;
    const previous = h[h.length - 1];
    setHistory(h.slice(0, -1));
    setCells(previous);
  };

  const handleReset = () => {
    if (Object.keys(cells()).length > 0) {
      setHistory((h) => [...h.slice(-99), cells()]);
    }
    setCells({});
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
      // Check if 'e' should toggle Erase or select Elena? Use Backspace/Delete or 'r' for Erase?
      // Keep 'e' for Erase as shown on toolbar, and 1-6 for characters.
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

      <Show when={solvedDetails()}>
        {(solved) => (
          <SolvedBanner
            killer={solved().killer}
            victim={solved().victim}
            room={solved().room}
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
            cells={cells()}
            selectedCharId={selectedCharId()}
            toolMode={toolMode()}
            conflicts={conflicts()}
            solvedKillerId={solvedDetails()?.killer.id ?? null}
            solvedVictimId={solvedDetails()?.victim.id ?? null}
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
          selectedCharId={selectedCharId()}
          placements={placements()}
          checkedClues={checkedClues()}
          solvedKillerId={solvedDetails()?.killer.id ?? null}
          solvedVictimId={solvedDetails()?.victim.id ?? null}
          onSelectCharacter={handleSelectCharacter}
          onToggleClueChecked={handleToggleClueChecked}
          onRemovePlacement={handleRemovePlacement}
        />
      </main>
    </div>
  );
}
