# Case Design Guidelines

See [GLOSSARY.md](./GLOSSARY.md) for canonical terms.

## Core Rules

- **Unique solution:** Every case must have exactly one valid solution.
- **No redundant clues:** Every clue must be necessary to reach the solution.
- **Late reveal:** The murderer and the victim should not be deducible until the later steps.
- **Minimal victim clue:** The victim's clue should simply be `"<Name> was alone with the murderer."`, unless an extra clue enables a clever deduction trick.

## Difficulty & Pacing

- **Broad initial board coverage:** Avoid leaving large swaths of squares obviously empty from the start. For example, it is weak design if a player can immediately note every suspect's candidates and most of the board remains blank.
- **Deferred / relational clues:** To raise difficulty, include clues that cannot be immediately translated into notes on specific squares (for example, *"Charlie was 2 squares south of Alice"* paired with *"Alice was alone in her room"*). Because Alice's position is unknown up front, Charlie's cannot be mapped out right away either.
- **Avoid narrow highlights:** Clue highlights should not immediately isolate just 1–2 squares on turn 1 or give away deductions the player should spot on their own.
- **Avoid verbose clues:** Keep each clue concise—do not stack multiple unrelated clauses into one sentence when cross-clue interaction can do the work instead.
- **Clue variety:** Avoid repeating the same clue template across most of the cast (such as too many `"beside [object]"` or `"2 rows south of [Name]"` clues). Mix room, object, occupancy, gender, and relational mechanics so deductions come from different angles.
- **Flexible room shapes:** Rooms do not need to be rectangular—use whatever mix of regular and non-rectangular shapes fits the case naturally.

## Applicable Techniques

- Cross-hatching (Basic)
- Naked Single (Basic)
- Hidden Single (Basic)
- Pointing Line / Claiming (Intermediate)
- Naked Pairs / Triples (Intermediate)
- Hidden Pairs / Triples (Intermediate)
- Room-Line Reduction (Intermediate)
- X-Wing / Swordfish (Advanced)
- Room-Capacity & Pigeonhole Counting (Advanced)
- Relational / Forcing Chains (Advanced)
