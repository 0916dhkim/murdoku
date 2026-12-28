import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { isNextToObject } from '../solver';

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

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Library
  '0,0': { object: 'chair' },
  '0,2': { object: 'bookcase', blocked: true },
  '1,1': { object: 'rug' },
  '2,0': { object: 'chair' },
  // Parlor
  '0,4': { object: 'chair' },
  '1,3': { object: 'rug' },
  '1,4': { object: 'chair' },
  '2,3': { object: 'piano', blocked: true },
  '2,4': { object: 'piano', blocked: true },
  // Conservatory
  '0,6': { object: 'fountain', blocked: true },
  '1,5': { object: 'chair' },
  '2,6': { object: 'plant', blocked: true },
  '3,6': { object: 'rug' },
  // Study
  '2,2': { object: 'chair' },
  '3,0': { object: 'desk', blocked: true },
  '3,1': { object: 'rug' },
  // Dining Room
  '3,4': { object: 'chair' },
  '4,5': { object: 'table', blocked: true },
  '4,6': { object: 'table', blocked: true },
  '5,5': { object: 'chair' },
  '5,6': { object: 'chair' },
  '6,4': { object: 'rug' },
  '6,5': { object: 'chair' },
  // Lounge
  '5,0': { object: 'candelabra', blocked: true },
  '5,2': { object: 'rug' },
  '6,1': { object: 'fireplace', blocked: true },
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

export const case01: CaseDef = {
  id: 'case-01',
  number: 1,
  title: 'Midnight at Blackwood Estate',
  subtitle:
    'Seven characters were scattered across the estate when the lights went out. Finalize everyone to uncover who was alone with Victor.',
  difficulty: 'Medium',
  size: 7,
  rooms,
  squares,
  characters: [
    {
      id: 'alice',
      name: 'Alice',
      initial: 'A',
      gender: 'female',
      role: 'suspect',
      clueText: 'Alice was beside the bookcase.',
      landmarkObjects: ['bookcase'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'bookcase'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.alice, 'bookcase'),
    },
    {
      id: 'bruno',
      name: 'Bruno',
      initial: 'B',
      gender: 'male',
      role: 'suspect',
      clueText: 'Bruno was on a chair in the same room as a woman.',
      squareFilter: (square) => square.object === 'chair',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.bruno);
        if (square.object !== 'chair') return false;
        return ctx.charactersInRoom(square.roomId).some((id) => {
          if (id === 'bruno') return false;
          const ch = ctx.caseDef.characters.find((c) => c.id === id);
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
      landmarkObjects: ['piano'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'piano'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.clara, 'piano'),
    },
    {
      id: 'dorian',
      name: 'Dorian',
      initial: 'D',
      gender: 'male',
      role: 'suspect',
      clueText: 'Dorian was beside the fireplace.',
      landmarkObjects: ['fireplace'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'fireplace'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.dorian, 'fireplace'),
    },
    {
      id: 'elena',
      name: 'Elena',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Elena was beside the potted plant.',
      landmarkObjects: ['plant'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'plant'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.elena, 'plant'),
    },
    {
      id: 'felix',
      name: 'Felix',
      initial: 'F',
      gender: 'male',
      role: 'suspect',
      clueText: 'Felix was on a chair.',
      squareFilter: (square) => square.object === 'chair',
      check: (ctx) => ctx.squareAt(ctx.finalized.felix).object === 'chair',
    },
    {
      id: 'victor',
      name: 'Victor',
      initial: 'V',
      gender: 'male',
      role: 'victim',
      clueText: 'Victor was beside the dining table.',
      landmarkObjects: ['table'],
      squareFilter: (square, caseDef) => isNextToObject(caseDef, square, 'table'),
      check: (ctx) => ctx.isNextToObject(ctx.finalized.victor, 'table'),
    },
  ],
  solution: {
    finalized: {
      alice: { row: 0, col: 1 },
      bruno: { row: 2, col: 0 },
      clara: { row: 1, col: 3 },
      dorian: { row: 6, col: 2 },
      elena: { row: 3, col: 6 },
      felix: { row: 5, col: 5 },
      victor: { row: 4, col: 4 },
    },
    murdererId: 'felix',
    victimId: 'victor',
  },
};
