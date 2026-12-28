import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { isOnEmptyFloor } from '../solver';

const rooms: RoomDef[] = [
  { id: 'ballroom', name: 'Ballroom' },
  { id: 'library', name: 'Library' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'study', name: 'Study' },
  { id: 'dining', name: 'Dining Room' },
];

const roomLayout: RoomId[][] = [
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library'],
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library'],
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library'],
  ['conservatory', 'conservatory', 'conservatory', 'study', 'study', 'dining', 'dining'],
  ['conservatory', 'conservatory', 'conservatory', 'study', 'study', 'dining', 'dining'],
  ['conservatory', 'conservatory', 'conservatory', 'study', 'study', 'dining', 'dining'],
  ['conservatory', 'conservatory', 'conservatory', 'study', 'study', 'dining', 'dining'],
];

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Ballroom
  '0,1': { object: 'candelabra', blocked: true },
  '1,0': { object: 'piano', blocked: true },
  '1,1': { object: 'piano', blocked: true },
  '2,2': { object: 'chair' },
  // Library
  '1,4': { object: 'chair' },
  '2,4': { object: 'rug' },
  '2,5': { object: 'bookcase', blocked: true },
  '2,6': { object: 'bookcase', blocked: true },
  // Conservatory
  '3,1': { object: 'chair' },
  '4,1': { object: 'rug' },
  '5,0': { object: 'rug' },
  '5,2': { object: 'fountain', blocked: true },
  '6,0': { object: 'plant', blocked: true },
  // Study
  '3,3': { object: 'chair' },
  '3,4': { object: 'desk', blocked: true },
  '4,3': { object: 'rug' },
  '4,4': { object: 'fireplace', blocked: true },
  '5,4': { object: 'rug' },
  '6,4': { object: 'rug' },
  // Dining Room
  '3,6': { object: 'chair' },
  '4,6': { object: 'rug' },
  '6,5': { object: 'table', blocked: true },
  '6,6': { object: 'table', blocked: true },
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

export const case07: CaseDef = {
  id: 'case-07',
  number: 7,
  title: 'Masks at Ashwood House',
  subtitle:
    'Two shifting chains of clues wind through five grand rooms. Deduct every square to uncover who was alone with Vaughn.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  squares,
  characters: [
    {
      id: 'audrey',
      name: 'Audrey',
      initial: 'A',
      gender: 'female',
      role: 'suspect',
      clueText: 'Audrey was alone with a man in the Ballroom.',
      referencedRooms: ['ballroom'],
      squareFilter: (square) => square.roomId === 'ballroom',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.audrey) === 'ballroom' &&
        ctx.isAloneWithGender('audrey', 'male'),
    },
    {
      id: 'bram',
      name: 'Bram',
      initial: 'B',
      gender: 'male',
      role: 'suspect',
      clueText: 'Bram was on a chair, 2 rows south of Audrey.',
      squareFilter: (square) => square.object === 'chair' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.bram).object === 'chair' &&
        ctx.rowOffset(ctx.finalized.bram, ctx.finalized.audrey) === 2,
    },
    {
      id: 'corinne',
      name: 'Corinne',
      initial: 'C',
      gender: 'female',
      role: 'suspect',
      clueText: 'Corinne was in the Library, 2 rows north of Desmond.',
      referencedRooms: ['library'],
      squareFilter: (square) => square.roomId === 'library',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.corinne) === 'library' &&
        ctx.rowOffset(ctx.finalized.desmond, ctx.finalized.corinne) === 2,
    },
    {
      id: 'desmond',
      name: 'Desmond',
      initial: 'D',
      gender: 'male',
      role: 'suspect',
      clueText: 'Desmond was alone in the Dining Room, not on any object.',
      referencedRooms: ['dining'],
      squareFilter: (square, caseDef) =>
        square.roomId === 'dining' && isOnEmptyFloor(caseDef, square),
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.desmond) === 'dining' &&
        ctx.isAloneInRoom('desmond') &&
        ctx.isOnEmptyFloor(ctx.finalized.desmond),
    },
    {
      id: 'estelle',
      name: 'Estelle',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Estelle was on a rug, 2 rows south of Bram.',
      squareFilter: (square) => square.object === 'rug' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.estelle).object === 'rug' &&
        ctx.rowOffset(ctx.finalized.estelle, ctx.finalized.bram) === 2,
    },
    {
      id: 'frederick',
      name: 'Frederick',
      initial: 'F',
      gender: 'male',
      role: 'suspect',
      clueText: 'Frederick was on a rug, 2 rows south of Desmond.',
      squareFilter: (square) => square.object === 'rug' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.frederick).object === 'rug' &&
        ctx.rowOffset(ctx.finalized.frederick, ctx.finalized.desmond) === 2,
    },
    {
      id: 'vaughn',
      name: 'Vaughn',
      initial: 'V',
      gender: 'male',
      role: 'victim',
      clueText: 'Vaughn was alone with the murderer.',
      check: () => true,
    },
  ],
  solution: {
    finalized: {
      audrey: { row: 0, col: 0 },
      bram: { row: 2, col: 2 },
      corinne: { row: 1, col: 6 },
      desmond: { row: 3, col: 5 },
      estelle: { row: 4, col: 1 },
      frederick: { row: 5, col: 4 },
      vaughn: { row: 6, col: 3 },
    },
    murdererId: 'frederick',
    victimId: 'vaughn',
  },
};
