import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { isNextToObject } from '../solver';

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

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Kitchen
  '0,0': { object: 'stove', blocked: true },
  '1,1': { object: 'rug' },
  '2,0': { object: 'chair' },
  // Gallery
  '1,2': { object: 'chair' },
  '1,3': { object: 'candelabra', blocked: true },
  '1,4': { object: 'rug' },
  // Conservatory
  '0,6': { object: 'fountain', blocked: true },
  '1,5': { object: 'chair' },
  '1,6': { object: 'plant', blocked: true },
  '2,6': { object: 'rug' },
  // Ballroom
  '2,3': { object: 'piano', blocked: true },
  '2,4': { object: 'piano', blocked: true },
  '3,2': { object: 'rug' },
  '4,2': { object: 'chair' },
  '4,4': { object: 'rug' },
  // Study
  '3,0': { object: 'desk', blocked: true },
  '4,1': { object: 'chair' },
  '5,0': { object: 'bookcase', blocked: true },
  '6,2': { object: 'rug' },
  // Lounge
  '4,5': { object: 'table', blocked: true },
  '4,6': { object: 'table', blocked: true },
  '6,3': { object: 'chair' },
  '6,6': { object: 'fireplace', blocked: true },
};

const squares: SquareDef[] = [];
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < 7; col++) {
    const meta = objectMap[`${row},${col}`];
    squares.push({
      row,
      col,
      roomId: roomLayout[row][col],
      object: meta?.object,
      blocked: meta?.blocked ?? false,
    });
  }
}

export const case02: CaseDef = {
  id: 'case-02',
  number: 2,
  title: 'The Last Encore',
  subtitle:
    'The final chord echoed through the ballroom before silence fell. Deduce every square to find who was alone with Valerie.',
  difficulty: 'Medium',
  size: 7,
  rooms,
  squares,
  characters: [
    {
      id: 'arthur',
      name: 'Arthur',
      initial: 'A',
      gender: 'male',
      role: 'suspect',
      clueText: 'Arthur was beside the stove.',
      landmarkObjects: ['stove'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'stove'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.arthur, 'stove'),
    },
    {
      id: 'camille',
      name: 'Camille',
      initial: 'C',
      gender: 'female',
      role: 'suspect',
      clueText: 'Camille was beside the candelabra.',
      landmarkObjects: ['candelabra'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'candelabra'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.camille, 'candelabra'),
    },
    {
      id: 'gideon',
      name: 'Gideon',
      initial: 'G',
      gender: 'male',
      role: 'suspect',
      clueText: 'Gideon was beside the potted plant.',
      landmarkObjects: ['plant'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'plant'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.gideon, 'plant'),
    },
    {
      id: 'helena',
      name: 'Helena',
      initial: 'H',
      gender: 'female',
      role: 'suspect',
      clueText: 'Helena was on a chair in the same room as another woman.',
      squareFilter: (square) => square.object === 'chair',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.helena);
        if (square.object !== 'chair') return false;
        return ctx.charactersInRoom(square.roomId).some((id) => {
          if (id === 'helena') return false;
          const ch = ctx.caseDef.characters.find((c) => c.id === id);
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
      landmarkObjects: ['bookcase'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'bookcase'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.marcus, 'bookcase'),
    },
    {
      id: 'nadia',
      name: 'Nadia',
      initial: 'N',
      gender: 'female',
      role: 'suspect',
      clueText: 'Nadia was beside the dining table.',
      landmarkObjects: ['table'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'table'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.nadia, 'table'),
    },
    {
      id: 'valerie',
      name: 'Valerie',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Valerie was beside the piano.',
      landmarkObjects: ['piano'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'piano'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.valerie, 'piano'),
    },
  ],
  solution: {
    finalized: {
      arthur: { row: 0, col: 1 },
      camille: { row: 1, col: 4 },
      gideon: { row: 2, col: 6 },
      helena: { row: 4, col: 2 },
      marcus: { row: 6, col: 0 },
      nadia: { row: 5, col: 5 },
      valerie: { row: 3, col: 3 },
    },
    murdererId: 'helena',
    victimId: 'valerie',
  },
};
