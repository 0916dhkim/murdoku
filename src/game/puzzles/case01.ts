import type { PuzzleDef, RoomDef, RoomId, TileDef, TileFeature } from '../types';
import { isNextToFeature } from '../solver';

const rooms: RoomDef[] = [
  { id: 'library', name: 'Library', color: '#eef2f7', labelCoord: { row: 0, col: 0 } },
  { id: 'conservatory', name: 'Conservatory', color: '#ebf5ee', labelCoord: { row: 0, col: 3 } },
  { id: 'study', name: 'Study', color: '#f7f1e6', labelCoord: { row: 2, col: 1 } },
  { id: 'dining', name: 'Dining Room', color: '#f6ecef', labelCoord: { row: 2, col: 3 } },
  { id: 'lounge', name: 'Lounge', color: '#f3eff7', labelCoord: { row: 4, col: 0 } },
];

const roomLayout: RoomId[][] = [
  ['library', 'library', 'library', 'conservatory', 'conservatory', 'conservatory'],
  ['library', 'library', 'library', 'conservatory', 'conservatory', 'conservatory'],
  ['library', 'study', 'study', 'dining', 'dining', 'dining'],
  ['study', 'study', 'study', 'dining', 'dining', 'dining'],
  ['lounge', 'lounge', 'lounge', 'lounge', 'dining', 'dining'],
  ['lounge', 'lounge', 'lounge', 'lounge', 'dining', 'dining'],
];

const featureMap: Record<string, { feature: TileFeature; blocked?: boolean }> = {
  '0,1': { feature: 'chair' },
  '0,4': { feature: 'fountain', blocked: true },
  '1,0': { feature: 'rug' },
  '1,2': { feature: 'chair' },
  '1,3': { feature: 'rug' },
  '1,5': { feature: 'chair' },
  '2,1': { feature: 'rug' },
  '3,0': { feature: 'desk', blocked: true },
  '3,3': { feature: 'table', blocked: true },
  '3,4': { feature: 'table', blocked: true },
  '4,0': { feature: 'fireplace', blocked: true },
  '4,2': { feature: 'chair' },
  '4,4': { feature: 'chair' },
  '4,5': { feature: 'chair' },
  '5,1': { feature: 'rug' },
  '5,5': { feature: 'chair' },
};

const tiles: TileDef[] = [];
for (let row = 0; row < 6; row++) {
  for (let col = 0; col < 6; col++) {
    const meta = featureMap[`${row},${col}`];
    tiles.push({
      row,
      col,
      roomId: roomLayout[row][col],
      feature: meta?.feature,
      blocked: meta?.blocked ?? false,
    });
  }
}

export const case01: PuzzleDef = {
  id: 'case-01',
  number: 1,
  title: 'Midnight at Alder Manor',
  subtitle: 'A sudden scream cut through the manor at midnight. Place all six guests to uncover who was alone with Victor.',
  size: 6,
  rooms,
  tiles,
  characters: [
    {
      id: 'alice',
      name: 'Alice',
      initial: 'A',
      role: 'suspect',
      color: '#2f6f9f',
      clueText: 'Alice was on a chair in the Library.',
      tileFilter: (tile) => tile.roomId === 'library' && tile.feature === 'chair',
      check: (ctx) => {
        const tile = ctx.tileAt(ctx.placements.alice);
        return tile.roomId === 'library' && tile.feature === 'chair';
      },
    },
    {
      id: 'bruno',
      name: 'Bruno',
      initial: 'B',
      role: 'suspect',
      color: '#2e7d5b',
      clueText: 'Bruno was on a rug in the Conservatory.',
      tileFilter: (tile) => tile.roomId === 'conservatory' && tile.feature === 'rug',
      check: (ctx) => {
        const tile = ctx.tileAt(ctx.placements.bruno);
        return tile.roomId === 'conservatory' && tile.feature === 'rug';
      },
    },
    {
      id: 'clara',
      name: 'Clara',
      initial: 'C',
      role: 'suspect',
      color: '#9c5a2d',
      clueText: 'Clara was alone in her room, in the same row as the desk.',
      tileFilter: (tile) => tile.row === 3,
      check: (ctx) => {
        const coord = ctx.placements.clara;
        const room = ctx.roomOf(coord);
        return coord.row === 3 && ctx.charactersInRoom(room).length === 1;
      },
    },
    {
      id: 'dorian',
      name: 'Dorian',
      initial: 'D',
      role: 'suspect',
      color: '#6b4c9a',
      clueText: 'Dorian was on a chair.',
      tileFilter: (tile) => tile.feature === 'chair',
      check: (ctx) => ctx.tileAt(ctx.placements.dorian).feature === 'chair',
    },
    {
      id: 'elena',
      name: 'Elena',
      initial: 'E',
      role: 'suspect',
      color: '#b04863',
      clueText: 'Elena was beside the fireplace.',
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'fireplace'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.elena, 'fireplace'),
    },
    {
      id: 'victor',
      name: 'Victor',
      initial: 'V',
      role: 'victim',
      color: '#b5312c',
      clueText: 'Victor was beside the dining table.',
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'table'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.victor, 'table'),
    },
  ],
  solution: {
    placements: {
      alice: { row: 0, col: 1 },
      bruno: { row: 1, col: 3 },
      clara: { row: 3, col: 2 },
      dorian: { row: 4, col: 5 },
      elena: { row: 5, col: 0 },
      victor: { row: 2, col: 4 },
    },
    killerId: 'dorian',
    victimId: 'victor',
  },
};
