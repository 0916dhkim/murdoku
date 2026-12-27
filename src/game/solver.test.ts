import { describe, expect, it } from 'vitest';
import { case01 } from './puzzles/case01';
import {
  buildClueContext,
  coordKey,
  getCharacterClueText,
  getClueHighlights,
  isNextToFeature,
  solvePuzzle,
  validatePlacements,
} from './solver';

describe('Case 01: Midnight at Blackwood Estate (7x7)', () => {
  it('has exactly one valid solution matching the declared ground truth', () => {
    const solutions = solvePuzzle(case01, { maxSolutions: 10 });
    expect(solutions).toHaveLength(1);
    expect(solutions[0].placements).toEqual(case01.solution.placements);
    expect(solutions[0].killerId).toBe(case01.solution.killerId);
    expect(solutions[0].victimId).toBe(case01.solution.victimId);
  });

  it('validates the ground-truth solution as complete and valid', () => {
    const result = validatePlacements(case01, case01.solution.placements);
    expect(result.isComplete).toBe(true);
    expect(result.isValid).toBe(true);
    expect(result.killerId).toBe('felix');
    expect(result.victimId).toBe('victor');
    expect(result.violatedClueIds).toEqual([]);
  });

  it('rejects partial boards as incomplete', () => {
    const { felix: _omitted, ...partial } = case01.solution.placements;
    const result = validatePlacements(case01, partial);
    expect(result.isComplete).toBe(false);
    expect(result.isValid).toBe(false);
  });

  it('uses every character clue (removing any single clue allows multiple solutions)', () => {
    for (const character of case01.characters) {
      const solutions = solvePuzzle(case01, {
        maxSolutions: 5,
        skipClueForId: character.id,
      });
      expect(
        solutions.length,
        `Clue for ${character.name} appears redundant`,
      ).toBeGreaterThan(1);
    }
  });

  it('computes accurate clue highlights including landmarks and every solution coord', () => {
    for (const character of case01.characters) {
      const highlights = getClueHighlights(case01, character.id);
      const sol = case01.solution.placements[character.id];
      expect(highlights.candidateKeys.has(coordKey(sol.row, sol.col))).toBe(true);
    }

    const alice = getClueHighlights(case01, 'alice');
    expect([...alice.landmarkKeys]).toEqual(['0,2']);
    expect([...alice.candidateKeys]).toEqual(['0,1', '1,2']);

    const clara = getClueHighlights(case01, 'clara');
    expect([...clara.landmarkKeys]).toEqual(['2,3', '2,4']);
    expect([...clara.candidateKeys]).toEqual(['1,3', '1,4']);

    const elena = getClueHighlights(case01, 'elena');
    expect([...elena.landmarkKeys]).toEqual(['2,6']);
    expect([...elena.candidateKeys]).toEqual(['1,6', '2,5', '3,6']);

    const dorian = getClueHighlights(case01, 'dorian');
    expect([...dorian.landmarkKeys]).toEqual(['6,1']);
    expect([...dorian.candidateKeys]).toEqual(['5,1', '6,0', '6,2']);

    const victor = getClueHighlights(case01, 'victor');
    expect([...victor.landmarkKeys]).toEqual(['4,5', '4,6']);
    expect([...victor.candidateKeys]).toEqual(['4,4', '5,5', '5,6']);
  });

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
    // Across Library/Parlor wall: (0,2) and (0,3)
    expect(ctx.isAdjacent({ row: 0, col: 2 }, { row: 0, col: 3 })).toBe(false);
    // Same room orthogonal: (0,0) and (0,1) in Library
    expect(ctx.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
    // Same room diagonal: (0,0) and (1,1) in Library
    expect(ctx.isAdjacent({ row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
  });

  it('always includes the core murder mechanic in the victim description', () => {
    const victim = case01.characters.find((c) => c.role === 'victim')!;
    const text = getCharacterClueText(victim);
    expect(text).toContain('Victor was beside the dining table.');
    expect(text).toContain('Victor was alone with the murderer.');

    const suspect = case01.characters.find((c) => c.role === 'suspect')!;
    expect(getCharacterClueText(suspect)).toBe(suspect.clueText);
  });
});
