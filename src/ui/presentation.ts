import type { CharacterId, Coord, PuzzleDef, RoomId } from '../game/types';

export type ToolMode = 'place' | 'note' | 'eliminate' | 'erase';

export const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

const ROOM_PALETTE = [
  '#eef2f7',
  '#ebf5ee',
  '#f7f1e6',
  '#f6ecef',
  '#f3eff7',
  '#eef5f5',
];

const SUSPECT_PALETTE = [
  '#2f6f9f',
  '#2e7d5b',
  '#9c5a2d',
  '#6b4c9a',
  '#b04863',
  '#3f6e78',
];

const VICTIM_COLOR = '#b5312c';

export function formatCoord(coord: Coord): string {
  return `${COL_LABELS[coord.col] ?? String(coord.col + 1)}${coord.row + 1}`;
}

export function getRoomColors(puzzle: PuzzleDef): Record<RoomId, string> {
  const colors: Record<RoomId, string> = {};
  puzzle.rooms.forEach((room, idx) => {
    colors[room.id] = ROOM_PALETTE[idx % ROOM_PALETTE.length];
  });
  return colors;
}

export function getCharacterColors(puzzle: PuzzleDef): Record<CharacterId, string> {
  const colors: Record<CharacterId, string> = {};
  let suspectIdx = 0;
  for (const ch of puzzle.characters) {
    if (ch.role === 'victim') {
      colors[ch.id] = VICTIM_COLOR;
    } else {
      colors[ch.id] = SUSPECT_PALETTE[suspectIdx % SUSPECT_PALETTE.length];
      suspectIdx++;
    }
  }
  return colors;
}

export function getRoomLabelCoords(puzzle: PuzzleDef): Record<RoomId, Coord> {
  const anchors: Record<RoomId, Coord> = {};
  for (const tile of puzzle.tiles) {
    const existing = anchors[tile.roomId];
    if (
      !existing ||
      tile.row < existing.row ||
      (tile.row === existing.row && tile.col < existing.col)
    ) {
      anchors[tile.roomId] = { row: tile.row, col: tile.col };
    }
  }
  return anchors;
}
