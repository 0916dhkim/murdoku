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

describe('Case 01: Midnight at Alder Manor', () => {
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
    expect(result.killerId).toBe('dorian');
    expect(result.victimId).toBe('victor');
    expect(result.violatedClueIds).toEqual([]);
  });

  it('rejects partial boards as incomplete', () => {
    const { dorian: _omitted, ...partial } = case01.solution.placements;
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

  it('computes accurate clue highlights including landmarks, rooms, and every solution coord', () => {
    for (const character of case01.characters) {
      const highlights = getClueHighlights(case01, character.id);
      const sol = case01.solution.placements[character.id];
      expect(highlights.candidateKeys.has(coordKey(sol.row, sol.col))).toBe(true);
    }

    const alice = getClueHighlights(case01, 'alice');
    expect([...alice.roomIds]).toEqual(['library']);
    expect([...alice.candidateKeys]).toEqual(['0,1', '1,2']);

    const clara = getClueHighlights(case01, 'clara');
    expect([...clara.landmarkKeys]).toEqual(['3,0']);
    expect([...clara.candidateKeys]).toEqual(['3,1', '3,2', '3,5']);

    const elena = getClueHighlights(case01, 'elena');
    expect([...elena.landmarkKeys]).toEqual(['4,0']);
    expect([...elena.candidateKeys]).toEqual(['4,1', '5,0']);

    const victor = getClueHighlights(case01, 'victor');
    expect([...victor.landmarkKeys]).toEqual(['3,3', '3,4']);
    expect([...victor.candidateKeys]).toEqual(['2,3', '2,4', '3,5', '4,4']);
  });

  it('requires "beside" adjacency to stay within the same room and never cross walls', () => {
    // (3,2) is Study directly left of Dining Room table (3,3); (4,3) is Lounge directly below (3,3)
    expect(isNextToFeature(case01, { row: 3, col: 2 }, 'table')).toBe(false);
    expect(isNextToFeature(case01, { row: 4, col: 3 }, 'table')).toBe(false);
    // Same-room orthogonal neighbors of table (3,3)/(3,4) in Dining Room
    expect(isNextToFeature(case01, { row: 2, col: 4 }, 'table')).toBe(true);
    expect(isNextToFeature(case01, { row: 4, col: 4 }, 'table')).toBe(true);
    // Diagonal neighbor (2,5) in Dining Room does not count
    expect(isNextToFeature(case01, { row: 2, col: 5 }, 'table')).toBe(false);

    const ctx = buildClueContext(case01, case01.solution.placements);
    // Across Library/Conservatory wall: (0,2) and (0,3)
    expect(ctx.isAdjacent({ row: 0, col: 2 }, { row: 0, col: 3 })).toBe(false);
    // Same room orthogonal: (0,1) and (0,2) in Library
    expect(ctx.isAdjacent({ row: 0, col: 1 }, { row: 0, col: 2 })).toBe(true);
    // Same room diagonal: (0,1) and (1,2) in Library
    expect(ctx.isAdjacent({ row: 0, col: 1 }, { row: 1, col: 2 })).toBe(false);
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
