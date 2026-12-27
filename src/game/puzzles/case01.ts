import type { PuzzleDef, RoomDef, RoomId, TileDef, TileFeature } from '../types';
import { isNextToFeature } from '../solver';

const rooms: RoomDef[] = [
  { id: 'library', name: 'Library' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'study', name: 'Study' },
  { id: 'dining', name: 'Dining Room' },
  { id: 'lounge', name: 'Lounge' },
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
      gender: 'female',
      role: 'suspect',
      clueText: 'Alice was on a chair in the Library.',
      referencedRooms: ['library'],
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
      gender: 'male',
      role: 'suspect',
      clueText: 'Bruno was on a rug in the Conservatory.',
      referencedRooms: ['conservatory'],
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
      gender: 'female',
      role: 'suspect',
      clueText: 'Clara was alone in her room, in the same row as the desk.',
      landmarkFeatures: ['desk'],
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
      gender: 'male',
      role: 'suspect',
      clueText: 'Dorian was on a chair.',
      tileFilter: (tile) => tile.feature === 'chair',
      check: (ctx) => ctx.tileAt(ctx.placements.dorian).feature === 'chair',
    },
    {
      id: 'elena',
      name: 'Elena',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Elena was beside the fireplace.',
      landmarkFeatures: ['fireplace'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'fireplace'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.elena, 'fireplace'),
    },
    {
      id: 'victor',
      name: 'Victor',
      initial: 'V',
      gender: 'male',
      role: 'victim',
      clueText: 'Victor was beside the dining table.',
      landmarkFeatures: ['table'],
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
