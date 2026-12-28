# Case Design Guidelines

## Core Rules

1. **Exactly one solution:** Every case must have 1 and only 1 valid solution (verified exhaustively by `solvePuzzle`).
2. **All clues must be necessary:** Dropping any single character's clue must yield multiple valid solutions (no redundant or decorative clues).
3. **Late killer & victim deduction:** Neither the killer nor the victim should be deducible in the opening steps; both should resolve in the later stages of the deduction chain.
4. **Minimal victim clue by default:** The victim's clue should be `"<Name> was alone with the murderer."` and nothing else, unless there is a deliberate, clever deduction trick that specifically depends on an extra victim clue.

## Deduction & Clue Craft

- **Human-solvable without guessing:** Every case should have a clean step-by-step deduction path without bifurcation ("try X and see if it breaks several moves later").
- **No 1-tile giveaways (Medium / Hard):** Each suspect's clue should leave at least 2 candidate tiles initially so progress comes from combining clues.
- **Clue variety:** Avoid repeating the same clue template (e.g. too many `"beside [fixture]"` clues) in a single case. Mix:
  - Room + standable item (*"on a chair in the Study"*)
  - Fixture adjacency (*"beside the fireplace"*)
  - Row / column alignment (*"in the same row as the desk"*)
  - Room occupancy & gender (*"alone in her room"*, *"only man in his room"*, *"in a room with no men"*)
  - Relative person-to-person position (*"south of Evelyn"*, *"in the same room as..."*)
- **Strict spatial vocabulary:**
  - **"Beside"** means directly adjacent up, down, left, or right **within the same room**—never diagonal, never across walls, and never person-to-person (two people cannot share a row or column).
  - **"North / south / east / west of"** means strictly lower/higher row or column.
- **Fair clue highlights:** `tileFilter` should reflect only what the clue's static wording narrows down, without leaking relational deductions.

## Map & Cast Architecture

- **Contiguous, varied rooms:** Use 5–6 orthogonally contiguous rooms with distinct silhouettes and distinct floor textures.
- **Meaningful decoys:** Place standable items (`chair`, `rug`) across multiple rooms so object clues create real choices instead of pointing to a single square.
- **Distinct cast:** Give every guest a unique initial (`V` for the victim), vary male/female splits, and include both male and female victims across cases.

## Verification Checklist

- `pnpm test` passes all automated checks in `src/game/solver.test.ts` (grid dimensions, room contiguity, single unique solution matching ground truth, every clue strictly necessary, clue highlights containing the solution coordinate, and victim core rule present).
- Walk through the human deduction chain from scratch to confirm no guessing is required and the killer/victim resolve late.
