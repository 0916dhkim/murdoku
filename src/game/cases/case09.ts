import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { getSquare, isOnEmptyFloor } from '../solver';

const rooms: RoomDef[] = [
  { id: 'ballroom', name: 'Ballroom' },
  { id: 'library', name: 'Library' },
  { id: 'study', name: 'Study' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'dining', name: 'Dining Room' },
  { id: 'kitchen', name: 'Kitchen' },
];

const roomLayout: RoomId[][] = [
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library', 'study', 'study'],
  ['ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library', 'library', 'study', 'study'],
  ['ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library', 'study', 'study', 'study'],
  ['conservatory', 'conservatory', 'ballroom', 'dining', 'dining', 'dining', 'study', 'study', 'study'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'dining', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen', 'kitchen'],
];

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Ballroom
  '1,0': { object: 'chair' },
  '1,1': { object: 'piano', blocked: true },
  '1,2': { object: 'piano', blocked: true },
  '2,0': { object: 'rug' },
  '3,2': { object: 'chair' },
  // Library
  '0,6': { object: 'chair' },
  '1,4': { object: 'chair' },
  '1,5': { object: 'rug' },
  '2,4': { object: 'bookcase', blocked: true },
  '2,5': { object: 'bookcase', blocked: true },
  // Study
  '0,8': { object: 'desk', blocked: true },
  '1,7': { object: 'rug' },
  '2,6': { object: 'rug' },
  '2,8': { object: 'fireplace', blocked: true },
  '3,6': { object: 'chair' },
  '3,7': { object: 'rug' },
  '3,8': { object: 'rug' },
  // Conservatory
  '3,0': { object: 'plant', blocked: true },
  '4,2': { object: 'chair' },
  '5,1': { object: 'fountain', blocked: true },
  '6,1': { object: 'rug' },
  '7,2': { object: 'rug' },
  '8,0': { object: 'plant', blocked: true },
  '8,1': { object: 'chair' },
  // Dining Room
  '3,4': { object: 'candelabra', blocked: true },
  '4,3': { object: 'chair' },
  '4,6': { object: 'rug' },
  '5,4': { object: 'table', blocked: true },
  '5,5': { object: 'table', blocked: true },
  '6,3': { object: 'rug' },
  '6,4': { object: 'chair' },
  '6,5': { object: 'chair' },
  '7,5': { object: 'chair' },
  // Kitchen
  '4,7': { object: 'chair' },
  '4,8': { object: 'stove', blocked: true },
  '7,8': { object: 'plant', blocked: true },
  '8,5': { object: 'chair' },
  '8,6': { object: 'rug' },
  '8,8': { object: 'rug' },
};

const squares: SquareDef[] = [];
for (let row = 0; row < 9; row++) {
  for (let col = 0; col < 9; col++) {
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

export const case09: CaseDef = {
  id: 'case-09',
  number: 9,
  title: 'Midnight at Meridian Hall',
  subtitle:
    'Six interlocking wings and nine distinct witnesses. Combine room boundaries, objects, and relative positions to unmask Vernon’s murderer.',
  difficulty: 'Hard',
  size: 9,
  rooms,
  squares,
  characters: [
    {
      id: 'alistair',
      name: 'Alistair',
      initial: 'A',
      gender: 'male',
      role: 'suspect',
      clueText: 'Alistair was alone with a woman in the Ballroom.',
      referencedRooms: ['ballroom'],
      squareFilter: (square) => square.roomId === 'ballroom',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.alistair) === 'ballroom' &&
        ctx.isAloneWithGender('alistair', 'female'),
    },
    {
      id: 'camilla',
      name: 'Camilla',
      initial: 'C',
      gender: 'female',
      role: 'suspect',
      clueText: 'Camilla was in the Ballroom, 2 rows south of Alistair.',
      referencedRooms: ['ballroom'],
      squareFilter: (square) => square.roomId === 'ballroom',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.camilla) === 'ballroom' &&
        ctx.rowOffset(ctx.finalized.camilla, ctx.finalized.alistair) === 2,
      prunePartial: (f) =>
        !f.alistair || !f.camilla || f.camilla.row === f.alistair.row + 2,
    },
    {
      id: 'edith',
      name: 'Edith',
      initial: 'E',
      gender: 'female',
      role: 'suspect',
      clueText: 'Edith was in the Library, west of Gordon.',
      referencedRooms: ['library'],
      squareFilter: (square) => square.roomId === 'library',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.edith) === 'library' &&
        ctx.colOffset(ctx.finalized.edith, ctx.finalized.gordon) < 0,
      prunePartial: (f) => !f.edith || !f.gordon || f.edith.col < f.gordon.col,
    },
    {
      id: 'gordon',
      name: 'Gordon',
      initial: 'G',
      gender: 'male',
      role: 'suspect',
      clueText: 'Gordon was the only character on a rug, in the Study.',
      referencedRooms: ['study'],
      squareFilter: (square) => square.roomId === 'study' && square.object === 'rug',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.gordon) === 'study' &&
        ctx.isOnlyCharacterOnObject('gordon', 'rug'),
      prunePartial: (f, caseDef) => {
        for (const [id, coord] of Object.entries(f)) {
          if (!coord || id === 'gordon') continue;
          if (getSquare(caseDef, coord.row, coord.col)?.object === 'rug') return false;
        }
        return true;
      },
    },
    {
      id: 'irene',
      name: 'Irene',
      initial: 'I',
      gender: 'female',
      role: 'suspect',
      clueText: 'Irene was not on any object, 2 columns west of Camilla.',
      squareFilter: (square, caseDef) =>
        isOnEmptyFloor(caseDef, square) && square.col <= 6,
      check: (ctx) =>
        ctx.isOnEmptyFloor(ctx.finalized.irene) &&
        ctx.colOffset(ctx.finalized.camilla, ctx.finalized.irene) === 2,
      prunePartial: (f) =>
        !f.irene || !f.camilla || f.camilla.col - f.irene.col === 2,
    },
    {
      id: 'lionel',
      name: 'Lionel',
      initial: 'L',
      gender: 'male',
      role: 'suspect',
      clueText: 'Lionel was on a chair, immediately northwest of Miriam.',
      squareFilter: (square) => square.object === 'chair',
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.lionel).object === 'chair' &&
        ctx.isImmediatelyDiagonal(ctx.finalized.lionel, ctx.finalized.miriam, 'nw'),
      prunePartial: (f) =>
        !f.lionel ||
        !f.miriam ||
        (f.miriam.row - f.lionel.row === 1 && f.miriam.col - f.lionel.col === 1),
    },
    {
      id: 'miriam',
      name: 'Miriam',
      initial: 'M',
      gender: 'female',
      role: 'suspect',
      clueText: 'Miriam was in the Dining Room, with someone else on a chair.',
      referencedRooms: ['dining'],
      squareFilter: (square) => square.roomId === 'dining',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.miriam) === 'dining' &&
        ctx.sharesRoomWithMatching(
          'miriam',
          (otherId) => ctx.squareAt(ctx.finalized[otherId]).object === 'chair',
        ),
    },
    {
      id: 'rupert',
      name: 'Rupert',
      initial: 'R',
      gender: 'male',
      role: 'suspect',
      clueText: 'Rupert was in the Kitchen, east of Gordon.',
      referencedRooms: ['kitchen'],
      squareFilter: (square) => square.roomId === 'kitchen',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.rupert) === 'kitchen' &&
        ctx.colOffset(ctx.finalized.rupert, ctx.finalized.gordon) > 0,
      prunePartial: (f) => !f.rupert || !f.gordon || f.rupert.col > f.gordon.col,
    },
    {
      id: 'vernon',
      name: 'Vernon',
      initial: 'V',
      gender: 'male',
      role: 'victim',
      clueText: 'Vernon was alone with the murderer.',
      check: () => true,
    },
  ],
  solution: {
    finalized: {
      alistair: { row: 0, col: 3 },
      camilla: { row: 2, col: 2 },
      edith: { row: 1, col: 6 },
      gordon: { row: 3, col: 7 },
      irene: { row: 4, col: 0 },
      lionel: { row: 6, col: 4 },
      miriam: { row: 7, col: 5 },
      rupert: { row: 5, col: 8 },
      vernon: { row: 8, col: 1 },
    },
    murdererId: 'irene',
    victimId: 'vernon',
  },
};
