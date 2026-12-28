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
  stove: 'Stove',
};

const FLOOR_MAHOGANY: SpriteRef = { sheet: 'indoors', col: 24, row: 1 };
const FLOOR_BEVEL_STONE: SpriteRef = { sheet: 'dungeon', col: 20, row: 11 };
const FLOOR_EMERALD: SpriteRef = { sheet: 'indoors', col: 24, row: 5 };
const FLOOR_CREAM: SpriteRef = { sheet: 'dungeon', col: 17, row: 15 };
const FLOOR_GREY: SpriteRef = { sheet: 'dungeon', col: 17, row: 11 };
const FLOOR_BROWN: SpriteRef = { sheet: 'dungeon', col: 17, row: 13 };

const FLOOR_PALETTE: SpriteRef[] = [
  FLOOR_MAHOGANY,
  FLOOR_BEVEL_STONE,
  FLOOR_EMERALD,
  FLOOR_CREAM,
  FLOOR_GREY,
  FLOOR_BROWN,
];

const PREFERRED_FLOOR_BY_ROOM_ID: Record<string, SpriteRef> = {
  library: FLOOR_MAHOGANY,
  archive: FLOOR_MAHOGANY,
  gallery: FLOOR_MAHOGANY,
  hearth: FLOOR_MAHOGANY,
  parlor: FLOOR_BEVEL_STONE,
  ballroom: FLOOR_BEVEL_STONE,
  music: FLOOR_BEVEL_STONE,
  conservatory: FLOOR_EMERALD,
  atrium: FLOOR_EMERALD,
  study: FLOOR_CREAM,
  dining: FLOOR_GREY,
  banquet: FLOOR_GREY,
  lounge: FLOOR_BROWN,
  kitchen: FLOOR_BROWN,
};

function spriteKey(ref: SpriteRef): string {
  return `${ref.sheet}:${ref.col},${ref.row}`;
}

export function getRoomFloorSprites(puzzle: PuzzleDef): Record<RoomId, SpriteRef> {
  const result: Record<RoomId, SpriteRef> = {};
  const used = new Set<string>();

  // First pass: assign unique preferred textures
  for (const room of puzzle.rooms) {
    const preferred = PREFERRED_FLOOR_BY_ROOM_ID[room.id];
    if (preferred && !used.has(spriteKey(preferred))) {
      result[room.id] = preferred;
      used.add(spriteKey(preferred));
    }
  }

  // Second pass: assign remaining unused textures so every room in a case looks distinct
  for (const room of puzzle.rooms) {
    if (result[room.id]) continue;
    const available = FLOOR_PALETTE.find((ref) => !used.has(spriteKey(ref)));
    const chosen = available ?? FLOOR_PALETTE[0];
    result[room.id] = chosen;
    used.add(spriteKey(chosen));
  }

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
  stove: { sheet: 'indoors', col: 14, row: 14 },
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
