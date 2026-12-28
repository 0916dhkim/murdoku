import type {
  BoardState,
  CaseDef,
  CharacterId,
  Coord,
  SolvedOutcome,
  SquareState,
} from './types';
import { coordKey, getSquare, validateFinalized } from './solver';

export interface BoardTransition {
  board: BoardState;
  changed: boolean;
  autoCrossedOutKeys?: string[];
}

export type SubmissionResult =
  | {
      status: 'incomplete';
      finalizedCount: number;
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

export function createEmptySquare(): SquareState {
  return { finalized: null, crossedOut: false, notes: [] };
}

export function createEmptyBoard(): BoardState {
  return {};
}

export function cloneBoard(board: BoardState): BoardState {
  const next: BoardState = {};
  for (const [key, square] of Object.entries(board)) {
    next[key] = {
      finalized: square.finalized,
      crossedOut: square.crossedOut,
      notes: [...square.notes],
    };
  }
  return next;
}

export function getSquareState(board: BoardState, row: number, col: number): SquareState {
  return board[coordKey(row, col)] ?? createEmptySquare();
}

export function isSquarePlayable(caseDef: CaseDef, row: number, col: number): boolean {
  const square = getSquare(caseDef, row, col);
  return Boolean(square && !square.blocked);
}

export function getFinalizedMap(
  caseDef: CaseDef,
  board: BoardState,
): Partial<Record<CharacterId, Coord>> {
  const map: Partial<Record<CharacterId, Coord>> = {};
  for (const square of caseDef.squares) {
    const state = board[coordKey(square.row, square.col)];
    if (state?.finalized) {
      map[state.finalized] = { row: square.row, col: square.col };
    }
  }
  return map;
}

/**
 * Default tap interaction in Add mode:
 * - Ignored on blocked or crossed-out (×) squares.
 * - If this character is already finalized here, un-finalizes them.
 * - If another character is finalized here, ignored to prevent accidental overwrite.
 * - Otherwise toggles a candidate note for this character on the square.
 */
export function tapCharacterSquare(
  caseDef: CaseDef,
  board: BoardState,
  row: number,
  col: number,
  characterId: CharacterId,
): BoardTransition {
  if (!isSquarePlayable(caseDef, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key] ?? createEmptySquare();

  if (current.crossedOut) {
    return { board, changed: false };
  }

  if (current.finalized === characterId) {
    const draft = cloneBoard(board);
    draft[key] = { ...current, finalized: null };
    return { board: draft, changed: true };
  }

  if (current.finalized != null) {
    return { board, changed: false };
  }

  return toggleCharacterNote(caseDef, board, row, col, characterId);
}

/**
 * Finalizes a character on a square, removing them from any prior square,
 * clearing all notes for that character across the board, and crossing out all
 * other open, unoccupied squares in the same row and column.
 * Ignored on blocked or crossed-out (×) squares.
 */
export function finalizeCharacter(
  caseDef: CaseDef,
  board: BoardState,
  row: number,
  col: number,
  characterId: CharacterId,
): BoardTransition {
  if (!isSquarePlayable(caseDef, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const existing = board[key] ?? createEmptySquare();
  if (existing.crossedOut || existing.finalized === characterId) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);

  // Ensure each character is finalized on at most one square and clear all of their notes
  for (const [existingKey, square] of Object.entries(draft)) {
    const hadFinalized = square.finalized === characterId;
    const hadNote = square.notes.includes(characterId);
    if (hadFinalized || hadNote) {
      draft[existingKey] = {
        ...square,
        finalized: hadFinalized ? null : square.finalized,
        notes: hadNote ? square.notes.filter((id) => id !== characterId) : square.notes,
      };
    }
  }

  const current = draft[key] ?? createEmptySquare();
  draft[key] = {
    finalized: characterId,
    crossedOut: false,
    notes: current.notes,
  };

  // Cross out all other open, unoccupied squares in the same row and column
  const autoCrossedOutKeys: string[] = [];
  for (const square of caseDef.squares) {
    if (square.blocked) continue;
    if (square.row !== row && square.col !== col) continue;
    if (square.row === row && square.col === col) continue;

    const targetKey = coordKey(square.row, square.col);
    const targetSquare = draft[targetKey] ?? createEmptySquare();
    if (targetSquare.finalized != null) continue;

    if (!targetSquare.crossedOut) {
      draft[targetKey] = { ...targetSquare, crossedOut: true };
      autoCrossedOutKeys.push(targetKey);
    }
  }

  return { board: draft, changed: true, autoCrossedOutKeys };
}

export function unfinalizeCharacter(
  board: BoardState,
  characterId: CharacterId,
): BoardTransition {
  const draft = cloneBoard(board);
  let changed = false;
  for (const [key, square] of Object.entries(draft)) {
    if (square.finalized === characterId) {
      draft[key] = { ...square, finalized: null };
      changed = true;
    }
  }
  return { board: changed ? draft : board, changed };
}

export function toggleCharacterNote(
  caseDef: CaseDef,
  board: BoardState,
  row: number,
  col: number,
  characterId: CharacterId,
): BoardTransition {
  if (!isSquarePlayable(caseDef, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key] ?? createEmptySquare();
  if (current.finalized != null || current.crossedOut) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);
  const exists = current.notes.includes(characterId);
  const notes = exists
    ? current.notes.filter((id) => id !== characterId)
    : [...current.notes, characterId];

  draft[key] = {
    finalized: null,
    crossedOut: false,
    notes,
  };
  return { board: draft, changed: true };
}

export function hasBoardContent(board: BoardState): boolean {
  for (const square of Object.values(board)) {
    if (square.finalized != null || square.crossedOut || square.notes.length > 0) {
      return true;
    }
  }
  return false;
}

export function getNextUnfinalizedCharacterId(
  caseDef: CaseDef,
  board: BoardState,
  afterCharacterId?: CharacterId | null,
): CharacterId | null {
  const finalized = getFinalizedMap(caseDef, board);
  const chars = caseDef.characters;
  if (chars.length === 0) return null;

  const startIdx = afterCharacterId
    ? (chars.findIndex((c) => c.id === afterCharacterId) + 1) % chars.length
    : 0;

  for (let offset = 0; offset < chars.length; offset++) {
    const ch = chars[(startIdx + offset) % chars.length];
    if (!finalized[ch.id]) {
      return ch.id;
    }
  }
  return null;
}

export function setSquareCrossedOut(
  caseDef: CaseDef,
  board: BoardState,
  row: number,
  col: number,
  crossedOut: boolean,
): BoardTransition {
  if (!isSquarePlayable(caseDef, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key] ?? createEmptySquare();

  if (crossedOut) {
    if (current.finalized != null || current.crossedOut) {
      return { board, changed: false };
    }
  } else if (!current.crossedOut) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);
  draft[key] = { ...current, crossedOut };
  return { board: draft, changed: true };
}

export function toggleSquareCrossOutOrUnfinalize(
  caseDef: CaseDef,
  board: BoardState,
  row: number,
  col: number,
): BoardTransition {
  if (!isSquarePlayable(caseDef, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const draft = cloneBoard(board);
  const current = draft[key] ?? createEmptySquare();

  if (current.finalized != null) {
    draft[key] = { ...current, finalized: null };
    return { board: draft, changed: true };
  }

  draft[key] = { ...current, crossedOut: !current.crossedOut };
  return { board: draft, changed: true };
}

export function eraseSquare(
  caseDef: CaseDef,
  board: BoardState,
  row: number,
  col: number,
): BoardTransition {
  if (!isSquarePlayable(caseDef, row, col)) {
    return { board, changed: false };
  }

  const key = coordKey(row, col);
  const current = board[key];
  if (!current || (current.finalized == null && !current.crossedOut && current.notes.length === 0)) {
    return { board, changed: false };
  }

  const draft = cloneBoard(board);
  draft[key] = createEmptySquare();
  return { board: draft, changed: true };
}

export function getSolvedOutcome(
  caseDef: CaseDef,
  board: BoardState,
): SolvedOutcome | null {
  const finalized = getFinalizedMap(caseDef, board);
  const result = validateFinalized(caseDef, finalized);
  if (!result.isValid || !result.murdererId) return null;

  const murderer = caseDef.characters.find((c) => c.id === result.murdererId);
  const victim = caseDef.characters.find((c) => c.id === result.victimId);
  const victimCoord = finalized[result.victimId];
  if (!murderer || !victim || !victimCoord) return null;

  const square = getSquare(caseDef, victimCoord.row, victimCoord.col);
  const room = caseDef.rooms.find((r) => r.id === square?.roomId);
  if (!room) return null;

  return { murderer, victim, room };
}

export function submitBoard(
  caseDef: CaseDef,
  board: BoardState,
): SubmissionResult {
  const finalized = getFinalizedMap(caseDef, board);
  const finalizedCount = Object.keys(finalized).length;
  const totalCount = caseDef.characters.length;

  if (finalizedCount < totalCount) {
    return { status: 'incomplete', finalizedCount, totalCount };
  }

  const validation = validateFinalized(caseDef, finalized);
  if (validation.isValid) {
    const outcome = getSolvedOutcome(caseDef, board);
    if (outcome) {
      return { status: 'solved', outcome };
    }
  }

  let correctCount = 0;
  for (const ch of caseDef.characters) {
    const actual = finalized[ch.id];
    const expected = caseDef.solution.finalized[ch.id];
    if (actual && expected && actual.row === expected.row && actual.col === expected.col) {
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
