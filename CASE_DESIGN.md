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

## Clue Mechanics

- **Square & object:** in / not in a room, on a standable object (`chair`, `rug`), empty floor (not on any object), beside a blocked object (same room, orthogonal), same row/column as an object, against / not beside a wall.
- **Board-wide uniqueness:** only character on an object, only character beside an object.
- **Room occupancy & gender:** alone in room, not alone, alone with a character or gender, exact room count, gender presence/exclusivity, global room occupancy (no empty rooms / exact empty room count).
- **Character-to-character:** same / different room, cardinal direction (north/south/east/west), exact row/column offset, diagonally adjacent / immediately NE/NW/SE/SW, nested room condition (in the same room as someone else beside an object or on an object).
