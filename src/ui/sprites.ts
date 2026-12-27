import indoorsSheetUrl from '../assets/kenney/roguelikeIndoor_transparent.png';
import dungeonSheetUrl from '../assets/kenney/roguelikeDungeon_transparent.png';
import type { PuzzleDef, RoomId, TileDef, TileFeature } from '../game/types';
import { getTile } from '../game/solver';

export type SheetId = 'indoors' | 'dungeon';

export interface SheetMeta {
  url: string;
  width: number;
  height: number;
  tileSize: number;
  stride: number;
}

export interface SpriteRef {
  sheet: SheetId;
  col: number;
  row: number;
}

export const SHEETS: Record<SheetId, SheetMeta> = {
  indoors: {
    url: indoorsSheetUrl,
    width: 458,
    height: 305,
    tileSize: 16,
    stride: 17,
  },
  dungeon: {
    url: dungeonSheetUrl,
    width: 492,
    height: 305,
    tileSize: 16,
    stride: 17,
  },
};

export const FEATURE_LABELS: Record<TileFeature, string> = {
  chair: 'Chair',
  rug: 'Rug',
  fireplace: 'Fireplace',
  fountain: 'Fountain',
  desk: 'Desk',
  table: 'Dining Table',
  bookcase: 'Bookcase',
  piano: 'Piano',
  plant: 'Potted Plant',
  candelabra: 'Candelabra',
};

const FLOOR_BY_ROOM_ID: Record<string, SpriteRef> = {
  library: { sheet: 'indoors', col: 24, row: 1 },
  parlor: { sheet: 'dungeon', col: 20, row: 11 },
  conservatory: { sheet: 'indoors', col: 24, row: 5 },
  study: { sheet: 'dungeon', col: 17, row: 15 },
  dining: { sheet: 'dungeon', col: 17, row: 11 },
  lounge: { sheet: 'dungeon', col: 17, row: 13 },
};

const FLOOR_FALLBACKS: SpriteRef[] = [
  { sheet: 'indoors', col: 24, row: 1 },
  { sheet: 'dungeon', col: 20, row: 11 },
  { sheet: 'indoors', col: 24, row: 5 },
  { sheet: 'dungeon', col: 17, row: 15 },
  { sheet: 'dungeon', col: 17, row: 11 },
  { sheet: 'dungeon', col: 17, row: 13 },
];

export function getRoomFloorSprites(puzzle: PuzzleDef): Record<RoomId, SpriteRef> {
  const result: Record<RoomId, SpriteRef> = {};
  puzzle.rooms.forEach((room, idx) => {
    result[room.id] = FLOOR_BY_ROOM_ID[room.id] ?? FLOOR_FALLBACKS[idx % FLOOR_FALLBACKS.length];
  });
  return result;
}

const FEATURE_SPRITES: Record<TileFeature, SpriteRef> = {
  chair: { sheet: 'indoors', col: 0, row: 2 },
  rug: { sheet: 'indoors', col: 17, row: 15 },
  desk: { sheet: 'indoors', col: 2, row: 15 },
  table: { sheet: 'indoors', col: 0, row: 11 },
  fireplace: { sheet: 'dungeon', col: 13, row: 17 },
  fountain: { sheet: 'dungeon', col: 3, row: 15 },
  bookcase: { sheet: 'indoors', col: 20, row: 17 },
  piano: { sheet: 'indoors', col: 23, row: 8 },
  plant: { sheet: 'indoors', col: 16, row: 0 },
  candelabra: { sheet: 'indoors', col: 19, row: 0 },
};

const CONNECTED_HORIZONTAL_SPRITES: Partial<
  Record<TileFeature, { left: SpriteRef; right: SpriteRef }>
> = {
  table: {
    left: { sheet: 'indoors', col: 3, row: 9 },
    right: { sheet: 'indoors', col: 4, row: 9 },
  },
  piano: {
    left: { sheet: 'indoors', col: 23, row: 8 },
    right: { sheet: 'indoors', col: 24, row: 8 },
  },
};

export function getTileFeatureSprite(puzzle: PuzzleDef, tile: TileDef): SpriteRef | null {
  if (!tile.feature) return null;

  const pair = CONNECTED_HORIZONTAL_SPRITES[tile.feature];
  if (pair) {
    const left = getTile(puzzle, tile.row, tile.col - 1);
    const right = getTile(puzzle, tile.row, tile.col + 1);
    const hasRight = right?.feature === tile.feature && right.roomId === tile.roomId;
    const hasLeft = left?.feature === tile.feature && left.roomId === tile.roomId;

    if (hasRight && !hasLeft) return pair.left;
    if (hasLeft && !hasRight) return pair.right;
  }

  return FEATURE_SPRITES[tile.feature];
}

export function isConnectedFixtureEdge(
  puzzle: PuzzleDef,
  tile: TileDef,
  side: 'left' | 'right',
): boolean {
  if (!tile.feature || !(tile.feature in CONNECTED_HORIZONTAL_SPRITES)) return false;
  const neighbor = getTile(puzzle, tile.row, side === 'left' ? tile.col - 1 : tile.col + 1);
  return Boolean(neighbor && neighbor.feature === tile.feature && neighbor.roomId === tile.roomId);
}
