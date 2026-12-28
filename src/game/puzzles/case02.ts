import type { PuzzleDef, RoomDef, RoomId, TileDef, TileFeature } from '../types';
import { isNextToFeature } from '../solver';

const rooms: RoomDef[] = [
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'gallery', name: 'Gallery' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'ballroom', name: 'Ballroom' },
  { id: 'study', name: 'Study' },
  { id: 'lounge', name: 'Lounge' },
];

const roomLayout: RoomId[][] = [
  ['kitchen', 'kitchen', 'gallery', 'gallery', 'gallery', 'conservatory', 'conservatory'],
  ['kitchen', 'kitchen', 'gallery', 'gallery', 'gallery', 'conservatory', 'conservatory'],
  ['kitchen', 'kitchen', 'ballroom', 'ballroom', 'ballroom', 'conservatory', 'conservatory'],
  ['study', 'study', 'ballroom', 'ballroom', 'ballroom', 'lounge', 'lounge'],
  ['study', 'study', 'ballroom', 'ballroom', 'ballroom', 'lounge', 'lounge'],
  ['study', 'study', 'study', 'lounge', 'lounge', 'lounge', 'lounge'],
  ['study', 'study', 'study', 'lounge', 'lounge', 'lounge', 'lounge'],
];

const featureMap: Record<string, { feature: TileFeature; blocked?: boolean }> = {
  // Kitchen
  '0,0': { feature: 'stove', blocked: true },
  '1,1': { feature: 'rug' },
  '2,0': { feature: 'chair' },
  // Gallery
  '1,2': { feature: 'chair' },
  '1,3': { feature: 'candelabra', blocked: true },
  '1,4': { feature: 'rug' },
  // Conservatory
  '0,6': { feature: 'fountain', blocked: true },
  '1,5': { feature: 'chair' },
  '1,6': { feature: 'plant', blocked: true },
  '2,6': { feature: 'rug' },
  // Ballroom
  '2,3': { feature: 'piano', blocked: true },
  '2,4': { feature: 'piano', blocked: true },
  '3,2': { feature: 'rug' },
  '4,2': { feature: 'chair' },
  '4,4': { feature: 'rug' },
  // Study
  '3,0': { feature: 'desk', blocked: true },
  '4,1': { feature: 'chair' },
  '5,0': { feature: 'bookcase', blocked: true },
  '6,2': { feature: 'rug' },
  // Lounge
  '4,5': { feature: 'table', blocked: true },
  '4,6': { feature: 'table', blocked: true },
  '6,3': { feature: 'chair' },
  '6,6': { feature: 'fireplace', blocked: true },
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

export const case02: PuzzleDef = {
  id: 'case-02',
  number: 2,
  title: 'The Last Encore',
  subtitle:
    'The final chord echoed through the ballroom before silence fell. Deduce every seat to find who was alone with Valerie.',
  difficulty: 'Medium',
  size: 7,
  rooms,
  tiles,
  characters: [
    {
      id: 'arthur',
      name: 'Arthur',
      initial: 'A',
      gender: 'male',
      role: 'suspect',
      clueText: 'Arthur was beside the stove.',
      landmarkFeatures: ['stove'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'stove'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.arthur, 'stove'),
    },
    {
      id: 'camille',
      name: 'Camille',
      initial: 'C',
      gender: 'female',
      role: 'suspect',
      clueText: 'Camille was beside the candelabra.',
      landmarkFeatures: ['candelabra'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'candelabra'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.camille, 'candelabra'),
    },
    {
      id: 'gideon',
      name: 'Gideon',
      initial: 'G',
      gender: 'male',
      role: 'suspect',
      clueText: 'Gideon was beside the potted plant.',
      landmarkFeatures: ['plant'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'plant'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.gideon, 'plant'),
    },
    {
      id: 'helena',
      name: 'Helena',
      initial: 'H',
      gender: 'female',
      role: 'suspect',
      clueText: 'Helena was on a chair in the same room as another woman.',
      tileFilter: (tile) => tile.feature === 'chair',
      check: (ctx) => {
        const tile = ctx.tileAt(ctx.placements.helena);
        if (tile.feature !== 'chair') return false;
        return ctx.charactersInRoom(tile.roomId).some((id) => {
          if (id === 'helena') return false;
          const ch = ctx.puzzle.characters.find((c) => c.id === id);
          return ch?.gender === 'female';
        });
      },
    },
    {
      id: 'marcus',
      name: 'Marcus',
      initial: 'M',
      gender: 'male',
      role: 'suspect',
      clueText: 'Marcus was beside the bookcase.',
      landmarkFeatures: ['bookcase'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'bookcase'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.marcus, 'bookcase'),
    },
    {
      id: 'nadia',
      name: 'Nadia',
      initial: 'N',
      gender: 'female',
      role: 'suspect',
      clueText: 'Nadia was beside the dining table.',
      landmarkFeatures: ['table'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'table'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.nadia, 'table'),
    },
    {
      id: 'valerie',
      name: 'Valerie',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Valerie was beside the piano.',
      landmarkFeatures: ['piano'],
      tileFilter: (tile, puzzle) => isNextToFeature(puzzle, tile, 'piano'),
      check: (ctx) => ctx.isNextToFeature(ctx.placements.valerie, 'piano'),
    },
  ],
  solution: {
    placements: {
      arthur: { row: 0, col: 1 },
      camille: { row: 1, col: 4 },
      gideon: { row: 2, col: 6 },
      helena: { row: 4, col: 2 },
      marcus: { row: 6, col: 0 },
      nadia: { row: 5, col: 5 },
      valerie: { row: 3, col: 3 },
    },
    killerId: 'helena',
    victimId: 'valerie',
  },
};
