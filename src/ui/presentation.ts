import type { CaseDef, CharacterId, Coord, RoomId } from '../game/types';

export type ToolMode = 'add' | 'cross-out' | 'erase';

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
  '#b57b1c',
  '#0f766e',
  '#a33b68',
  '#475569',
];

const VICTIM_COLOR = '#b5312c';

export function getCharacterColors(caseDef: CaseDef): Record<CharacterId, string> {
  const colors: Record<CharacterId, string> = {};
  let suspectIdx = 0;
  for (const ch of caseDef.characters) {
    if (ch.role === 'victim') {
      colors[ch.id] = VICTIM_COLOR;
    } else {
      colors[ch.id] = SUSPECT_PALETTE[suspectIdx % SUSPECT_PALETTE.length];
      suspectIdx++;
    }
  }
  return colors;
}

export function getRoomLabelCoords(caseDef: CaseDef): Record<RoomId, Coord> {
  const anchors: Record<RoomId, Coord> = {};
  for (const square of caseDef.squares) {
    const existing = anchors[square.roomId];
    if (
      !existing ||
      square.row < existing.row ||
      (square.row === existing.row && square.col < existing.col)
    ) {
      anchors[square.roomId] = { row: square.row, col: square.col };
    }
  }
  return anchors;
}
