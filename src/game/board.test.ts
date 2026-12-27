import { describe, expect, it } from 'vitest';
import { case01 } from './puzzles/case01';
import {
  createEmptyBoard,
  eraseCell,
  finalizeCharacterPlacement,
  getCellState,
  getPlacements,
  getSolvedOutcome,
  hasBoardContent,
  removeCharacterPlacement,
  setCellEliminated,
  submitBoard,
  tapGuestTile,
  toggleCharacterNote,
  toggleTileMarkOrClearPlacement,
} from './board';

describe('board game logic', () => {
  it('tapping toggles notes by default, un-finalizes the same guest, and protects other finalized guests', () => {
    let board = createEmptyBoard();
    expect(hasBoardContent(board)).toBe(false);

    // Tap empty tile -> adds note
    const noted = tapGuestTile(case01, board, 0, 1, 'alice');
    expect(noted.changed).toBe(true);
    board = noted.board;
    expect(hasBoardContent(board)).toBe(true);
    expect(getCellState(board, 0, 1).notes).toEqual(['alice']);
    expect(getCellState(board, 0, 1).placed).toBeNull();

    // Tap again -> removes note
    board = tapGuestTile(case01, board, 0, 1, 'alice').board;
    expect(getCellState(board, 0, 1).notes).toEqual([]);
    expect(hasBoardContent(board)).toBe(false);

    // Finalize alice on (0,1)
    board = finalizeCharacterPlacement(case01, board, 0, 1, 'alice').board;
    expect(getPlacements(case01, board)).toEqual({ alice: { row: 0, col: 1 } });

    // Tapping with another guest does not overwrite alice
    const blockedTap = tapGuestTile(case01, board, 0, 1, 'bruno');
    expect(blockedTap.changed).toBe(false);
    expect(getCellState(blockedTap.board, 0, 1).placed).toBe('alice');

    // Tapping with alice un-finalizes alice
    const unplaced = tapGuestTile(case01, board, 0, 1, 'alice');
    expect(unplaced.changed).toBe(true);
    expect(getPlacements(case01, unplaced.board)).toEqual({});
  });

  it('finalizing enforces single placement per character and is idempotent on the same tile', () => {
    let board = createEmptyBoard();

    const first = finalizeCharacterPlacement(case01, board, 0, 1, 'alice');
    expect(first.changed).toBe(true);
    board = first.board;

    // Re-finalizing same guest on same tile is a no-op
    expect(finalizeCharacterPlacement(case01, board, 0, 1, 'alice').changed).toBe(false);

    // Moving alice clears previous tile
    const moved = finalizeCharacterPlacement(case01, board, 1, 2, 'alice');
    expect(moved.changed).toBe(true);
    board = moved.board;
    expect(getCellState(board, 0, 1).placed).toBeNull();
    expect(getPlacements(case01, board)).toEqual({ alice: { row: 1, col: 2 } });
  });

  it('prevents Add interactions (tap, note, finalize) on eliminated (X) tiles', () => {
    let board = createEmptyBoard();
    board = setCellEliminated(case01, board, 0, 0, true).board;

    expect(tapGuestTile(case01, board, 0, 0, 'alice').changed).toBe(false);
    expect(toggleCharacterNote(case01, board, 0, 0, 'alice').changed).toBe(false);
    expect(finalizeCharacterPlacement(case01, board, 0, 0, 'alice').changed).toBe(false);

    // Un-eliminating restores normal Add interaction
    board = setCellEliminated(case01, board, 0, 0, false).board;
    expect(tapGuestTile(case01, board, 0, 0, 'alice').changed).toBe(true);
    expect(finalizeCharacterPlacement(case01, board, 0, 0, 'alice').changed).toBe(true);
  });

  it('finalizing a tile crosses out all open unoccupied tiles in the same row and column', () => {
    let board = createEmptyBoard();
    // Add a note on (0,0) and pre-mark (0,5) eliminated, plus place bruno at (1,3)
    board = toggleCharacterNote(case01, board, 0, 0, 'clara').board;
    board = setCellEliminated(case01, board, 0, 5, true).board;
    board = finalizeCharacterPlacement(case01, board, 1, 3, 'bruno').board;

    // Finalize alice at (0,1): row 0 has open (0,0), (0,2), blocked (0,4), already-X (0,3) & (0,5);
    // col 1 has open (2,1)..(5,1) and already-X (1,1) from bruno's row 1.
    const res = finalizeCharacterPlacement(case01, board, 0, 1, 'alice');
    expect(res.changed).toBe(true);

    expect(getCellState(res.board, 0, 0).eliminated).toBe(true);
    expect(getCellState(res.board, 0, 0).notes).toEqual(['clara']);
    expect(getCellState(res.board, 0, 2).eliminated).toBe(true);
    expect(getCellState(res.board, 0, 4).eliminated).toBe(false);
    expect(getCellState(res.board, 1, 3).placed).toBe('bruno');

    for (let r = 2; r < case01.size; r++) {
      expect(getCellState(res.board, r, 1).eliminated).toBe(true);
      expect(res.autoEliminatedKeys).toContain(`${r},1`);
    }
    expect(res.autoEliminatedKeys).toContain('0,0');
    expect(res.autoEliminatedKeys).toContain('0,2');
    // Already eliminated tiles are not re-reported as newly eliminated
    expect(res.autoEliminatedKeys).not.toContain('0,5');
    expect(res.autoEliminatedKeys).not.toContain('1,1');
    expect(res.autoEliminatedKeys).not.toContain('0,4');
  });

  it('rejects all mutations on blocked tiles', () => {
    const board = createEmptyBoard();
    // (0, 4) is blocked fountain
    expect(tapGuestTile(case01, board, 0, 4, 'alice').changed).toBe(false);
    expect(finalizeCharacterPlacement(case01, board, 0, 4, 'alice').changed).toBe(false);
    expect(toggleCharacterNote(case01, board, 0, 4, 'alice').changed).toBe(false);
    expect(setCellEliminated(case01, board, 0, 4, true).changed).toBe(false);
    expect(toggleTileMarkOrClearPlacement(case01, board, 0, 4).changed).toBe(false);
    expect(eraseCell(case01, board, 0, 4).changed).toBe(false);
  });

  it('manages notes, eliminations, removal, and erase cleanly', () => {
    let board = createEmptyBoard();

    board = toggleCharacterNote(case01, board, 0, 0, 'alice').board;
    board = toggleCharacterNote(case01, board, 0, 0, 'bruno').board;
    expect(getCellState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    board = setCellEliminated(case01, board, 0, 0, true).board;
    expect(getCellState(board, 0, 0).eliminated).toBe(true);
    expect(getCellState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    board = eraseCell(case01, board, 0, 0).board;
    expect(getCellState(board, 0, 0)).toEqual({
      placed: null,
      eliminated: false,
      notes: [],
    });

    board = finalizeCharacterPlacement(case01, board, 1, 3, 'bruno').board;
    board = removeCharacterPlacement(board, 'bruno').board;
    expect(getPlacements(case01, board)).toEqual({});
  });

  it('evaluates submission states (incomplete, incorrect, and solved)', () => {
    let board = createEmptyBoard();

    // Incomplete board
    board = finalizeCharacterPlacement(case01, board, 0, 1, 'alice').board;
    expect(submitBoard(case01, board)).toEqual({
      status: 'incomplete',
      placedCount: 1,
      totalCount: 6,
    });

    // Place remaining 5 with clara and dorian swapped -> wrong
    board = finalizeCharacterPlacement(case01, board, 1, 3, 'bruno').board;
    board = finalizeCharacterPlacement(case01, board, 4, 5, 'clara').board;
    board = finalizeCharacterPlacement(case01, board, 3, 2, 'dorian').board;
    board = finalizeCharacterPlacement(case01, board, 5, 0, 'elena').board;
    board = finalizeCharacterPlacement(case01, board, 2, 4, 'victor').board;

    expect(submitBoard(case01, board)).toEqual({
      status: 'incorrect',
      hasRowColConflict: false,
      correctCount: 4,
      totalCount: 6,
    });

    // Fix clara and dorian -> solved
    board = finalizeCharacterPlacement(case01, board, 3, 2, 'clara').board;
    board = finalizeCharacterPlacement(case01, board, 4, 5, 'dorian').board;

    const solved = submitBoard(case01, board);
    expect(solved.status).toBe('solved');
    if (solved.status === 'solved') {
      expect(solved.outcome.killer.id).toBe('dorian');
      expect(solved.outcome.victim.id).toBe('victor');
      expect(solved.outcome.room.id).toBe('dining');
    }
    expect(getSolvedOutcome(case01, board)?.killer.id).toBe('dorian');
  });
});
