import type {
  CaseDef,
  CharacterId,
  ClueContext,
  ClueHighlights,
  Coord,
  FinalizedMap,
  ObjectType,
  RoomId,
  SquareDef,
} from './types';

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getSquare(
  caseDef: CaseDef,
  row: number,
  col: number,
): SquareDef | undefined {
  if (row < 0 || row >= caseDef.size || col < 0 || col >= caseDef.size) {
    return undefined;
  }
  return caseDef.squares[row * caseDef.size + col];
}

export function isOrthogonallyAdjacent(a: Coord, b: Coord): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

export function isNextToObject(
  caseDef: CaseDef,
  coord: Coord,
  object: ObjectType,
): boolean {
  const origin = getSquare(caseDef, coord.row, coord.col);
  if (!origin) return false;

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    const neighbor = getSquare(caseDef, coord.row + dr, coord.col + dc);
    if (neighbor && neighbor.roomId === origin.roomId && neighbor.object === object) {
      return true;
    }
  }
  return false;
}

export function buildClueContext(
  caseDef: CaseDef,
  finalized: FinalizedMap,
): ClueContext {
  const squareAt = (coord: Coord): SquareDef => {
    const square = getSquare(caseDef, coord.row, coord.col);
    if (!square) {
      throw new Error(`Invalid coordinate (${coord.row}, ${coord.col})`);
    }
    return square;
  };

  const roomOf = (coord: Coord): RoomId => squareAt(coord).roomId;

  const charactersInRoom = (roomId: RoomId): CharacterId[] => {
    const ids: CharacterId[] = [];
    for (const [charId, coord] of Object.entries(finalized)) {
      if (roomOf(coord) === roomId) {
        ids.push(charId);
      }
    }
    return ids;
  };

  return {
    caseDef,
    finalized,
    squareAt,
    roomOf,
    isBeside: (a, b) => isOrthogonallyAdjacent(a, b) && roomOf(a) === roomOf(b),
    isNextToObject: (coord, object) => isNextToObject(caseDef, coord, object),
    charactersInRoom,
  };
}

export function getVictim(caseDef: CaseDef) {
  const victim = caseDef.characters.find((c) => c.role === 'victim');
  if (!victim) {
    throw new Error(`Case ${caseDef.id} has no victim`);
  }
  return victim;
}

export function findMurderer(
  caseDef: CaseDef,
  finalized: FinalizedMap,
): CharacterId | null {
  const victim = getVictim(caseDef);
  const victimCoord = finalized[victim.id];
  if (!victimCoord) return null;

  const ctx = buildClueContext(caseDef, finalized);
  const victimRoom = ctx.roomOf(victimCoord);
  const occupants = ctx.charactersInRoom(victimRoom);
  if (occupants.length !== 2) return null;

  const murdererId = occupants.find((id) => id !== victim.id);
  return murdererId ?? null;
}

export interface ValidationResult {
  isComplete: boolean;
  isValid: boolean;
  murdererId: CharacterId | null;
  victimId: CharacterId;
  hasRowColConflict: boolean;
  violatedClueIds: CharacterId[];
  murderRuleSatisfied: boolean;
}

export function validateFinalized(
  caseDef: CaseDef,
  finalized: Partial<FinalizedMap>,
): ValidationResult {
  const victim = getVictim(caseDef);
  const finalizedIds = Object.keys(finalized);
  const isComplete = finalizedIds.length === caseDef.characters.length;

  const usedRows = new Set<number>();
  const usedCols = new Set<number>();
  let hasRowColConflict = false;
  let hasBlockedSquare = false;

  for (const charId of finalizedIds) {
    const coord = finalized[charId];
    if (!coord) continue;
    const square = getSquare(caseDef, coord.row, coord.col);
    if (!square || square.blocked) {
      hasBlockedSquare = true;
    }
    if (usedRows.has(coord.row) || usedCols.has(coord.col)) {
      hasRowColConflict = true;
    }
    usedRows.add(coord.row);
    usedCols.add(coord.col);
  }

  if (!isComplete || hasRowColConflict || hasBlockedSquare) {
    return {
      isComplete,
      isValid: false,
      murdererId: null,
      victimId: victim.id,
      hasRowColConflict,
      violatedClueIds: [],
      murderRuleSatisfied: false,
    };
  }

  const fullFinalized = finalized as FinalizedMap;
  const ctx = buildClueContext(caseDef, fullFinalized);
  const violatedClueIds: CharacterId[] = [];

  for (const character of caseDef.characters) {
    if (!character.check(ctx)) {
      violatedClueIds.push(character.id);
    }
  }

  const murdererId = findMurderer(caseDef, fullFinalized);
  const murderRuleSatisfied = murdererId != null;

  return {
    isComplete: true,
    isValid: violatedClueIds.length === 0 && murderRuleSatisfied,
    murdererId,
    victimId: victim.id,
    hasRowColConflict: false,
    violatedClueIds,
    murderRuleSatisfied,
  };
}

export interface ConflictSet {
  rows: Set<number>;
  cols: Set<number>;
}

export function getRowColConflicts(finalized: Partial<FinalizedMap>): ConflictSet {
  const rowCounts = new Map<number, number>();
  const colCounts = new Map<number, number>();

  for (const coord of Object.values(finalized)) {
    if (!coord) continue;
    rowCounts.set(coord.row, (rowCounts.get(coord.row) ?? 0) + 1);
    colCounts.set(coord.col, (colCounts.get(coord.col) ?? 0) + 1);
  }

  const rows = new Set<number>();
  const cols = new Set<number>();
  for (const [r, count] of rowCounts) {
    if (count > 1) rows.add(r);
  }
  for (const [c, count] of colCounts) {
    if (count > 1) cols.add(c);
  }
  return { rows, cols };
}

export interface SolveOptions {
  maxSolutions?: number;
  skipClueForId?: CharacterId;
  skipMurderRule?: boolean;
}

export interface SolvedAssignment {
  finalized: FinalizedMap;
  murdererId: CharacterId;
  victimId: CharacterId;
}

export function solveCase(
  caseDef: CaseDef,
  options: SolveOptions = {},
): SolvedAssignment[] {
  const { maxSolutions = 10, skipClueForId, skipMurderRule = false } = options;
  const victim = getVictim(caseDef);

  const candidatesByChar = caseDef.characters.map((character) => {
    const squares = caseDef.squares.filter((square) => {
      if (square.blocked) return false;
      if (character.id !== skipClueForId && character.squareFilter) {
        return character.squareFilter(square, caseDef);
      }
      return true;
    });
    return { character, squares };
  });

  // Sort most constrained characters first for fast backtracking
  candidatesByChar.sort((a, b) => a.squares.length - b.squares.length);

  const usedRows = new Array<boolean>(caseDef.size).fill(false);
  const usedCols = new Array<boolean>(caseDef.size).fill(false);
  const current: FinalizedMap = {};
  const solutions: SolvedAssignment[] = [];

  function backtrack(idx: number) {
    if (solutions.length >= maxSolutions) return;

    if (idx === candidatesByChar.length) {
      const ctx = buildClueContext(caseDef, current);
      const murdererId = findMurderer(caseDef, current);
      if (!skipMurderRule && murdererId == null) return;

      for (const character of caseDef.characters) {
        if (character.id === skipClueForId) continue;
        if (!character.check(ctx)) return;
      }

      solutions.push({
        finalized: { ...current },
        murdererId: murdererId ?? '',
        victimId: victim.id,
      });
      return;
    }

    const { character, squares } = candidatesByChar[idx];
    for (const square of squares) {
      if (usedRows[square.row] || usedCols[square.col]) continue;
      usedRows[square.row] = true;
      usedCols[square.col] = true;
      current[character.id] = { row: square.row, col: square.col };

      backtrack(idx + 1);

      delete current[character.id];
      usedRows[square.row] = false;
      usedCols[square.col] = false;
    }
  }

  backtrack(0);
  return solutions;
}

export function getCharacterClueText(character: {
  name: string;
  role: 'suspect' | 'victim';
  clueText: string;
}): string {
  if (character.role !== 'victim') {
    return character.clueText;
  }
  const coreRule = `${character.name} was alone with the murderer.`;
  if (character.clueText.toLowerCase().includes('alone with the murderer')) {
    return character.clueText;
  }
  return `${character.clueText} ${coreRule}`;
}

export function getClueHighlights(
  caseDef: CaseDef,
  characterId: CharacterId,
): ClueHighlights {
  const candidateKeys = new Set<string>();
  const landmarkKeys = new Set<string>();
  const roomIds = new Set<RoomId>();

  const character = caseDef.characters.find((c) => c.id === characterId);
  if (!character) {
    return { candidateKeys, landmarkKeys, roomIds };
  }

  for (const roomId of character.referencedRooms ?? []) {
    roomIds.add(roomId);
  }

  const landmarkObjects = new Set(character.landmarkObjects ?? []);

  for (const square of caseDef.squares) {
    const key = coordKey(square.row, square.col);

    if (square.object && landmarkObjects.has(square.object)) {
      landmarkKeys.add(key);
    }

    if (!square.blocked && character.squareFilter?.(square, caseDef)) {
      candidateKeys.add(key);
    }
  }

  return { candidateKeys, landmarkKeys, roomIds };
}
