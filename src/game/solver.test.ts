import { describe, expect, it } from 'vitest';
import { ALL_CASES } from './cases';
import { case01 } from './cases/case01';
import { case05 } from './cases/case05';
import {
  buildClueContext,
  coordKey,
  getCharacterClueText,
  getClueHighlights,
  getSquare,
  isAgainstWall,
  isDiagonallyAdjacent,
  isImmediatelyDiagonal,
  isNextToObject,
  isOnEmptyFloor,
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
  it('has valid N×N structure and contiguous rooms', () => {
    expect(caseDef.size).toBeGreaterThanOrEqual(5);
    expect(caseDef.squares).toHaveLength(caseDef.size * caseDef.size);
    expect(caseDef.characters).toHaveLength(caseDef.size);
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

  it('uses every clue (removing any single character or general clue allows multiple solutions)', () => {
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

    for (const generalClue of caseDef.generalClues ?? []) {
      const solutions = solveCase(caseDef, {
        maxSolutions: 5,
        skipGeneralClueId: generalClue.id,
      });
      expect(
        solutions.length,
        `General clue "${generalClue.id}" in ${caseDef.id} appears redundant`,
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

  it('supports wall, empty-floor, diagonal, and line-offset geometry helpers', () => {
    // In case01, (1,1) is surrounded on all 4 sides by Library squares -> interior (not against wall)
    expect(isAgainstWall(case01, { row: 1, col: 1 })).toBe(false);
    // (0,1) touches top board edge; (1,2) touches Library/Parlor wall -> both against wall
    expect(isAgainstWall(case01, { row: 0, col: 1 })).toBe(true);
    expect(isAgainstWall(case01, { row: 1, col: 2 })).toBe(true);

    // Empty floor vs standable object vs blocked object
    expect(isOnEmptyFloor(case01, { row: 0, col: 1 })).toBe(true);
    expect(isOnEmptyFloor(case01, { row: 0, col: 0 })).toBe(false); // chair
    expect(isOnEmptyFloor(case01, { row: 0, col: 2 })).toBe(false); // blocked bookcase

    // Diagonal & immediate diagonal directions
    expect(isDiagonallyAdjacent({ row: 2, col: 2 }, { row: 1, col: 1 })).toBe(true);
    expect(isDiagonallyAdjacent({ row: 2, col: 1 }, { row: 1, col: 1 })).toBe(false);
    expect(isImmediatelyDiagonal({ row: 2, col: 2 }, { row: 1, col: 1 }, 'se')).toBe(true);
    expect(isImmediatelyDiagonal({ row: 0, col: 2 }, { row: 1, col: 1 }, 'ne')).toBe(true);
    expect(isImmediatelyDiagonal({ row: 0, col: 0 }, { row: 1, col: 1 }, 'nw')).toBe(true);
    expect(isImmediatelyDiagonal({ row: 2, col: 0 }, { row: 1, col: 1 }, 'sw')).toBe(true);
    expect(isImmediatelyDiagonal({ row: 2, col: 2 }, { row: 1, col: 1 }, 'nw')).toBe(false);

    const ctx = buildClueContext(case01, case01.solution.finalized);
    expect(ctx.rowOffset(ctx.finalized.dorian, ctx.finalized.alice)).toBe(6);
    expect(ctx.colOffset(ctx.finalized.victor, ctx.finalized.alice)).toBe(3);
  });

  it('supports board-wide uniqueness, room pairing, nested room conditions, and empty room counts', () => {
    // In case01 solution:
    // Library: alice (0,1, empty, F) + bruno (2,0, chair, M)
    // Parlor: clara (1,3, rug, F)
    // Conservatory: elena (3,6, rug, F)
    // Dining Room: victor (4,4, empty, M, beside table) + felix (5,5, chair, M, beside table)
    // Lounge: dorian (6,2, empty, M)
    // Study: empty (0 characters)
    const ctx1 = buildClueContext(case01, case01.solution.finalized);

    expect(ctx1.emptyRoomCount()).toBe(1); // Study is empty
    expect(ctx1.isAloneInRoom('clara')).toBe(true);
    expect(ctx1.isAloneInRoom('alice')).toBe(false);
    expect(ctx1.roomCountOf('alice')).toBe(2);
    expect(ctx1.isInSameRoom('alice', 'bruno')).toBe(true);
    expect(ctx1.isInSameRoom('alice', 'clara')).toBe(false);

    // Exact room pairing
    expect(ctx1.isAloneWithCharacter('alice', 'bruno')).toBe(true);
    expect(ctx1.isAloneWithCharacter('alice', 'clara')).toBe(false);
    expect(ctx1.isAloneWithGender('alice', 'male')).toBe(true);
    expect(ctx1.isAloneWithGender('alice', 'female')).toBe(false);
    expect(ctx1.isAloneWithGender('felix', 'male')).toBe(true);
    expect(ctx1.hasNoGenderInRoom('clara', 'male')).toBe(true);
    expect(ctx1.hasNoGenderInRoom('alice', 'male')).toBe(false);

    // Nested room-condition: alice shares Library with someone on a chair (bruno),
    // and felix shares Dining Room with someone else beside the table (victor)
    expect(
      ctx1.sharesRoomWithMatching('alice', (id) => ctx1.squareAt(ctx1.finalized[id]).object === 'chair'),
    ).toBe(true);
    expect(
      ctx1.sharesRoomWithMatching('bruno', (id) => ctx1.squareAt(ctx1.finalized[id]).object === 'chair'),
    ).toBe(false);
    expect(
      ctx1.sharesRoomWithMatching('felix', (id) => ctx1.isNextToObject(ctx1.finalized[id], 'table')),
    ).toBe(true);

    // Board-wide uniqueness: clara & elena are both on rugs -> neither is the only one on a rug
    expect(ctx1.isOnlyCharacterOnObject('clara', 'rug')).toBe(false);
    // alice is the only character beside the bookcase
    expect(ctx1.isOnlyCharacterNextToObject('alice', 'bookcase')).toBe(true);
    // both victor and felix are beside the dining table
    expect(ctx1.isOnlyCharacterNextToObject('victor', 'table')).toBe(false);

    // In case05 solution: Dining Room is empty (1 empty room), beatrice (2,4) & charles (3,2) are on rugs
    const ctx5 = buildClueContext(case05, case05.solution.finalized);
    expect(ctx5.emptyRoomCount()).toBe(1);
    expect(ctx5.isAloneWithGender('charles', 'male')).toBe(true); // alone with vance
    expect(ctx5.isAloneWithCharacter('fiona', 'edgar')).toBe(true);
    expect(ctx5.isOnlyCharacterOnObject('beatrice', 'rug')).toBe(false);
  });
});
