import { describe, expect, it } from 'vitest';
import { ALL_CASES } from './cases';
import { case01 } from './cases/case01';
import {
  buildClueContext,
  coordKey,
  getCharacterClueText,
  getClueHighlights,
  getSquare,
  isNextToObject,
  solveCase,
  validateFinalized,
} from './solver';
import type { CaseDef } from './types';

function assertRoomsContiguous(caseDef: CaseDef) {
  for (const room of caseDef.rooms) {
    const roomSquares = caseDef.squares.filter((s) => s.roomId === room.id);
    expect(roomSquares.length, `Room ${room.id} in ${caseDef.id} is empty`).toBeGreaterThan(0);

    const visited = new Set<string>();
    const queue = [roomSquares[0]];
    visited.add(coordKey(roomSquares[0].row, roomSquares[0].col));

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const next = getSquare(caseDef, curr.row + dr, curr.col + dc);
        if (!next || next.roomId !== room.id) continue;
        const k = coordKey(next.row, next.col);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push(next);
        }
      }
    }

    expect(
      visited.size,
      `Room ${room.id} in ${caseDef.id} is not orthogonally contiguous`,
    ).toBe(roomSquares.length);
  }
}

describe.each(ALL_CASES)('Case #$number: $title ($size×$size)', (caseDef) => {
  it('has valid 7x7 structure and contiguous rooms', () => {
    expect(caseDef.size).toBe(7);
    expect(caseDef.squares).toHaveLength(49);
    expect(caseDef.characters).toHaveLength(7);
    assertRoomsContiguous(caseDef);
  });

  it('has exactly one valid solution matching the declared ground truth', () => {
    const solutions = solveCase(caseDef, { maxSolutions: 10 });
    expect(solutions).toHaveLength(1);
    expect(solutions[0].finalized).toEqual(caseDef.solution.finalized);
    expect(solutions[0].murdererId).toBe(caseDef.solution.murdererId);
    expect(solutions[0].victimId).toBe(caseDef.solution.victimId);
  });

  it('validates the ground-truth solution and rejects partial boards', () => {
    const full = validateFinalized(caseDef, caseDef.solution.finalized);
    expect(full.isComplete).toBe(true);
    expect(full.isValid).toBe(true);
    expect(full.murdererId).toBe(caseDef.solution.murdererId);
    expect(full.victimId).toBe(caseDef.solution.victimId);
    expect(full.violatedClueIds).toEqual([]);

    const partial = { ...caseDef.solution.finalized };
    delete partial[caseDef.solution.murdererId];
    const incomplete = validateFinalized(caseDef, partial);
    expect(incomplete.isComplete).toBe(false);
    expect(incomplete.isValid).toBe(false);
  });

  it('uses every character clue (removing any single clue allows multiple solutions)', () => {
    for (const character of caseDef.characters) {
      const isMinimalVictim = character.role === 'victim' && !character.squareFilter;
      const solutions = solveCase(caseDef, {
        maxSolutions: 5,
        skipClueForId: character.id,
        skipMurderRule: isMinimalVictim,
      });
      expect(
        solutions.length,
        `Clue for ${character.name} in ${caseDef.id} appears redundant`,
      ).toBeGreaterThan(1);
    }
  });

  it('computes valid clue highlights containing every solution coordinate and includes victim core rule', () => {
    for (const character of caseDef.characters) {
      const highlights = getClueHighlights(caseDef, character.id);
      const sol = caseDef.solution.finalized[character.id];
      if (character.squareFilter) {
        expect(
          highlights.candidateKeys.has(coordKey(sol.row, sol.col)),
          `Clue highlight for ${character.name} in ${caseDef.id} missing solution coord`,
        ).toBe(true);
      }
    }

    const victim = caseDef.characters.find((c) => c.role === 'victim')!;
    const text = getCharacterClueText(victim);
    expect(text).toContain(`${victim.name} was alone with the murderer.`);
  });
});

describe('solver beside rules', () => {
  it('requires "beside" adjacency to stay within the same room and never cross walls', () => {
    // (0,3) is Parlor directly right of Library bookcase (0,2)
    expect(isNextToObject(case01, { row: 0, col: 3 }, 'bookcase')).toBe(false);
    // (0,1) is Library directly left of bookcase (0,2)
    expect(isNextToObject(case01, { row: 0, col: 1 }, 'bookcase')).toBe(true);
    // (1,1) is Library diagonal from bookcase (0,2)
    expect(isNextToObject(case01, { row: 1, col: 1 }, 'bookcase')).toBe(false);

    // (3,3) is Dining Room directly below Parlor piano (2,3)
    expect(isNextToObject(case01, { row: 3, col: 3 }, 'piano')).toBe(false);
    expect(isNextToObject(case01, { row: 1, col: 3 }, 'piano')).toBe(true);

    const ctx = buildClueContext(case01, case01.solution.finalized);
    expect(ctx.isBeside({ row: 0, col: 2 }, { row: 0, col: 3 })).toBe(false);
    expect(ctx.isBeside({ row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
    expect(ctx.isBeside({ row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
  });
});
