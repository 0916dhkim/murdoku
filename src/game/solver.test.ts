import { describe, expect, it } from 'vitest';
import { case01 } from './puzzles/case01';
import { solvePuzzle, validatePlacements } from './solver';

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
});
