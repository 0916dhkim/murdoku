import type { PuzzleDef, RoomDef, RoomId, TileDef, TileFeature } from '../types';
import { isNextToFeature } from '../solver';

const rooms: RoomDef[] = [
  { id: 'hearth', name: 'Hearth Room' },
  { id: 'music', name: 'Music Room' },
  { id: 'library', name: 'Library' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'banquet', name: 'Banquet Hall' },
  { id: 'kitchen', name: 'Kitchen' },
];

const roomLayout: RoomId[][] = [
  ['hearth', 'hearth', 'hearth', 'music', 'music', 'library', 'library'],
  ['hearth', 'hearth', 'hearth', 'music', 'music', 'library', 'library'],
  ['conservatory', 'conservatory', 'hearth', 'music', 'music', 'library', 'library'],
  ['conservatory', 'conservatory', 'banquet', 'banquet', 'banquet', 'library', 'library'],
  ['conservatory', 'conservatory', 'banquet', 'banquet', 'banquet', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'banquet', 'banquet', 'banquet', 'kitchen', 'kitchen'],
  ['banquet', 'banquet', 'banquet', 'banquet', 'banquet', 'kitchen', 'kitchen'],
];

const featureMap: Record<string, { feature: TileFeature; blocked?: boolean }> = {
  // Hearth Room
  '0,0': { feature: 'fireplace', blocked: true },
  '1,2': { feature: 'chair' },
  '2,2': { feature: 'rug' },
  // Music Room
  '0,3': { feature: 'rug' },
  '0,4': { feature: 'chair' },
  '1,3': { feature: 'piano', blocked: true },
  '1,4': { feature: 'piano', blocked: true },
  '2,4': { feature: 'rug' },
  // Library
  '0,5': { feature: 'chair' },
  '2,5': { feature: 'bookcase', blocked: true },
  '3,6': { feature: 'desk', blocked: true },
  // Conservatory
  '2,0': { feature: 'plant', blocked: true },
  '4,0': { feature: 'fountain', blocked: true },
  '5,1': { feature: 'chair' },
  // Banquet Hall
  '3,2': { feature: 'candelabra', blocked: true },
  '5,2': { feature: 'rug' },
  '5,3': { feature: 'table', blocked: true },
  '5,4': { feature: 'table', blocked: true },
  '6,1': { feature: 'rug' },
  '6,2': { feature: 'rug' },
  '6,4': { feature: 'rug' },
  // Kitchen
  '4,6': { feature: 'chair' },
  '6,5': { feature: 'rug' },
  '6,6': { feature: 'stove', blocked: true },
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

export const case04: PuzzleDef = {
  id: 'case-04',
  number: 4,
  title: 'The Winter Banquet',
  subtitle:
    'Snow trapped seven guests inside Frost Manor. Piece together their movements to learn who was alone with Vera.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  tiles,
  characters: [
    {
      id: 'cedric',
      name: 'Cedric',
      initial: 'C',
      gender: 'male',
      role: 'suspect',
      clueText: 'Cedric was beside the bookcase.',
      landmarkFeatures: ['bookcase'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'bookcase'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.cedric, 'bookcase'),
    },
    {
      id: 'evelyn',
      name: 'Evelyn',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Evelyn was beside the fireplace.',
      landmarkFeatures: ['fireplace'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'fireplace'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.evelyn, 'fireplace'),
    },
    {
      id: 'greta',
      name: 'Greta',
      initial: 'G',
      gender: 'female',
      role: 'suspect',
      clueText: 'Greta was on a rug beside the piano, south of Evelyn.',
      landmarkFeatures: ['piano'],
      tileFilter: (tile, puzzle) =>
        tile.feature === 'rug' && isNextToFeature(puzzle, tile, 'piano'),
      check: (ctx) =>
        ctx.tileAt(ctx.placements.greta).feature === 'rug' &&
        ctx.isNextToFeature(ctx.placements.greta, 'piano') &&
        ctx.placements.greta.row > ctx.placements.evelyn.row,
    },
    {
      id: 'julian',
      name: 'Julian',
      initial: 'J',
      gender: 'male',
      role: 'suspect',
      clueText: 'Julian was beside the fountain.',
      landmarkFeatures: ['fountain'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'fountain'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.julian, 'fountain'),
    },
    {
      id: 'margot',
      name: 'Margot',
      initial: 'M',
      gender: 'female',
      role: 'suspect',
      clueText: 'Margot was on a rug in a room with no men.',
      tileFilter: (tile) => tile.feature === 'rug',
      check: (ctx) => {
        const tile = ctx.tileAt(ctx.placements.margot);
        if (tile.feature !== 'rug') return false;
        return ctx.charactersInRoom(tile.roomId).every((id) => {
          const ch = ctx.puzzle.characters.find((c) => c.id === id);
          return ch?.gender === 'female';
        });
      },
    },
    {
      id: 'oscar',
      name: 'Oscar',
      initial: 'O',
      gender: 'male',
      role: 'suspect',
      clueText: 'Oscar was beside the stove.',
      landmarkFeatures: ['stove'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'stove'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.oscar, 'stove'),
    },
    {
      id: 'vera',
      name: 'Vera',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Vera was beside the dining table.',
      landmarkFeatures: ['table'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'table'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.vera, 'table'),
    },
  ],
  solution: {
    placements: {
      cedric: { row: 1, col: 5 },
      evelyn: { row: 0, col: 1 },
      greta: { row: 2, col: 4 },
      julian: { row: 3, col: 0 },
      margot: { row: 6, col: 2 },
      oscar: { row: 5, col: 6 },
      vera: { row: 4, col: 3 },
    },
    killerId: 'margot',
    victimId: 'vera',
  },
};
