import type {
  BoardState,
  CellState,
  CharacterId,
  Coord,
  PuzzleDef,
  SolvedOutcome,
} from './types';
import { coordKey, getTile, validatePlacements } from './solver';

export interface BoardTransition {
  board: BoardState;
  changed: boolean;
  autoEliminatedKeys?: string[];
}

export type SubmissionResult =
  | {
      status: 'incomplete';
      placedCount: number;
      totalCount: number;
    }
  | {
      status: 'solved';
      outcome: SolvedOutcome;
    }
  | {
      status: 'incorrect';
      hasRowColConflict: boolean;
      correctCount: number;
      totalCount: number;
    };

export function createEmptyCell(): CellState {
  return { placed: null, eliminated: false, notes: [] };
}

export function createEmptyBoard(): BoardState {
  return {};
}

export function cloneBoard(board: BoardState): BoardState {
  const next: BoardState = {};
  for (const [key, cell] of Object.entries(board)) {
    next[key] = {
      placed: cell.placed,
      eliminated: cell.eliminated,
      notes: [...cell.notes],
    };
  }
  return next;
}

export function getCellState(board: BoardState, row: number, col: number): CellState {
  return board[coordKey(row, col)] ?? createEmptyCell();
}

export function isTilePlayable(puzzle: PuzzleDef, row: number, col: number): boolean {
  const tile = getTile(puzzle, row, col);
  return Boolean(tile && !tile.blocked);
}

export function getPlacements(
  puzzle: PuzzleDef,
  board: BoardState,
): Partial<Record<CharacterId, Coord>> {
  const map: Partial<Record<CharacterId, Coord>> = {};
  for (const tile of puzzle.tiles) {
    const state = board[coordKey(tile.row, tile.col)];
    if (state?.placed) {
      map[state.placed] = { row: tile.row, col: tile.col };
    }
  }
  return map;
}

/**
 * Default tap interaction for a guest tile:
 * - Ignored on blocked or eliminated (X) tiles.
 * - If this guest is already finalized here, un-finalize them.
 * - If another guest is finalized here, ignore to prevent accidental overwrite.
 * - Otherwise toggle a candidate note for this guest on the tile.
 */
export function tapGuestTile(
  puzzle: PuzzleDef,
  board: BoardState,
  row: number,
  col: number,
  characterId: CharacterId,
): BoardTransition {
  if (!isTilePlayable(puzzle, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key] ?? createEmptyCell();

  if (current.eliminated) {
    return { board, changed: false };
  }

  if (current.placed === characterId) {
    const draft = cloneBoard(board);
    draft[key] = { ...current, placed: null };
    return { board: draft, changed: true };
  }

  if (current.placed != null) {
    return { board, changed: false };
  }

  return toggleCharacterNote(puzzle, board, row, col, characterId);
}

/**
 * Finalizes (locks) a character's position on a tile, removing them from any prior tile,
 * clearing all notes for that character across the board, and crossing out all other open,
 * unoccupied tiles in the same row and column.
 * Ignored on blocked or eliminated (X) tiles.
 */
export function finalizeCharacterPlacement(
  puzzle: PuzzleDef,
  board: BoardState,
  row: number,
  col: number,
  characterId: CharacterId,
): BoardTransition {
  if (!isTilePlayable(puzzle, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const existing = board[key] ?? createEmptyCell();
  if (existing.eliminated || existing.placed === characterId) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);

  // Ensure each character occupies at most one tile and remove all of their notes across the board
  for (const [existingKey, cell] of Object.entries(draft)) {
    const hadPlaced = cell.placed === characterId;
    const hadNote = cell.notes.includes(characterId);
    if (hadPlaced || hadNote) {
      draft[existingKey] = {
        ...cell,
        placed: hadPlaced ? null : cell.placed,
        notes: hadNote ? cell.notes.filter((id) => id !== characterId) : cell.notes,
      };
    }
  }

  const current = draft[key] ?? createEmptyCell();
  draft[key] = {
    placed: characterId,
    eliminated: false,
    notes: current.notes,
  };

  // Cross out all other open, unoccupied tiles in the same row and column
  const autoEliminatedKeys: string[] = [];
  for (const tile of puzzle.tiles) {
    if (tile.blocked) continue;
    if (tile.row !== row && tile.col !== col) continue;
    if (tile.row === row && tile.col === col) continue;

    const targetKey = coordKey(tile.row, tile.col);
    const targetCell = draft[targetKey] ?? createEmptyCell();
    if (targetCell.placed != null) continue;

    if (!targetCell.eliminated) {
      draft[targetKey] = { ...targetCell, eliminated: true };
      autoEliminatedKeys.push(targetKey);
    }
  }

  return { board: draft, changed: true, autoEliminatedKeys };
}

export function removeCharacterPlacement(
  board: BoardState,
  characterId: CharacterId,
): BoardTransition {
  const draft = cloneBoard(board);
  let changed = false;
  for (const [key, cell] of Object.entries(draft)) {
    if (cell.placed === characterId) {
      draft[key] = { ...cell, placed: null };
      changed = true;
    }
  }
  return { board: changed ? draft : board, changed };
}

export function toggleCharacterNote(
  puzzle: PuzzleDef,
  board: BoardState,
  row: number,
  col: number,
  characterId: CharacterId,
): BoardTransition {
  if (!isTilePlayable(puzzle, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key] ?? createEmptyCell();
  if (current.placed != null || current.eliminated) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);
  const exists = current.notes.includes(characterId);
  const notes = exists
    ? current.notes.filter((id) => id !== characterId)
    : [...current.notes, characterId];

  draft[key] = {
    placed: null,
    eliminated: false,
    notes,
  };
  return { board: draft, changed: true };
}

export function hasBoardContent(board: BoardState): boolean {
  for (const cell of Object.values(board)) {
    if (cell.placed != null || cell.eliminated || cell.notes.length > 0) {
      return true;
    }
  }
  return false;
}

export function getNextUnplacedCharacterId(
  puzzle: PuzzleDef,
  board: BoardState,
  afterCharacterId?: CharacterId | null,
): CharacterId | null {
  const placements = getPlacements(puzzle, board);
  const chars = puzzle.characters;
  if (chars.length === 0) return null;

  const startIdx = afterCharacterId
    ? (chars.findIndex((c) => c.id === afterCharacterId) + 1) % chars.length
    : 0;

  for (let offset = 0; offset < chars.length; offset++) {
    const ch = chars[(startIdx + offset) % chars.length];
    if (!placements[ch.id]) {
      return ch.id;
    }
  }
  return null;
}

export function setCellEliminated(
  puzzle: PuzzleDef,
  board: BoardState,
  row: number,
  col: number,
  eliminated: boolean,
): BoardTransition {
  if (!isTilePlayable(puzzle, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key] ?? createEmptyCell();

  if (eliminated) {
    if (current.placed != null || current.eliminated) {
      return { board, changed: false };
    }
  } else if (!current.eliminated) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);
  draft[key] = { ...current, eliminated };
  return { board: draft, changed: true };
}

export function toggleTileMarkOrClearPlacement(
  puzzle: PuzzleDef,
  board: BoardState,
  row: number,
  col: number,
): BoardTransition {
  if (!isTilePlayable(puzzle, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const draft = cloneBoard(board);
  const current = draft[key] ?? createEmptyCell();

  if (current.placed != null) {
    draft[key] = { ...current, placed: null };
    return { board: draft, changed: true };
  }

  draft[key] = { ...current, eliminated: !current.eliminated };
  return { board: draft, changed: true };
}

export function eraseCell(
  puzzle: PuzzleDef,
  board: BoardState,
  row: number,
  col: number,
): BoardTransition {
  if (!isTilePlayable(puzzle, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key];
  if (!current || (current.placed == null && !current.eliminated && current.notes.length === 0)) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);
  draft[key] = createEmptyCell();
  return { board: draft, changed: true };
}

export function getSolvedOutcome(
  puzzle: PuzzleDef,
  board: BoardState,
): SolvedOutcome | null {
  const placements = getPlacements(puzzle, board);
  const result = validatePlacements(puzzle, placements);
  if (!result.isValid || !result.killerId) return null;

  const killer = puzzle.characters.find((c) => c.id === result.killerId);
  const victim = puzzle.characters.find((c) => c.id === result.victimId);
  const victimCoord = placements[result.victimId];
  if (!killer || !victim || !victimCoord) return null;

  const tile = getTile(puzzle, victimCoord.row, victimCoord.col);
  const room = puzzle.rooms.find((r) => r.id === tile?.roomId);
  if (!room) return null;

  return { killer, victim, room };
}

export function submitBoard(
  puzzle: PuzzleDef,
  board: BoardState,
): SubmissionResult {
  const placements = getPlacements(puzzle, board);
  const placedCount = Object.keys(placements).length;
  const totalCount = puzzle.characters.length;

  if (placedCount < totalCount) {
    return { status: 'incomplete', placedCount, totalCount };
  }

  const validation = validatePlacements(puzzle, placements);
  if (validation.isValid) {
    const outcome = getSolvedOutcome(puzzle, board);
    if (outcome) {
      return { status: 'solved', outcome };
    }
  }

  let correctCount = 0;
  for (const ch of puzzle.characters) {
    const placed = placements[ch.id];
    const expected = puzzle.solution.placements[ch.id];
    if (placed && expected && placed.row === expected.row && placed.col === expected.col) {
      correctCount++;
    }
  }

  return {
    status: 'incorrect',
    hasRowColConflict: validation.hasRowColConflict,
    correctCount,
    totalCount,
  };
}
