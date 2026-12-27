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
}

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

export function toggleCharacterPlacement(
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
  const draft = cloneBoard(board);
  const current = draft[key] ?? createEmptyCell();

  if (current.placed === characterId) {
    draft[key] = { ...current, placed: null };
    return { board: draft, changed: true };
  }

  // Ensure each character occupies at most one tile on the board
  for (const [existingKey, cell] of Object.entries(draft)) {
    if (cell.placed === characterId) {
      draft[existingKey] = { ...cell, placed: null };
    }
  }

  draft[key] = {
    placed: characterId,
    eliminated: false,
    notes: current.notes,
  };
  return { board: draft, changed: true };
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
  if (current.placed != null) {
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
