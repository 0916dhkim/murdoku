import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';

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
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library', 'study', 'study'],
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library', 'study', 'study'],
  ['ballroom', 'ballroom', 'ballroom', 'ballroom', 'library', 'library', 'library', 'study', 'study'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'conservatory', 'dining', 'dining', 'dining', 'kitchen', 'kitchen', 'kitchen'],
];

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Ballroom
  '0,1': { object: 'candelabra', blocked: true },
  '1,1': { object: 'piano', blocked: true },
  '1,2': { object: 'piano', blocked: true },
  '2,2': { object: 'chair' },
  '3,0': { object: 'rug' },
  // Library
  '0,5': { object: 'bookcase', blocked: true },
  '0,6': { object: 'bookcase', blocked: true },
  '2,4': { object: 'rug' },
  '3,5': { object: 'chair' },
  // Study
  '0,8': { object: 'desk', blocked: true },
  '1,7': { object: 'chair' },
  '2,8': { object: 'fireplace', blocked: true },
  '3,8': { object: 'rug' },
  // Conservatory
  '4,1': { object: 'rug' },
  '5,2': { object: 'fountain', blocked: true },
  '6,0': { object: 'chair' },
  '7,0': { object: 'rug' },
  '8,0': { object: 'plant', blocked: true },
  '8,1': { object: 'chair' },
  // Dining Room
  '5,3': { object: 'table', blocked: true },
  '5,4': { object: 'table', blocked: true },
  '6,3': { object: 'chair' },
  '6,4': { object: 'rug' },
  '7,5': { object: 'rug' },
  '8,5': { object: 'candelabra', blocked: true },
  // Kitchen
  '4,7': { object: 'stove', blocked: true },
  '5,6': { object: 'stove', blocked: true },
  '5,8': { object: 'chair' },
  '6,8': { object: 'rug' },
  '7,7': { object: 'chair' },
  '8,8': { object: 'stove', blocked: true },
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

export const case08: CaseDef = {
  id: 'case-08',
  number: 8,
  title: 'The Grand Conservatory',
  subtitle:
    'Nine characters across six sprawling rooms. Follow two long deduction chains to uncover who was alone with Violet.',
  difficulty: 'Hard',
  size: 9,
  rooms,
  squares,
  characters: [
    {
      id: 'albert',
      name: 'Albert',
      initial: 'A',
      gender: 'male',
      role: 'suspect',
      clueText: 'Albert was alone with a woman in the Ballroom.',
      referencedRooms: ['ballroom'],
      squareFilter: (square) => square.roomId === 'ballroom',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.albert) === 'ballroom' &&
        ctx.isAloneWithGender('albert', 'female'),
    },
    {
      id: 'bianca',
      name: 'Bianca',
      initial: 'B',
      gender: 'female',
      role: 'suspect',
      clueText: 'Bianca was on a chair, 2 rows south of Albert.',
      squareFilter: (square) => square.object === 'chair' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.bianca).object === 'chair' &&
        ctx.rowOffset(ctx.finalized.bianca, ctx.finalized.albert) === 2,
    },
    {
      id: 'cyrus',
      name: 'Cyrus',
      initial: 'C',
      gender: 'male',
      role: 'suspect',
      clueText: 'Cyrus was on a rug, 2 rows south of Bianca.',
      squareFilter: (square) => square.object === 'rug' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.cyrus).object === 'rug' &&
        ctx.rowOffset(ctx.finalized.cyrus, ctx.finalized.bianca) === 2,
    },
    {
      id: 'delia',
      name: 'Delia',
      initial: 'D',
      gender: 'female',
      role: 'suspect',
      clueText: 'Delia was on a chair, 2 rows south of Cyrus.',
      squareFilter: (square) => square.object === 'chair' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.delia).object === 'chair' &&
        ctx.rowOffset(ctx.finalized.delia, ctx.finalized.cyrus) === 2,
    },
    {
      id: 'edwin',
      name: 'Edwin',
      initial: 'E',
      gender: 'male',
      role: 'suspect',
      clueText: 'Edwin was in the Library, east of Hannah.',
      referencedRooms: ['library'],
      squareFilter: (square) => square.roomId === 'library',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.edwin) === 'library' &&
        ctx.colOffset(ctx.finalized.edwin, ctx.finalized.hannah) > 0,
    },
    {
      id: 'flora',
      name: 'Flora',
      initial: 'F',
      gender: 'female',
      role: 'suspect',
      clueText: 'Flora was alone in the Study, 2 rows south of Edwin.',
      referencedRooms: ['study'],
      squareFilter: (square) => square.roomId === 'study',
      check: (ctx) =>
        ctx.roomOf(ctx.finalized.flora) === 'study' &&
        ctx.isAloneInRoom('flora') &&
        ctx.rowOffset(ctx.finalized.flora, ctx.finalized.edwin) === 2,
    },
    {
      id: 'grant',
      name: 'Grant',
      initial: 'G',
      gender: 'male',
      role: 'suspect',
      clueText: 'Grant was on a chair, 2 rows south of Flora.',
      squareFilter: (square) => square.object === 'chair' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.grant).object === 'chair' &&
        ctx.rowOffset(ctx.finalized.grant, ctx.finalized.flora) === 2,
    },
    {
      id: 'hannah',
      name: 'Hannah',
      initial: 'H',
      gender: 'female',
      role: 'suspect',
      clueText: 'Hannah was on a rug, 2 rows south of Grant.',
      squareFilter: (square) => square.object === 'rug' && square.row >= 2,
      check: (ctx) =>
        ctx.squareAt(ctx.finalized.hannah).object === 'rug' &&
        ctx.rowOffset(ctx.finalized.hannah, ctx.finalized.grant) === 2,
    },
    {
      id: 'violet',
      name: 'Violet',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Violet was alone with the murderer.',
      check: () => true,
    },
  ],
  solution: {
    finalized: {
      albert: { row: 0, col: 3 },
      bianca: { row: 2, col: 2 },
      cyrus: { row: 4, col: 1 },
      delia: { row: 6, col: 0 },
      edwin: { row: 1, col: 6 },
      flora: { row: 3, col: 7 },
      grant: { row: 5, col: 8 },
      hannah: { row: 7, col: 5 },
      violet: { row: 8, col: 4 },
    },
    murdererId: 'hannah',
    victimId: 'violet',
  },
};
