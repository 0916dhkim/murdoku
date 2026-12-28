import type { CaseDef, ObjectType, RoomDef, RoomId, SquareDef } from '../types';

const rooms: RoomDef[] = [
  { id: 'library', name: 'Library' },
  { id: 'study', name: 'Study' },
  { id: 'conservatory', name: 'Conservatory' },
  { id: 'lounge', name: 'Lounge' },
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'dining', name: 'Dining Room' },
];

const roomLayout: RoomId[][] = [
  ['library', 'library', 'library', 'study', 'study', 'conservatory', 'conservatory'],
  ['library', 'library', 'library', 'study', 'study', 'conservatory', 'conservatory'],
  ['library', 'lounge', 'lounge', 'study', 'study', 'conservatory', 'conservatory'],
  ['kitchen', 'lounge', 'lounge', 'dining', 'dining', 'conservatory', 'conservatory'],
  ['kitchen', 'lounge', 'lounge', 'dining', 'dining', 'dining', 'conservatory'],
  ['kitchen', 'kitchen', 'lounge', 'lounge', 'dining', 'dining', 'dining'],
  ['kitchen', 'kitchen', 'lounge', 'lounge', 'dining', 'dining', 'dining'],
];

const objectMap: Record<string, { object: ObjectType; blocked?: boolean }> = {
  // Library
  '0,1': { object: 'bookcase', blocked: true },
  '0,2': { object: 'chair' },
  '1,0': { object: 'chair' },
  '1,2': { object: 'rug' },
  '2,0': { object: 'rug' },
  // Study
  '0,4': { object: 'desk', blocked: true },
  '1,3': { object: 'chair' },
  '2,4': { object: 'rug' },
  // Conservatory
  '0,5': { object: 'chair' },
  '0,6': { object: 'fountain', blocked: true },
  '1,5': { object: 'rug' },
  '1,6': { object: 'chair' },
  '2,6': { object: 'chair' },
  '3,5': { object: 'plant', blocked: true },
  '4,6': { object: 'chair' },
  // Lounge
  '2,1': { object: 'chair' },
  '3,2': { object: 'rug' },
  '4,1': { object: 'fireplace', blocked: true },
  '4,2': { object: 'rug' },
  '6,2': { object: 'candelabra', blocked: true },
  '6,3': { object: 'chair' },
  // Kitchen
  '3,0': { object: 'stove', blocked: true },
  '5,1': { object: 'chair' },
  '6,0': { object: 'rug' },
  // Dining Room
  '3,3': { object: 'rug' },
  '3,4': { object: 'rug' },
  '4,4': { object: 'table', blocked: true },
  '4,5': { object: 'table', blocked: true },
  '5,3': { object: 'rug' },
  '5,6': { object: 'chair' },
  '6,4': { object: 'rug' },
  '6,5': { object: 'rug' },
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

export const case05: CaseDef = {
  id: 'case-05',
  number: 5,
  title: 'The Clockwork Study',
  subtitle:
    'No one heard Vance fall, and no one agrees where he was last seen. Follow the shifting clues to deduce every square.',
  difficulty: 'Hard',
  size: 7,
  rooms,
  squares,
  characters: [
    {
      id: 'beatrice',
      name: 'Beatrice',
      initial: 'B',
      gender: 'female',
      role: 'suspect',
      clueText: 'Beatrice was alone in her room, on a rug in the same column as the desk.',
      landmarkObjects: ['desk'],
      squareFilter: (square) => square.object === 'rug' && square.col === 4,
      check: (ctx) => {
        const coord = ctx.finalized.beatrice;
        const square = ctx.squareAt(coord);
        return (
          square.object === 'rug' &&
          coord.col === 4 &&
          ctx.charactersInRoom(square.roomId).length === 1
        );
      },
    },
    {
      id: 'charles',
      name: 'Charles',
      initial: 'C',
      gender: 'male',
      role: 'suspect',
      clueText: 'Charles was on a rug, 2 rows south of Diana.',
      squareFilter: (square) => square.object === 'rug' && square.row >= 2,
      check: (ctx) => {
        const coord = ctx.finalized.charles;
        return (
          ctx.squareAt(coord).object === 'rug' &&
          coord.row === ctx.finalized.diana.row + 2
        );
      },
    },
    {
      id: 'diana',
      name: 'Diana',
      initial: 'D',
      gender: 'female',
      role: 'suspect',
      clueText: 'Diana was alone in the Library, on a chair.',
      referencedRooms: ['library'],
      squareFilter: (square) => square.roomId === 'library' && square.object === 'chair',
      check: (ctx) => {
        const square = ctx.squareAt(ctx.finalized.diana);
        return (
          square.roomId === 'library' &&
          square.object === 'chair' &&
          ctx.charactersInRoom('library').length === 1
        );
      },
    },
    {
      id: 'edgar',
      name: 'Edgar',
      initial: 'E',
      gender: 'male',
      role: 'suspect',
      clueText: 'Edgar was on a chair in the same room as Fiona.',
      squareFilter: (square) => square.object === 'chair',
      check: (ctx) => {
        const edgarSquare = ctx.squareAt(ctx.finalized.edgar);
        return (
          edgarSquare.object === 'chair' &&
          edgarSquare.roomId === ctx.roomOf(ctx.finalized.fiona)
        );
      },
    },
    {
      id: 'fiona',
      name: 'Fiona',
      initial: 'F',
      gender: 'female',
      role: 'suspect',
      clueText: 'Fiona was in the Conservatory, north of Diana.',
      referencedRooms: ['conservatory'],
      squareFilter: (square) => square.roomId === 'conservatory',
      check: (ctx) => {
        const coord = ctx.finalized.fiona;
        return (
          ctx.roomOf(coord) === 'conservatory' &&
          coord.row < ctx.finalized.diana.row
        );
      },
    },
    {
      id: 'graham',
      name: 'Graham',
      initial: 'G',
      gender: 'male',
      role: 'suspect',
      clueText: 'Graham was alone in his room, on a chair in the same column as the fireplace.',
      landmarkObjects: ['fireplace'],
      squareFilter: (square) => square.object === 'chair' && square.col === 1,
      check: (ctx) => {
        const coord = ctx.finalized.graham;
        const square = ctx.squareAt(coord);
        return (
          square.object === 'chair' &&
          coord.col === 1 &&
          ctx.charactersInRoom(square.roomId).length === 1
        );
      },
    },
    {
      id: 'vance',
      name: 'Vance',
      initial: 'V',
      gender: 'male',
      role: 'victim',
      clueText: 'Vance was alone with the murderer.',
      check: () => true,
    },
  ],
  solution: {
    finalized: {
      beatrice: { row: 2, col: 4 },
      charles: { row: 3, col: 2 },
      diana: { row: 1, col: 0 },
      edgar: { row: 4, col: 6 },
      fiona: { row: 0, col: 5 },
      graham: { row: 5, col: 1 },
      vance: { row: 6, col: 3 },
    },
    murdererId: 'charles',
    victimId: 'vance',
  },
};
