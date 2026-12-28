import type { PuzzleDef, RoomDef, RoomId, TileDef, TileFeature } from '../types';
import { isNextToFeature } from '../solver';

const rooms: RoomDef[] = [
  { id: 'archive', name: 'Archive' },
  { id: 'atrium', name: 'Atrium' },
  { id: 'study', name: 'Study' },
  { id: 'dining', name: 'Dining Room' },
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'parlor', name: 'Parlor' },
];

const roomLayout: RoomId[][] = [
  ['archive', 'archive', 'archive', 'archive', 'atrium', 'atrium', 'atrium'],
  ['archive', 'archive', 'archive', 'archive', 'atrium', 'atrium', 'atrium'],
  ['study', 'study', 'dining', 'dining', 'atrium', 'atrium', 'atrium'],
  ['study', 'study', 'dining', 'dining', 'dining', 'kitchen', 'kitchen'],
  ['study', 'study', 'dining', 'dining', 'dining', 'kitchen', 'kitchen'],
  ['parlor', 'parlor', 'parlor', 'parlor', 'kitchen', 'kitchen', 'kitchen'],
  ['parlor', 'parlor', 'parlor', 'parlor', 'kitchen', 'kitchen', 'kitchen'],
];

const featureMap: Record<string, { feature: TileFeature; blocked?: boolean }> = {
  // Archive
  '0,3': { feature: 'chair' },
  '1,0': { feature: 'rug' },
  '1,2': { feature: 'bookcase', blocked: true },
  // Atrium
  '0,5': { feature: 'plant', blocked: true },
  '1,5': { feature: 'fountain', blocked: true },
  '2,4': { feature: 'rug' },
  '2,6': { feature: 'chair' },
  // Study
  '2,0': { feature: 'desk', blocked: true },
  '4,0': { feature: 'rug' },
  // Dining Room
  '2,2': { feature: 'rug' },
  '3,3': { feature: 'table', blocked: true },
  '3,4': { feature: 'table', blocked: true },
  '4,2': { feature: 'chair' },
  // Kitchen
  '3,6': { feature: 'stove', blocked: true },
  '4,5': { feature: 'chair' },
  '5,5': { feature: 'chair' },
  '6,4': { feature: 'rug' },
  '6,5': { feature: 'chair' },
  // Parlor
  '5,0': { feature: 'candelabra', blocked: true },
  '5,2': { feature: 'piano', blocked: true },
  '5,3': { feature: 'piano', blocked: true },
  '6,0': { feature: 'rug' },
  '6,1': { feature: 'rug' },
  '6,3': { feature: 'rug' },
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

export const case03: PuzzleDef = {
  id: 'case-03',
  number: 3,
  title: 'Death in the Archive',
  subtitle:
    'A rare manuscript vanished the night Vincent died. Follow the scholar’s trail across six rooms to unmask the killer.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  tiles,
  characters: [
    {
      id: 'agnes',
      name: 'Agnes',
      initial: 'A',
      gender: 'female',
      role: 'suspect',
      clueText: 'Agnes was beside the bookcase.',
      landmarkFeatures: ['bookcase'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'bookcase'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.agnes, 'bookcase'),
    },
    {
      id: 'bernard',
      name: 'Bernard',
      initial: 'B',
      gender: 'male',
      role: 'suspect',
      clueText: 'Bernard was beside the fountain.',
      landmarkFeatures: ['fountain'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'fountain'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.bernard, 'fountain'),
    },
    {
      id: 'daphne',
      name: 'Daphne',
      initial: 'D',
      gender: 'female',
      role: 'suspect',
      clueText: 'Daphne was alone in her room, beside the dining table.',
      landmarkFeatures: ['table'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'table'),
      check: (ctx) => {
        const coord = ctx.placements.daphne;
        return (
          ctx.isNextToFeature(coord, 'table') &&
          ctx.charactersInRoom(ctx.roomOf(coord)).length === 1
        );
      },
    },
    {
      id: 'hugo',
      name: 'Hugo',
      initial: 'H',
      gender: 'male',
      role: 'suspect',
      clueText: 'Hugo was beside the desk.',
      landmarkFeatures: ['desk'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'desk'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.hugo, 'desk'),
    },
    {
      id: 'iris',
      name: 'Iris',
      initial: 'I',
      gender: 'female',
      role: 'suspect',
      clueText: 'Iris was on a rug in the Parlor.',
      referencedRooms: ['parlor'],
      tileFilter: (tile) => tile.roomId === 'parlor' && tile.feature === 'rug',
      check: (ctx) => {
        const tile = ctx.tileAt(ctx.placements.iris);
        return tile.roomId === 'parlor' && tile.feature === 'rug';
      },
    },
    {
      id: 'lucas',
      name: 'Lucas',
      initial: 'L',
      gender: 'male',
      role: 'suspect',
      clueText: 'Lucas was on a chair in the same room as another man.',
      tileFilter: (tile) => tile.feature === 'chair',
      check: (ctx) => {
        const tile = ctx.tileAt(ctx.placements.lucas);
        if (tile.feature !== 'chair') return false;
        return ctx.charactersInRoom(tile.roomId).some((id) => {
          if (id === 'lucas') return false;
          const ch = ctx.puzzle.characters.find((c) => c.id === id);
          return ch?.gender === 'male';
        });
      },
    },
    {
      id: 'vincent',
      name: 'Vincent',
      initial: 'V',
      gender: 'male',
      role: 'victim',
      clueText: 'Vincent was beside the stove.',
      landmarkFeatures: ['stove'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'stove'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.vincent, 'stove'),
    },
  ],
  solution: {
    placements: {
      agnes: { row: 0, col: 2 },
      bernard: { row: 1, col: 4 },
      daphne: { row: 2, col: 3 },
      hugo: { row: 3, col: 0 },
      iris: { row: 6, col: 1 },
      lucas: { row: 5, col: 5 },
      vincent: { row: 4, col: 6 },
    },
    killerId: 'lucas',
    victimId: 'vincent',
  },
};
