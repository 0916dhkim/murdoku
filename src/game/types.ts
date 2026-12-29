export type Coord = {
  row: number;
  col: number;
};

export type RoomId = string;
export type CharacterId = string;
export type Gender = 'male' | 'female';

export type ObjectType =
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

export interface SquareDef {
  row: number;
  col: number;
  roomId: RoomId;
  object?: ObjectType;
  blocked?: boolean;
}

export type FinalizedMap = Record<CharacterId, Coord>;

export type DiagonalDirection = 'ne' | 'nw' | 'se' | 'sw';

export interface ClueContext {
  caseDef: CaseDef;
  finalized: FinalizedMap;
  squareAt: (coord: Coord) => SquareDef;
  roomOf: (coord: Coord) => RoomId;
  isBeside: (a: Coord, b: Coord) => boolean;
  isNextToObject: (coord: Coord, object: ObjectType) => boolean;
  isAgainstWall: (coord: Coord) => boolean;
  isOnEmptyFloor: (coord: Coord) => boolean;
  isDiagonallyAdjacent: (a: Coord, b: Coord) => boolean;
  isImmediatelyDiagonal: (from: Coord, to: Coord, dir: DiagonalDirection) => boolean;
  rowOffset: (from: Coord, to: Coord) => number;
  colOffset: (from: Coord, to: Coord) => number;
  charactersInRoom: (roomId: RoomId) => CharacterId[];
  otherCharactersInRoom: (charId: CharacterId) => CharacterId[];
  roomCountOf: (charId: CharacterId) => number;
  isInSameRoom: (a: CharacterId, b: CharacterId) => boolean;
  isAloneInRoom: (charId: CharacterId) => boolean;
  isAloneWithCharacter: (charId: CharacterId, otherId: CharacterId) => boolean;
  isAloneWithGender: (charId: CharacterId, gender: Gender) => boolean;
  hasGenderInRoom: (charId: CharacterId, gender: Gender, includeSelf?: boolean) => boolean;
  hasNoGenderInRoom: (charId: CharacterId, gender: Gender, includeSelf?: boolean) => boolean;
  sharesRoomWithMatching: (
    charId: CharacterId,
    predicate: (otherId: CharacterId) => boolean,
  ) => boolean;
  isOnlyCharacterOnObject: (charId: CharacterId, object: ObjectType) => boolean;
  isOnlyCharacterNextToObject: (charId: CharacterId, object: ObjectType) => boolean;
  emptyRoomCount: () => number;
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
   * Optional objects (typically blocked landmarks) explicitly referenced by the clue.
   */
  landmarkObjects?: ObjectType[];
  /**
   * Optional single-character square filter (unary constraint) for fast pruning.
   * Must be consistent with `check`.
   */
  squareFilter?: (square: SquareDef, caseDef: CaseDef) => boolean;
  /**
   * Full clue predicate evaluated against a complete board assignment.
   */
  check: (ctx: ClueContext) => boolean;
  /**
   * Optional sound partial-assignment pruning hook for fast backtracking on larger boards.
   * Must only return false when no complete extension can satisfy `check`.
   */
  prunePartial?: (finalized: Partial<FinalizedMap>, caseDef: CaseDef) => boolean;
}

export interface ClueHighlights {
  candidateKeys: Set<string>;
  landmarkKeys: Set<string>;
  roomIds: Set<RoomId>;
}

export interface GeneralClueDef {
  id: string;
  text: string;
  check: (ctx: ClueContext) => boolean;
}

export interface CaseDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  size: number;
  rooms: RoomDef[];
  squares: SquareDef[];
  characters: CharacterDef[];
  generalClues?: GeneralClueDef[];
  /**
   * Verified ground-truth solution. Checked by unit tests against the solver.
   */
  solution: {
    finalized: FinalizedMap;
    murdererId: CharacterId;
    victimId: CharacterId;
  };
}

export interface SquareState {
  finalized: CharacterId | null;
  crossedOut: boolean;
  notes: CharacterId[];
}

export type BoardState = Record<string, SquareState>;

export interface SolvedOutcome {
  murderer: CharacterDef;
  victim: CharacterDef;
  room: RoomDef;
}
