import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';
import { isAgainstWall, isOnEmptyFloor } from '../solver';

const rooms: RoomDef[] = [
  { id: 'parlor', name: 'Velvet Salon' },
  { id: 'archive', name: 'Archive' },
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'gallery', name: 'Gallery' },
  { id: 'study', name: 'Study' },
];

const roomLayout: RoomId[][] = [
  ['parlor', 'parlor', 'parlor', 'archive', 'archive', 'archive', 'kitchen'],
  ['parlor', 'parlor', 'parlor', 'archive', 'archive', 'archive', 'kitchen'],
  ['conservatory', 'parlor', 'parlor', 'gallery', 'gallery', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'gallery', 'gallery', 'gallery', 'kitchen', 'kitchen'],
  ['conservatory', 'conservatory', 'gallery', 'gallery', 'study', 'study', 'study'],
  ['conservatory', 'conservatory', 'gallery', 'gallery', 'gallery', 'study', 'study'],
  ['conservatory', 'conservatory', 'study', 'study', 'study', 'study', 'study'],
];

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Velvet Salon
  '0,1': { object: 'piano', blocked: true },
  '0,2': { object: 'piano', blocked: true },
  '1,0': { object: 'chair' },
  '2,2': { object: 'chair' },
  // Archive
  '0,5': { object: 'chair' },
  '1,3': { object: 'rug' },
  '1,4': { object: 'bookcase', blocked: true },
  '1,5': { object: 'rug' },
  // Kitchen
  '0,6': { object: 'stove', blocked: true },
  '1,6': { object: 'chair' },
  '2,6': { object: 'chair' },
  '3,5': { object: 'rug' },
  // Conservatory
  '2,0': { object: 'rug' },
  '3,0': { object: 'rug' },
  '4,0': { object: 'rug' },
  '4,1': { object: 'plant', blocked: true },
  '5,0': { object: 'chair' },
  '5,1': { object: 'chair' },
  '6,0': { object: 'fountain', blocked: true },
  '6,1': { object: 'rug' },
  // Gallery
  '2,3': { object: 'candelabra', blocked: true },
  '3,2': { object: 'chair' },
  '4,2': { object: 'chair' },
  '4,3': { object: 'rug' },
  '5,2': { object: 'rug' },
  // Study
  '4,6': { object: 'desk', blocked: true },
  '6,2': { object: 'chair' },
  '6,3': { object: 'chair' },
  '6,4': { object: 'chair' },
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

export const case06: CaseDef = {
  id: 'case-06',
  number: 6,
  title: 'The Velvet Salon',
  subtitle:
    'Every room in the house held at least one witness the night Vivian died. Untangle the overlapping clues to reveal the murderer.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  squares,
  generalClues: [
    {
      id: 'no-empty-rooms',
      text: 'No room was empty.',
      check: (ctx) => ctx.emptyRoomCount() === 0,
    },
  ],
  characters: [
    {
      id: 'amelia',
      name: 'Amelia',
      initial: 'A',
      gender: 'female',
      role: 'suspect',
      clueText: 'Amelia was not beside a wall, and not in the Study.',
      squareFilter: (square, caseDef) =>
        square.roomId !== 'study' && !isAgainstWall(caseDef, square),
      check: (ctx) => {
        const coord = ctx.finalized.amelia;
        return ctx.roomOf(coord) !== 'study' && !ctx.isAgainstWall(coord);
      },
    },
    {
      id: 'caleb',
      name: 'Caleb',
      initial: 'C',
      gender: 'male',
      role: 'suspect',
      clueText: 'Caleb was in the Archive, 2 columns east of Amelia.',
      referencedRooms: ['archive'],
      squareFilter: (square) => square.roomId === 'archive',
      check: (ctx) => {
        const coord = ctx.finalized.caleb;
        return (
          ctx.roomOf(coord) === 'archive' &&
          ctx.colOffset(coord, ctx.finalized.amelia) === 2
        );
      },
    },
    {
      id: 'doris',
      name: 'Doris',
      initial: 'D',
      gender: 'female',
      role: 'suspect',
      clueText: 'Doris was on a chair in the Kitchen.',
      referencedRooms: ['kitchen'],
      squareFilter: (square) => square.roomId === 'kitchen' && square.object === 'chair',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.doris);
        return square.roomId === 'kitchen' && square.object === 'chair';
      },
    },
    {
      id: 'henry',
      name: 'Henry',
      initial: 'H',
      gender: 'male',
      role: 'suspect',
      clueText:
        'Henry was on an empty floor square in the Gallery or Study, and shared a room with someone else on a chair.',
      referencedRooms: ['gallery', 'study'],
      squareFilter: (square, caseDef) =>
        (square.roomId === 'gallery' || square.roomId === 'study') &&
        isOnEmptyFloor(caseDef, square),
      check: (ctx) => {
        const coord = ctx.finalized.henry;
        const room = ctx.roomOf(coord);
        return (
          (room === 'gallery' || room === 'study') &&
          ctx.isOnEmptyFloor(coord) &&
          ctx.sharesRoomWithMatching(
            'henry',
            (otherId) => ctx.squareAt(ctx.finalized[otherId]).object === 'chair',
          )
        );
      },
    },
    {
      id: 'naomi',
      name: 'Naomi',
      initial: 'N',
      gender: 'female',
      role: 'suspect',
      clueText: 'Naomi was on a chair, 2 rows south of Amelia.',
      squareFilter: (square) => square.object === 'chair' && square.row >= 2,
      check: (ctx) => {
        const coord = ctx.finalized.naomi;
        return (
          ctx.squareAt(coord).object === 'chair' &&
          ctx.rowOffset(coord, ctx.finalized.amelia) === 2
        );
      },
    },
    {
      id: 'simon',
      name: 'Simon',
      initial: 'S',
      gender: 'male',
      role: 'suspect',
      clueText: 'Simon was the only character on a rug, and was in the Conservatory.',
      referencedRooms: ['conservatory'],
      squareFilter: (square) => square.roomId === 'conservatory' && square.object === 'rug',
      check: (ctx) => {
        const coord = ctx.finalized.simon;
        return (
          ctx.roomOf(coord) === 'conservatory' &&
          ctx.isOnlyCharacterOnObject('simon', 'rug')
        );
      },
    },
    {
      id: 'vivian',
      name: 'Vivian',
      initial: 'V',
      gender: 'female',
      role: 'victim',
      clueText: 'Vivian was alone with the murderer.',
      check: () => true,
    },
  ],
  solution: {
    finalized: {
      amelia: { row: 1, col: 1 },
      caleb: { row: 0, col: 3 },
      doris: { row: 2, col: 6 },
      henry: { row: 5, col: 5 },
      naomi: { row: 3, col: 2 },
      simon: { row: 4, col: 0 },
      vivian: { row: 6, col: 4 },
    },
    murdererId: 'henry',
    victimId: 'vivian',
  },
};
