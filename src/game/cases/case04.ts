import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { isNextToObject } from '../solver';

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

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Hearth Room
  '0,0': { object: 'fireplace', blocked: true },
  '1,2': { object: 'chair' },
  '2,2': { object: 'rug' },
  // Music Room
  '0,3': { object: 'rug' },
  '0,4': { object: 'chair' },
  '1,3': { object: 'piano', blocked: true },
  '1,4': { object: 'piano', blocked: true },
  '2,4': { object: 'rug' },
  // Library
  '0,5': { object: 'chair' },
  '2,5': { object: 'bookcase', blocked: true },
  '3,6': { object: 'desk', blocked: true },
  // Conservatory
  '2,0': { object: 'plant', blocked: true },
  '4,0': { object: 'fountain', blocked: true },
  '5,1': { object: 'chair' },
  // Banquet Hall
  '3,2': { object: 'candelabra', blocked: true },
  '5,2': { object: 'rug' },
  '5,3': { object: 'table', blocked: true },
  '5,4': { object: 'table', blocked: true },
  '6,1': { object: 'rug' },
  '6,2': { object: 'rug' },
  '6,4': { object: 'rug' },
  // Kitchen
  '4,6': { object: 'chair' },
  '6,5': { object: 'rug' },
  '6,6': { object: 'stove', blocked: true },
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

export const case04: CaseDef = {
  id: 'case-04',
  number: 4,
  title: 'The Winter Banquet',
  subtitle:
    'Snow trapped seven characters inside Frost Manor. Piece together their clues to learn who was alone with Vera.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  squares,
  characters: [
    {
      id: 'cedric',
      name: 'Cedric',
      initial: 'C',
      gender: 'male',
      role: 'suspect',
      clueText: 'Cedric was beside the bookcase.',
      landmarkObjects: ['bookcase'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'bookcase'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.cedric, 'bookcase'),
    },
    {
      id: 'evelyn',
      name: 'Evelyn',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Evelyn was beside the fireplace.',
      landmarkObjects: ['fireplace'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'fireplace'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.evelyn, 'fireplace'),
    },
    {
      id: 'greta',
      name: 'Greta',
      initial: 'G',
      gender: 'female',
      role: 'suspect',
      clueText: 'Greta was on a rug beside the piano, south of Evelyn.',
      landmarkObjects: ['piano'],
      squareFilter: (square, caseDef) =>
        square.object === 'rug' && isNextToObject(caseDef, square, 'piano'),
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.greta).object === 'rug' &&
        ctx.isNextToObject(ctx.finalized.greta, 'piano') &&
        ctx.finalized.greta.row > ctx.finalized.evelyn.row,
    },
    {
      id: 'julian',
      name: 'Julian',
      initial: 'J',
      gender: 'male',
      role: 'suspect',
      clueText: 'Julian was beside the fountain.',
      landmarkObjects: ['fountain'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'fountain'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.julian, 'fountain'),
    },
    {
      id: 'margot',
      name: 'Margot',
      initial: 'M',
      gender: 'female',
      role: 'suspect',
      clueText: 'Margot was on a rug in a room with no men.',
      squareFilter: (square) => square.object === 'rug',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.margot);
        if (square.object !== 'rug') return false;
        return ctx.charactersInRoom(square.roomId).every((id) => {
          const ch = ctx.caseDef.characters.find((c) => c.id === id);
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
      landmarkObjects: ['stove'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'stove'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.oscar, 'stove'),
    },
    {
      id: 'vera',
      name: 'Vera',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Vera was beside the dining table.',
      landmarkObjects: ['table'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'table'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.vera, 'table'),
    },
  ],
  solution: {
    finalized: {
      cedric: { row: 1, col: 5 },
      evelyn: { row: 0, col: 1 },
      greta: { row: 2, col: 4 },
      julian: { row: 3, col: 0 },
      margot: { row: 6, col: 2 },
      oscar: { row: 5, col: 6 },
      vera: { row: 4, col: 3 },
    },
    murdererId: 'margot',
    victimId: 'vera',
  },
};
