import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { isNextToObject } from '../solver';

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

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Archive
  '0,3': { object: 'chair' },
  '1,0': { object: 'rug' },
  '1,2': { object: 'bookcase', blocked: true },
  // Atrium
  '0,5': { object: 'plant', blocked: true },
  '1,5': { object: 'fountain', blocked: true },
  '2,4': { object: 'rug' },
  '2,6': { object: 'chair' },
  // Study
  '2,0': { object: 'desk', blocked: true },
  '4,0': { object: 'rug' },
  // Dining Room
  '2,2': { object: 'rug' },
  '3,3': { object: 'table', blocked: true },
  '3,4': { object: 'table', blocked: true },
  '4,2': { object: 'chair' },
  // Kitchen
  '3,6': { object: 'stove', blocked: true },
  '4,5': { object: 'chair' },
  '5,5': { object: 'chair' },
  '6,4': { object: 'rug' },
  '6,5': { object: 'chair' },
  // Parlor
  '5,0': { object: 'candelabra', blocked: true },
  '5,2': { object: 'piano', blocked: true },
  '5,3': { object: 'piano', blocked: true },
  '6,0': { object: 'rug' },
  '6,1': { object: 'rug' },
  '6,3': { object: 'rug' },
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

export const case03: CaseDef = {
  id: 'case-03',
  number: 3,
  title: 'Death in the Archive',
  subtitle:
    'A rare manuscript vanished the night Vincent died. Follow the trail across six rooms to unmask the murderer.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  squares,
  characters: [
    {
      id: 'agnes',
      name: 'Agnes',
      initial: 'A',
      gender: 'female',
      role: 'suspect',
      clueText: 'Agnes was beside the bookcase.',
      landmarkObjects: ['bookcase'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'bookcase'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.agnes, 'bookcase'),
    },
    {
      id: 'bernard',
      name: 'Bernard',
      initial: 'B',
      gender: 'male',
      role: 'suspect',
      clueText: 'Bernard was beside the fountain.',
      landmarkObjects: ['fountain'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'fountain'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.bernard, 'fountain'),
    },
    {
      id: 'daphne',
      name: 'Daphne',
      initial: 'D',
      gender: 'female',
      role: 'suspect',
      clueText: 'Daphne was alone in her room, beside the dining table.',
      landmarkObjects: ['table'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'table'),
      check: (ctx) => {
        const coord = ctx.finalized.daphne;
        return (
          ctx.isNextToObject(coord, 'table') &&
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
      landmarkObjects: ['desk'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'desk'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.hugo, 'desk'),
    },
    {
      id: 'iris',
      name: 'Iris',
      initial: 'I',
      gender: 'female',
      role: 'suspect',
      clueText: 'Iris was on a rug in the Parlor.',
      referencedRooms: ['parlor'],
      squareFilter: (square) => square.roomId === 'parlor' && square.object === 'rug',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.iris);
        return square.roomId === 'parlor' && square.object === 'rug';
      },
    },
    {
      id: 'lucas',
      name: 'Lucas',
      initial: 'L',
      gender: 'male',
      role: 'suspect',
      clueText: 'Lucas was on a chair in the same room as another man.',
      squareFilter: (square) => square.object === 'chair',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.lucas);
        if (square.object !== 'chair') return false;
        return ctx.charactersInRoom(square.roomId).some((id) => {
          if (id === 'lucas') return false;
          const ch = ctx.caseDef.characters.find((c) => c.id === id);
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
      landmarkObjects: ['stove'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'stove'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.vincent, 'stove'),
    },
  ],
  solution: {
    finalized: {
      agnes: { row: 0, col: 2 },
      bernard: { row: 1, col: 4 },
      daphne: { row: 2, col: 3 },
      hugo: { row: 3, col: 0 },
      iris: { row: 6, col: 1 },
      lucas: { row: 5, col: 5 },
      vincent: { row: 4, col: 6 },
    },
    murdererId: 'lucas',
    victimId: 'vincent',
  },
};
