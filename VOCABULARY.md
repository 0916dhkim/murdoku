# Vocabulary

Use these canonical terms consistently across documentation, game logic, UI copy, and CSS class names. Avoid synonyms (for example, do not mix `tile`/`cell`/`square` or `killer`/`murderer`).

## Core Terms

| Term | Definition | Avoid |
|---|---|---|
| **Case** | A complete murder-mystery scenario (board, rooms, objects, characters, clues, and solution). | puzzle, level |
| **Board** | The full N×N square grid for a case. | grid, map, floor plan |
| **Square** | An individual 1×1 position `(row, col)` on the board. | tile, cell, spot |
| **Room** | A contiguous named region of squares sharing a floor texture. | area, region |
| **Wall** | The solid boundary dividing squares of different rooms (and the outer board edge). | divider, border |
| **Object** | An item placed on a square (e.g. `chair`, `rug`, `desk`, `table`, `piano`, `fireplace`, `fountain`, `bookcase`, `plant`, `candelabra`, `stove`). Objects are either **standable** (`blocked: false`) or **blocked** (`blocked: true`). | feature, fixture, item, prop |
| **Character** | Any person in a case (all suspects plus the victim). | guest, person |
| **Suspect** | A character whose role is `'suspect'` (everyone except the victim). | guest |
| **Victim** | The murdered character (`role: 'victim'`, initial `V`). | — |
| **Murderer** | The single suspect who ends up alone in the same room as the victim. | killer, culprit |
| **Clue** | The rule statement belonging to a character. Every clue must be true in the solution. | hint |

## Player Actions & States

| Term | Definition | Avoid |
|---|---|---|
| **Note** | A provisional candidate initial marked on an open square via a short tap in `Add` mode. | pencil mark |
| **Finalize / Finalized** | Locking a character onto a square via long-press in `Add` mode. Finalizing clears that character's notes and crosses out open squares in the same row and column. | lock, place, placed |
| **Cross out / Crossed out** | Marking an open square with an `×` to rule it out (via `Mark ×`, right-click, or auto cross-out on finalize). | eliminate, eliminated |
| **Erase** | Clearing all state (finalized character, notes, and cross-out) from a square. | clear |
| **Submit** | Evaluating a board once all characters are finalized to reveal either the murderer & victim or the count of correct finalized positions. | check, accuse |

## Spatial Relations

- **Beside:** Orthogonally adjacent (up, down, left, or right) **within the same room**. Never diagonal, never across a wall.
- **North / South / East / West of:** Strictly lower row (north), higher row (south), higher column (east), or lower column (west).
