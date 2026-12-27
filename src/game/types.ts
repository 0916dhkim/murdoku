export type Coord = {
  row: number;
  col: number;
};

export type RoomId = string;
export type CharacterId = string;

export type TileFeature =
  | 'rug'
  | 'chair'
  | 'fireplace'
  | 'fountain'
  | 'desk'
  | 'table';

export interface RoomDef {
  id: RoomId;
  name: string;
  color: string;
  labelCoord: Coord;
}

export interface TileDef {
  row: number;
  col: number;
  roomId: RoomId;
  feature?: TileFeature;
  blocked?: boolean;
}

export type PlacementMap = Record<CharacterId, Coord>;

export interface ClueContext {
  puzzle: PuzzleDef;
  placements: PlacementMap;
  tileAt: (coord: Coord) => TileDef;
  roomOf: (coord: Coord) => RoomId;
  isAdjacent: (a: Coord, b: Coord) => boolean;
  isNextToFeature: (coord: Coord, feature: TileFeature) => boolean;
  charactersInRoom: (roomId: RoomId) => CharacterId[];
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  initial: string;
  role: 'suspect' | 'victim';
  color: string;
  clueText: string;
  /**
   * Optional single-character tile filter (unary constraint) for fast pruning.
   * Must be consistent with `check`.
   */
  tileFilter?: (tile: TileDef, puzzle: PuzzleDef) => boolean;
  /**
   * Full clue predicate evaluated against a complete board placement.
   */
  check: (ctx: ClueContext) => boolean;
}

export interface PuzzleDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  size: number;
  rooms: RoomDef[];
  tiles: TileDef[];
  characters: CharacterDef[];
  /**
   * Verified ground-truth solution. Checked by unit tests against the solver.
   */
  solution: {
    placements: PlacementMap;
    killerId: CharacterId;
    victimId: CharacterId;
  };
}

export type ToolMode = 'place' | 'note' | 'eliminate' | 'erase';

export interface CellMarkState {
  placed: CharacterId | null;
  eliminated: boolean;
  notes: CharacterId[];
}

export interface BoardSnapshot {
  cells: Record<string, CellMarkState>;
}
