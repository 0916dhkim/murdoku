import type { PuzzleDef, RoomDef, RoomId, TileDef, TileFeature } from '../types';
import { isNextToFeature } from '../solver';

const rooms: RoomDef[] = [
  { id: 'library', name: 'Library' },
  { id: 'parlor', name: 'Parlor' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'study', name: 'Study' },
  { id: 'dining', name: 'Dining Room' },
  { id: 'lounge', name: 'Lounge' },
];

const roomLayout: RoomId[][] = [
  ['library', 'library', 'library', 'parlor', 'parlor', 'conservatory', 'conservatory'],
  ['library', 'library', 'library', 'parlor', 'parlor', 'conservatory', 'conservatory'],
  ['library', 'library', 'study', 'parlor', 'parlor', 'conservatory', 'conservatory'],
  ['study', 'study', 'study', 'dining', 'dining', 'conservatory', 'conservatory'],
  ['lounge', 'lounge', 'study', 'dining', 'dining', 'dining', 'dining'],
  ['lounge', 'lounge', 'lounge', 'lounge', 'dining', 'dining', 'dining'],
  ['lounge', 'lounge', 'lounge', 'lounge', 'dining', 'dining', 'dining'],
];

const featureMap: Record<string, { feature: TileFeature; blocked?: boolean }> = {
  // Library
  '0,0': { feature: 'chair' },
  '0,2': { feature: 'bookcase', blocked: true },
  '1,1': { feature: 'rug' },
  '2,0': { feature: 'chair' },
  // Parlor
  '0,4': { feature: 'chair' },
  '1,3': { feature: 'rug' },
  '1,4': { feature: 'chair' },
  '2,3': { feature: 'piano', blocked: true },
  '2,4': { feature: 'piano', blocked: true },
  // Conservatory
  '0,6': { feature: 'fountain', blocked: true },
  '1,5': { feature: 'chair' },
  '2,6': { feature: 'plant', blocked: true },
  '3,6': { feature: 'rug' },
  // Study
  '2,2': { feature: 'chair' },
  '3,0': { feature: 'desk', blocked: true },
  '3,1': { feature: 'rug' },
  // Dining Room
  '3,4': { feature: 'chair' },
  '4,5': { feature: 'table', blocked: true },
  '4,6': { feature: 'table', blocked: true },
  '5,5': { feature: 'chair' },
  '5,6': { feature: 'chair' },
  '6,4': { feature: 'rug' },
  '6,5': { feature: 'chair' },
  // Lounge
  '5,0': { feature: 'candelabra', blocked: true },
  '5,2': { feature: 'rug' },
  '6,1': { feature: 'fireplace', blocked: true },
};

const tiles: TileDef[] = [];
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < 7; col++) {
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
  title: 'Midnight at Blackwood Estate',
  subtitle:
    'Seven guests were scattered across the estate when the lights went out. Place everyone to uncover who was alone with Victor.',
  difficulty: 'Medium',
  size: 7,
  rooms,
  tiles,
  characters: [
    {
      id: 'alice',
      name: 'Alice',
      initial: 'A',
      gender: 'female',
      role: 'suspect',
      clueText: 'Alice was beside the bookcase.',
      landmarkFeatures: ['bookcase'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'bookcase'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.alice, 'bookcase'),
    },
    {
      id: 'bruno',
      name: 'Bruno',
      initial: 'B',
      gender: 'male',
      role: 'suspect',
      clueText: 'Bruno was on a chair in the same room as a woman.',
      tileFilter: (tile) => tile.feature === 'chair',
      check: (ctx) => {
        const coord = ctx.placements.bruno;
        const tile = ctx.tileAt(coord);
        if (tile.feature !== 'chair') return false;
        return ctx.charactersInRoom(tile.roomId).some((id) => {
          if (id === 'bruno') return false;
          const ch = ctx.puzzle.characters.find((c) => c.id === id);
          return ch?.gender === 'female';
        });
      },
    },
    {
      id: 'clara',
      name: 'Clara',
      initial: 'C',
      gender: 'female',
      role: 'suspect',
      clueText: 'Clara was beside the piano.',
      landmarkFeatures: ['piano'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'piano'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.clara, 'piano'),
    },
    {
      id: 'dorian',
      name: 'Dorian',
      initial: 'D',
      gender: 'male',
      role: 'suspect',
      clueText: 'Dorian was beside the fireplace.',
      landmarkFeatures: ['fireplace'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'fireplace'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.dorian, 'fireplace'),
    },
    {
      id: 'elena',
      name: 'Elena',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Elena was beside the potted plant.',
      landmarkFeatures: ['plant'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'plant'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.elena, 'plant'),
    },
    {
      id: 'felix',
      name: 'Felix',
      initial: 'F',
      gender: 'male',
      role: 'suspect',
      clueText: 'Felix was on a chair.',
      tileFilter: (tile) => tile.feature === 'chair',
      check: (ctx) => ctx.tileAt(ctx.placements.felix).feature === 'chair',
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
      bruno: { row: 2, col: 0 },
      clara: { row: 1, col: 3 },
      dorian: { row: 6, col: 2 },
      elena: { row: 3, col: 6 },
      felix: { row: 5, col: 5 },
      victor: { row: 4, col: 4 },
    },
    killerId: 'felix',
    victimId: 'victor',
  },
};
