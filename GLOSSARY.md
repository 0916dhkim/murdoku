# Glossary

Use these canonical terms consistently across documentation, game logic, UI copy, and CSS class names.

## Core Terms

| Term | Definition |
|---|---|
| **Case** | A complete murder-mystery scenario (board, rooms, objects, characters, clues, and solution). |
| **Board** | The full N×N square grid for a case. |
| **Square** | An individual 1×1 position `(row, col)` on the board. |
| **Room** | A contiguous named region of squares sharing a floor texture. |
| **Wall** | The solid boundary dividing squares of different rooms (and the outer board edge). |
| **Object** | An item placed on a square (e.g. `chair`, `rug`, `desk`, `table`, `piano`, `fireplace`, `fountain`, `bookcase`, `plant`, `candelabra`, `stove`). Objects are either **standable** (`blocked: false`) or **blocked** (`blocked: true`). |
| **Character** | Any person in a case (all suspects plus the victim). |
| **Suspect** | A character whose role is `'suspect'` (everyone except the victim). |
| **Victim** | The murdered character (`role: 'victim'`, initial `V`). |
| **Murderer** | The single suspect who ends up alone in the same room as the victim. |
| **Clue** | A rule statement belonging to a character. Every clue must be true in the solution. |
| **General Clue** | A board-wide rule statement that applies to the entire case rather than a single character. |

## Player Actions & States

| Term | Definition |
|---|---|
| **Note** | A provisional candidate initial marked on an open square via a short tap in `Add` mode. |
| **Finalize / Finalized** | Locking a character onto a square via long-press in `Add` mode. Finalizing clears that character's notes and crosses out open squares in the same row and column. |
| **Cross out / Crossed out** | Marking an open square with an `×` to rule it out (via `Mark ×`, right-click, or auto cross-out on finalize). |
| **Erase** | Clearing all state (finalized character, notes, and cross-out) from a square. |
| **Submit** | Evaluating a board once all characters are finalized to reveal either the murderer & victim or the count of correct finalized positions. |

## Spatial Relations

- **Beside:** Orthogonally adjacent (up, down, left, or right) **within the same room**. Never diagonal, never across a wall.
- **North / South / East / West of:** Strictly lower row (north), higher row (south), higher column (east), or lower column (west).
