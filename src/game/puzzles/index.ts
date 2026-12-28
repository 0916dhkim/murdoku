import type { PuzzleDef } from '../types';
import { case01 } from './case01';
import { case02 } from './case02';
import { case03 } from './case03';
import { case04 } from './case04';

export const ALL_PUZZLES: PuzzleDef[] = [case01, case02, case03, case04];

export function getPuzzleById(id: string): PuzzleDef | undefined {
  return ALL_PUZZLES.find((puzzle) => puzzle.id === id);
}
