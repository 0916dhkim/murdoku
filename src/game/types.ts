export type Coord = {
  row: number;
  col: number;
};

export type RoomId = string;
export type CharacterId = string;
export type Gender = 'male' | 'female';

export type TileFeature =
  | 'rug'
  | 'chair'
  | 'fireplace'
  | 'fountain'
  | 'desk'
  | 'table'
  | 'bookcase'
  | 'piano'
  | 'plant'
  | 'candelabra'
  | 'stove';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface RoomDef {
  id: RoomId;
  name: string;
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
  gender: Gender;
  role: 'suspect' | 'victim';
  clueText: string;
  /**
   * Optional rooms explicitly referenced by the clue.
   */
  referencedRooms?: RoomId[];
  /**
   * Optional tile features (typically blocked landmarks) explicitly referenced by the clue.
   */
  landmarkFeatures?: TileFeature[];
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

export interface ClueHighlights {
  candidateKeys: Set<string>;
  landmarkKeys: Set<string>;
  roomIds: Set<RoomId>;
}

export interface PuzzleDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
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

export interface CellState {
  placed: CharacterId | null;
  eliminated: boolean;
  notes: CharacterId[];
}

export type BoardState = Record<string, CellState>;

export interface SolvedOutcome {
  killer: CharacterDef;
  victim: CharacterDef;
  room: RoomDef;
}
