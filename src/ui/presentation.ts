import type { CharacterId, Coord, PuzzleDef, RoomId } from '../game/types';

export type ToolMode = 'add' | 'eliminate' | 'erase';

export const CLUE_HIGHLIGHT_COLOR = '#2563eb';
export const HOLD_TO_FINALIZE_MS = 760;
export const HOLD_ANIMATION_DELAY_MS = 140;
export const HOLD_RING_FILL_MS = HOLD_TO_FINALIZE_MS - HOLD_ANIMATION_DELAY_MS;
export const FINALIZE_RIPPLE_STEP_MS = 45;

const SUSPECT_PALETTE = [
  '#245d8f',
  '#1f6f4c',
  '#9c5024',
  '#644196',
  '#a63a5a',
  '#35626d',
];

const VICTIM_COLOR = '#b5312c';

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
