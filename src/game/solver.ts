import type {
  CharacterId,
  ClueContext,
  ClueHighlights,
  Coord,
  PlacementMap,
  PuzzleDef,
  RoomId,
  TileDef,
  TileFeature,
} from './types';

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getTile(puzzle: PuzzleDef, row: number, col: number): TileDef | undefined {
  if (row < 0 || row >= puzzle.size || col < 0 || col >= puzzle.size) {
    return undefined;
  }
  return puzzle.tiles[row * puzzle.size + col];
}

export function isOrthogonallyAdjacent(a: Coord, b: Coord): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

export function isNextToFeature(
  puzzle: PuzzleDef,
  coord: Coord,
  feature: TileFeature,
): boolean {
  const origin = getTile(puzzle, coord.row, coord.col);
  if (!origin) return false;

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    const neighbor = getTile(puzzle, coord.row + dr, coord.col + dc);
    if (neighbor && neighbor.roomId === origin.roomId && neighbor.feature === feature) {
      return true;
    }
  }
  return false;
}

export function buildClueContext(
  puzzle: PuzzleDef,
  placements: PlacementMap,
): ClueContext {
  const tileAt = (coord: Coord): TileDef => {
    const tile = getTile(puzzle, coord.row, coord.col);
    if (!tile) {
      throw new Error(`Invalid coordinate (${coord.row}, ${coord.col})`);
    }
    return tile;
  };

  const roomOf = (coord: Coord): RoomId => tileAt(coord).roomId;

  const charactersInRoom = (roomId: RoomId): CharacterId[] => {
    const ids: CharacterId[] = [];
    for (const [charId, coord] of Object.entries(placements)) {
      if (roomOf(coord) === roomId) {
        ids.push(charId);
      }
    }
    return ids;
  };

  return {
    puzzle,
    placements,
    tileAt,
    roomOf,
    isAdjacent: (a, b) => isOrthogonallyAdjacent(a, b) && roomOf(a) === roomOf(b),
    isNextToFeature: (coord, feature) => isNextToFeature(puzzle, coord, feature),
    charactersInRoom,
  };
}

export function getVictim(puzzle: PuzzleDef) {
  const victim = puzzle.characters.find((c) => c.role === 'victim');
  if (!victim) {
    throw new Error(`Puzzle ${puzzle.id} has no victim`);
  }
  return victim;
}

export function findKiller(
  puzzle: PuzzleDef,
  placements: PlacementMap,
): CharacterId | null {
  const victim = getVictim(puzzle);
  const victimCoord = placements[victim.id];
  if (!victimCoord) return null;

  const ctx = buildClueContext(puzzle, placements);
  const victimRoom = ctx.roomOf(victimCoord);
  const occupants = ctx.charactersInRoom(victimRoom);
  if (occupants.length !== 2) return null;

  const killerId = occupants.find((id) => id !== victim.id);
  return killerId ?? null;
}

export interface ValidationResult {
  isComplete: boolean;
  isValid: boolean;
  killerId: CharacterId | null;
  victimId: CharacterId;
  hasRowColConflict: boolean;
  violatedClueIds: CharacterId[];
  murderRuleSatisfied: boolean;
}

export function validatePlacements(
  puzzle: PuzzleDef,
  placements: Partial<PlacementMap>,
): ValidationResult {
  const victim = getVictim(puzzle);
  const placedIds = Object.keys(placements);
  const isComplete = placedIds.length === puzzle.characters.length;

  const usedRows = new Set<number>();
  const usedCols = new Set<number>();
  let hasRowColConflict = false;
  let hasBlockedTile = false;

  for (const charId of placedIds) {
    const coord = placements[charId];
    if (!coord) continue;
    const tile = getTile(puzzle, coord.row, coord.col);
    if (!tile || tile.blocked) {
      hasBlockedTile = true;
    }
    if (usedRows.has(coord.row) || usedCols.has(coord.col)) {
      hasRowColConflict = true;
    }
    usedRows.add(coord.row);
    usedCols.add(coord.col);
  }

  if (!isComplete || hasRowColConflict || hasBlockedTile) {
    return {
      isComplete,
      isValid: false,
      killerId: null,
      victimId: victim.id,
      hasRowColConflict,
      violatedClueIds: [],
      murderRuleSatisfied: false,
    };
  }

  const fullPlacements = placements as PlacementMap;
  const ctx = buildClueContext(puzzle, fullPlacements);
  const violatedClueIds: CharacterId[] = [];

  for (const character of puzzle.characters) {
    if (!character.check(ctx)) {
      violatedClueIds.push(character.id);
    }
  }

  const killerId = findKiller(puzzle, fullPlacements);
  const murderRuleSatisfied = killerId != null;

  return {
    isComplete: true,
    isValid: violatedClueIds.length === 0 && murderRuleSatisfied,
    killerId,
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

export function getRowColConflicts(placements: Partial<PlacementMap>): ConflictSet {
  const rowCounts = new Map<number, number>();
  const colCounts = new Map<number, number>();

  for (const coord of Object.values(placements)) {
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
}

export interface SolvedAssignment {
  placements: PlacementMap;
  killerId: CharacterId;
  victimId: CharacterId;
}

export function solvePuzzle(
  puzzle: PuzzleDef,
  options: SolveOptions = {},
): SolvedAssignment[] {
  const { maxSolutions = 10, skipClueForId } = options;
  const victim = getVictim(puzzle);

  const candidatesByChar = puzzle.characters.map((character) => {
    const tiles = puzzle.tiles.filter((tile) => {
      if (tile.blocked) return false;
      if (character.id !== skipClueForId && character.tileFilter) {
        return character.tileFilter(tile, puzzle);
      }
      return true;
    });
    return { character, tiles };
  });

  // Sort most constrained characters first for fast backtracking
  candidatesByChar.sort((a, b) => a.tiles.length - b.tiles.length);

  const usedRows = new Array<boolean>(puzzle.size).fill(false);
  const usedCols = new Array<boolean>(puzzle.size).fill(false);
  const current: PlacementMap = {};
  const solutions: SolvedAssignment[] = [];

  function backtrack(idx: number) {
    if (solutions.length >= maxSolutions) return;

    if (idx === candidatesByChar.length) {
      const ctx = buildClueContext(puzzle, current);
      const killerId = findKiller(puzzle, current);
      if (killerId == null) return;

      for (const character of puzzle.characters) {
        if (character.id === skipClueForId) continue;
        if (!character.check(ctx)) return;
      }

      solutions.push({
        placements: { ...current },
        killerId,
        victimId: victim.id,
      });
      return;
    }

    const { character, tiles } = candidatesByChar[idx];
    for (const tile of tiles) {
      if (usedRows[tile.row] || usedCols[tile.col]) continue;
      usedRows[tile.row] = true;
      usedCols[tile.col] = true;
      current[character.id] = { row: tile.row, col: tile.col };

      backtrack(idx + 1);

      delete current[character.id];
      usedRows[tile.row] = false;
      usedCols[tile.col] = false;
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
  puzzle: PuzzleDef,
  characterId: CharacterId,
): ClueHighlights {
  const candidateKeys = new Set<string>();
  const landmarkKeys = new Set<string>();
  const roomIds = new Set<RoomId>();

  const character = puzzle.characters.find((c) => c.id === characterId);
  if (!character) {
    return { candidateKeys, landmarkKeys, roomIds };
  }

  for (const roomId of character.referencedRooms ?? []) {
    roomIds.add(roomId);
  }

  const landmarkFeatures = new Set(character.landmarkFeatures ?? []);

  for (const tile of puzzle.tiles) {
    const key = coordKey(tile.row, tile.col);

    if (tile.feature && landmarkFeatures.has(tile.feature)) {
      landmarkKeys.add(key);
    }

    if (!tile.blocked && character.tileFilter?.(tile, puzzle)) {
      candidateKeys.add(key);
    }
  }

  return { candidateKeys, landmarkKeys, roomIds };
}
