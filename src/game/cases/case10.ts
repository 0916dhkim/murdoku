import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';

const rooms: RoomDef[] = [
  { id: 'parlor', name: 'Parlor' },
  { id: 'library', name: 'Library' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'kitchen', name: 'Kitchen' },
];

const roomLayout: RoomId[][] = [
  ['parlor', 'parlor', 'parlor', 'library', 'library'],
  ['parlor', 'parlor', 'library', 'library', 'library'],
  ['conservatory', 'conservatory', 'library', 'library', 'library'],
  ['conservatory', 'conservatory', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'kitchen', 'kitchen', 'kitchen'],
];

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Parlor
  '0,0': { object: 'fireplace', blocked: true },
  '1,0': { object: 'chair' },
  '1,1': { object: 'rug' },
  // Library
  '0,4': { object: 'bookcase', blocked: true },
  '1,2': { object: 'rug' },
  '1,4': { object: 'chair' },
  '2,3': { object: 'desk', blocked: true },
  '2,4': { object: 'rug' },
  // Conservatory
  '2,0': { object: 'chair' },
  '3,1': { object: 'rug' },
  '4,0': { object: 'plant', blocked: true },
  // Kitchen
  '3,2': { object: 'chair' },
  '3,3': { object: 'stove', blocked: true },
  '3,4': { object: 'chair' },
  '4,2': { object: 'chair' },
  '4,4': { object: 'rug' },
};

const squares: SquareDef[] = [];
for (let row = 0; row < 5; row++) {
  for (let col = 0; col < 5; col++) {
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

export const case10: CaseDef = {
  id: 'case-10',
  number: 10,
  title: 'Tea in the Parlor',
  subtitle:
    'A compact four-room mystery for a quick warm-up. Use simple directions and room logic to find who was alone with Verna.',
  difficulty: 'Easy',
  size: 5,
  rooms,
  squares,
  characters: [
    {
      id: 'ben',
      name: 'Ben',
      initial: 'B',
      gender: 'male',
      role: 'suspect',
      clueText: 'Ben was in the Parlor, west of Chloe.',
      referencedRooms: ['parlor'],
      squareFilter: (square) => square.roomId === 'parlor',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.ben) === 'parlor' &&
        ctx.colOffset(ctx.finalized.ben, ctx.finalized.chloe) < 0,
    },
    {
      id: 'chloe',
      name: 'Chloe',
      initial: 'C',
      gender: 'female',
      role: 'suspect',
      clueText: 'Chloe was in the Conservatory, north of Leo.',
      referencedRooms: ['conservatory'],
      squareFilter: (square) => square.roomId === 'conservatory',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.chloe) === 'conservatory' &&
        ctx.rowOffset(ctx.finalized.chloe, ctx.finalized.leo) < 0,
    },
    {
      id: 'leo',
      name: 'Leo',
      initial: 'L',
      gender: 'male',
      role: 'suspect',
      clueText: 'Leo was on a chair in the Kitchen.',
      referencedRooms: ['kitchen'],
      squareFilter: (square) => square.roomId === 'kitchen' && square.object === 'chair',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.leo);
        return square.roomId === 'kitchen' && square.object === 'chair';
      },
    },
    {
      id: 'nora',
      name: 'Nora',
      initial: 'N',
      gender: 'female',
      role: 'suspect',
      clueText: 'Nora was on a rug, east of Leo.',
      squareFilter: (square) => square.object === 'rug',
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.nora).object === 'rug' &&
        ctx.colOffset(ctx.finalized.nora, ctx.finalized.leo) > 0,
    },
    {
      id: 'verna',
      name: 'Verna',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Verna was alone with the murderer.',
      check: () => true,
    },
  ],
  solution: {
    finalized: {
      ben: { row: 1, col: 0 },
      chloe: { row: 3, col: 1 },
      leo: { row: 4, col: 2 },
      nora: { row: 2, col: 4 },
      verna: { row: 0, col: 3 },
    },
    murdererId: 'nora',
    victimId: 'verna',
  },
};
