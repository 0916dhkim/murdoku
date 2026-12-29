import type {
  CaseDef,
  CharacterId,
  ClueContext,
  ClueHighlights,
  Coord,
  DiagonalDirection,
  FinalizedMap,
  Gender,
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

export function isDiagonallyAdjacent(a: Coord, b: Coord): boolean {
  return Math.abs(a.row - b.row) === 1 && Math.abs(a.col - b.col) === 1;
}

export function isImmediatelyDiagonal(
  from: Coord,
  to: Coord,
  dir: DiagonalDirection,
): boolean {
  const dr = from.row - to.row;
  const dc = from.col - to.col;
  if (dir === 'ne') return dr === -1 && dc === 1;
  if (dir === 'nw') return dr === -1 && dc === -1;
  if (dir === 'se') return dr === 1 && dc === 1;
  return dr === 1 && dc === -1;
}

export function isAgainstWall(caseDef: CaseDef, coord: Coord): boolean {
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
    if (!neighbor || neighbor.roomId !== origin.roomId) {
      return true;
    }
  }
  return false;
}

export function isOnEmptyFloor(caseDef: CaseDef, coord: Coord): boolean {
  const square = getSquare(caseDef, coord.row, coord.col);
  return Boolean(square && !square.blocked && square.object == null);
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

  const genderOf = (charId: CharacterId): Gender | undefined =>
    caseDef.characters.find((c) => c.id === charId)?.gender;

  const charactersInRoom = (roomId: RoomId): CharacterId[] => {
    const ids: CharacterId[] = [];
    for (const [charId, coord] of Object.entries(finalized)) {
      if (roomOf(coord) === roomId) {
        ids.push(charId);
      }
    }
    return ids;
  };

  const otherCharactersInRoom = (charId: CharacterId): CharacterId[] => {
    const coord = finalized[charId];
    if (!coord) return [];
    return charactersInRoom(roomOf(coord)).filter((id) => id !== charId);
  };

  const roomCountOf = (charId: CharacterId): number => {
    const coord = finalized[charId];
    if (!coord) return 0;
    return charactersInRoom(roomOf(coord)).length;
  };

  const isInSameRoom = (a: CharacterId, b: CharacterId): boolean => {
    const ca = finalized[a];
    const cb = finalized[b];
    if (!ca || !cb) return false;
    return roomOf(ca) === roomOf(cb);
  };

  const isAloneInRoom = (charId: CharacterId): boolean => roomCountOf(charId) === 1;

  const isAloneWithCharacter = (charId: CharacterId, otherId: CharacterId): boolean => {
    if (charId === otherId) return false;
    const others = otherCharactersInRoom(charId);
    return others.length === 1 && others[0] === otherId;
  };

  const isAloneWithGender = (charId: CharacterId, gender: Gender): boolean => {
    const others = otherCharactersInRoom(charId);
    return others.length === 1 && genderOf(others[0]) === gender;
  };

  const hasGenderInRoom = (
    charId: CharacterId,
    gender: Gender,
    includeSelf = false,
  ): boolean => {
    const coord = finalized[charId];
    if (!coord) return false;
    const ids = includeSelf
      ? charactersInRoom(roomOf(coord))
      : otherCharactersInRoom(charId);
    return ids.some((id) => genderOf(id) === gender);
  };

  const hasNoGenderInRoom = (
    charId: CharacterId,
    gender: Gender,
    includeSelf = true,
  ): boolean => !hasGenderInRoom(charId, gender, includeSelf);

  const sharesRoomWithMatching = (
    charId: CharacterId,
    predicate: (otherId: CharacterId) => boolean,
  ): boolean => otherCharactersInRoom(charId).some(predicate);

  const isOnlyCharacterOnObject = (charId: CharacterId, object: ObjectType): boolean => {
    const coord = finalized[charId];
    if (!coord || squareAt(coord).object !== object) return false;
    for (const [id, otherCoord] of Object.entries(finalized)) {
      if (id !== charId && squareAt(otherCoord).object === object) {
        return false;
      }
    }
    return true;
  };

  const isOnlyCharacterNextToObject = (charId: CharacterId, object: ObjectType): boolean => {
    const coord = finalized[charId];
    if (!coord || !isNextToObject(caseDef, coord, object)) return false;
    for (const [id, otherCoord] of Object.entries(finalized)) {
      if (id !== charId && isNextToObject(caseDef, otherCoord, object)) {
        return false;
      }
    }
    return true;
  };

  const emptyRoomCount = (): number => {
    let empty = 0;
    for (const room of caseDef.rooms) {
      if (charactersInRoom(room.id).length === 0) {
        empty++;
      }
    }
    return empty;
  };

  return {
    caseDef,
    finalized,
    squareAt,
    roomOf,
    isBeside: (a, b) => isOrthogonallyAdjacent(a, b) && roomOf(a) === roomOf(b),
    isNextToObject: (coord, object) => isNextToObject(caseDef, coord, object),
    isAgainstWall: (coord) => isAgainstWall(caseDef, coord),
    isOnEmptyFloor: (coord) => isOnEmptyFloor(caseDef, coord),
    isDiagonallyAdjacent,
    isImmediatelyDiagonal,
    rowOffset: (from, to) => from.row - to.row,
    colOffset: (from, to) => from.col - to.col,
    charactersInRoom,
    otherCharactersInRoom,
    roomCountOf,
    isInSameRoom,
    isAloneInRoom,
    isAloneWithCharacter,
    isAloneWithGender,
    hasGenderInRoom,
    hasNoGenderInRoom,
    sharesRoomWithMatching,
    isOnlyCharacterOnObject,
    isOnlyCharacterNextToObject,
    emptyRoomCount,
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
  violatedGeneralClueIds: string[];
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
      violatedGeneralClueIds: [],
      murderRuleSatisfied: false,
    };
  }

  const fullFinalized = finalized as FinalizedMap;
  const ctx = buildClueContext(caseDef, fullFinalized);
  const violatedClueIds: CharacterId[] = [];
  const violatedGeneralClueIds: string[] = [];

  for (const character of caseDef.characters) {
    if (!character.check(ctx)) {
      violatedClueIds.push(character.id);
    }
  }

  for (const generalClue of caseDef.generalClues ?? []) {
    if (!generalClue.check(ctx)) {
      violatedGeneralClueIds.push(generalClue.id);
    }
  }

  const murdererId = findMurderer(caseDef, fullFinalized);
  const murderRuleSatisfied = murdererId != null;

  return {
    isComplete: true,
    isValid:
      violatedClueIds.length === 0 &&
      violatedGeneralClueIds.length === 0 &&
      murderRuleSatisfied,
    murdererId,
    victimId: victim.id,
    hasRowColConflict: false,
    violatedClueIds,
    violatedGeneralClueIds,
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
  skipGeneralClueId?: string;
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
  const {
    maxSolutions = 10,
    skipClueForId,
    skipGeneralClueId,
    skipMurderRule = false,
  } = options;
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

      for (const generalClue of caseDef.generalClues ?? []) {
        if (generalClue.id === skipGeneralClueId) continue;
        if (!generalClue.check(ctx)) return;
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

      let pruned = false;
      for (const c of caseDef.characters) {
        if (c.id === skipClueForId || !c.prunePartial) continue;
        if (!c.prunePartial(current, caseDef)) {
          pruned = true;
          break;
        }
      }

      if (!pruned) {
        backtrack(idx + 1);
      }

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
