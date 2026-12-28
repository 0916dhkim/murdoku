import { describe, expect, it } from 'vitest';
import { ALL_PUZZLES } from './puzzles';
import { case01 } from './puzzles/case01';
import {
  buildClueContext,
  coordKey,
  getCharacterClueText,
  getClueHighlights,
  getTile,
  isNextToFeature,
  solvePuzzle,
  validatePlacements,
} from './solver';
import type { PuzzleDef } from './types';

function assertRoomsContiguous(puzzle: PuzzleDef) {
  for (const room of puzzle.rooms) {
    const roomTiles = puzzle.tiles.filter((t) => t.roomId === room.id);
    expect(roomTiles.length, `Room ${room.id} in ${puzzle.id} is empty`).toBeGreaterThan(0);

    const visited = new Set<string>();
    const queue = [roomTiles[0]];
    visited.add(coordKey(roomTiles[0].row, roomTiles[0].col));

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const next = getTile(puzzle, curr.row + dr, curr.col + dc);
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
      `Room ${room.id} in ${puzzle.id} is not orthogonally contiguous`,
    ).toBe(roomTiles.length);
  }
}

describe.each(ALL_PUZZLES)('Case #$number: $title ($size×$size)', (puzzle) => {
  it('has valid 7x7 structure and contiguous rooms', () => {
    expect(puzzle.size).toBe(7);
    expect(puzzle.tiles).toHaveLength(49);
    expect(puzzle.characters).toHaveLength(7);
    assertRoomsContiguous(puzzle);
  });

  it('has exactly one valid solution matching the declared ground truth', () => {
    const solutions = solvePuzzle(puzzle, { maxSolutions: 10 });
    expect(solutions).toHaveLength(1);
    expect(solutions[0].placements).toEqual(puzzle.solution.placements);
    expect(solutions[0].killerId).toBe(puzzle.solution.killerId);
    expect(solutions[0].victimId).toBe(puzzle.solution.victimId);
  });

  it('validates the ground-truth solution and rejects partial boards', () => {
    const full = validatePlacements(puzzle, puzzle.solution.placements);
    expect(full.isComplete).toBe(true);
    expect(full.isValid).toBe(true);
    expect(full.killerId).toBe(puzzle.solution.killerId);
    expect(full.victimId).toBe(puzzle.solution.victimId);
    expect(full.violatedClueIds).toEqual([]);

    const partial = { ...puzzle.solution.placements };
    delete partial[puzzle.solution.killerId];
    const incomplete = validatePlacements(puzzle, partial);
    expect(incomplete.isComplete).toBe(false);
    expect(incomplete.isValid).toBe(false);
  });

  it('uses every character clue (removing any single clue allows multiple solutions)', () => {
    for (const character of puzzle.characters) {
      const solutions = solvePuzzle(puzzle, {
        maxSolutions: 5,
        skipClueForId: character.id,
      });
      expect(
        solutions.length,
        `Clue for ${character.name} in ${puzzle.id} appears redundant`,
      ).toBeGreaterThan(1);
    }
  });

  it('computes valid clue highlights containing every solution coordinate and includes victim core rule', () => {
    for (const character of puzzle.characters) {
      const highlights = getClueHighlights(puzzle, character.id);
      const sol = puzzle.solution.placements[character.id];
      if (character.tileFilter) {
        expect(
          highlights.candidateKeys.has(coordKey(sol.row, sol.col)),
          `Clue highlight for ${character.name} in ${puzzle.id} missing solution coord`,
        ).toBe(true);
      }
    }

    const victim = puzzle.characters.find((c) => c.role === 'victim')!;
    const text = getCharacterClueText(victim);
    expect(text).toContain(`${victim.name} was alone with the murderer.`);
  });
});

describe('solver adjacency rules', () => {
  it('requires "beside" adjacency to stay within the same room and never cross walls', () => {
    // (0,3) is Parlor directly right of Library bookcase (0,2)
    expect(isNextToFeature(case01, { row: 0, col: 3 }, 'bookcase')).toBe(false);
    // (0,1) is Library directly left of bookcase (0,2)
    expect(isNextToFeature(case01, { row: 0, col: 1 }, 'bookcase')).toBe(true);
    // (1,1) is Library diagonal from bookcase (0,2)
    expect(isNextToFeature(case01, { row: 1, col: 1 }, 'bookcase')).toBe(false);

    // (3,3) is Dining Room directly below Parlor piano (2,3)
    expect(isNextToFeature(case01, { row: 3, col: 3 }, 'piano')).toBe(false);
    expect(isNextToFeature(case01, { row: 1, col: 3 }, 'piano')).toBe(true);

    const ctx = buildClueContext(case01, case01.solution.placements);
    expect(ctx.isAdjacent({ row: 0, col: 2 }, { row: 0, col: 3 })).toBe(false);
    expect(ctx.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
    expect(ctx.isAdjacent({ row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
  });
});
