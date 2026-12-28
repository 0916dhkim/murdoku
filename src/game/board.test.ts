import { describe, expect, it } from 'vitest';
import { case01 } from './cases/case01';
import {
  createEmptyBoard,
  eraseSquare,
  finalizeCharacter,
  getFinalizedMap,
  getNextUnfinalizedCharacterId,
  getSolvedOutcome,
  getSquareState,
  hasBoardContent,
  setSquareCrossedOut,
  submitBoard,
  tapCharacterSquare,
  toggleCharacterNote,
  toggleSquareCrossOutOrUnfinalize,
  unfinalizeCharacter,
} from './board';

describe('board game logic', () => {
  it('tapping toggles notes by default, un-finalizes the same character, and protects other finalized characters', () => {
    let board = createEmptyBoard();
    expect(hasBoardContent(board)).toBe(false);

    // Tap empty square -> adds note
    const noted = tapCharacterSquare(case01, board, 0, 1, 'alice');
    expect(noted.changed).toBe(true);
    board = noted.board;
    expect(hasBoardContent(board)).toBe(true);
    expect(getSquareState(board, 0, 1).notes).toEqual(['alice']);
    expect(getSquareState(board, 0, 1).finalized).toBeNull();

    // Tap again -> removes note
    board = tapCharacterSquare(case01, board, 0, 1, 'alice').board;
    expect(getSquareState(board, 0, 1).notes).toEqual([]);
    expect(hasBoardContent(board)).toBe(false);

    // Finalize alice on (0,1)
    board = finalizeCharacter(case01, board, 0, 1, 'alice').board;
    expect(getFinalizedMap(case01, board)).toEqual({ alice: { row: 0, col: 1 } });

    // Tapping with another character does not overwrite alice
    const blockedTap = tapCharacterSquare(case01, board, 0, 1, 'bruno');
    expect(blockedTap.changed).toBe(false);
    expect(getSquareState(blockedTap.board, 0, 1).finalized).toBe('alice');

    // Tapping with alice un-finalizes alice
    const unfinalized = tapCharacterSquare(case01, board, 0, 1, 'alice');
    expect(unfinalized.changed).toBe(true);
    expect(getFinalizedMap(case01, unfinalized.board)).toEqual({});
  });

  it('finalizing enforces single square per character and is idempotent on the same square', () => {
    let board = createEmptyBoard();

    const first = finalizeCharacter(case01, board, 0, 1, 'alice');
    expect(first.changed).toBe(true);
    board = first.board;

    // Re-finalizing same character on same square is a no-op
    expect(finalizeCharacter(case01, board, 0, 1, 'alice').changed).toBe(false);

    // Moving alice clears previous square
    const moved = finalizeCharacter(case01, board, 1, 2, 'alice');
    expect(moved.changed).toBe(true);
    board = moved.board;
    expect(getSquareState(board, 0, 1).finalized).toBeNull();
    expect(getFinalizedMap(case01, board)).toEqual({ alice: { row: 1, col: 2 } });
  });

  it('finalizing a character removes all notes for that character while keeping other characters notes', () => {
    let board = createEmptyBoard();

    board = toggleCharacterNote(case01, board, 0, 1, 'alice').board;
    board = toggleCharacterNote(case01, board, 0, 1, 'bruno').board;
    board = toggleCharacterNote(case01, board, 1, 2, 'alice').board;
    board = toggleCharacterNote(case01, board, 3, 6, 'alice').board;
    board = toggleCharacterNote(case01, board, 3, 6, 'elena').board;

    const res = finalizeCharacter(case01, board, 0, 1, 'alice');
    expect(res.changed).toBe(true);

    expect(getSquareState(res.board, 0, 1).notes).toEqual(['bruno']);
    expect(getSquareState(res.board, 1, 2).notes).toEqual([]);
    expect(getSquareState(res.board, 3, 6).notes).toEqual(['elena']);
  });

  it('prevents Add interactions (tap, note, finalize) on crossed-out (×) squares', () => {
    let board = createEmptyBoard();
    board = setSquareCrossedOut(case01, board, 0, 0, true).board;

    expect(tapCharacterSquare(case01, board, 0, 0, 'alice').changed).toBe(false);
    expect(toggleCharacterNote(case01, board, 0, 0, 'alice').changed).toBe(false);
    expect(finalizeCharacter(case01, board, 0, 0, 'alice').changed).toBe(false);

    // Removing cross-out restores normal Add interaction
    board = setSquareCrossedOut(case01, board, 0, 0, false).board;
    expect(tapCharacterSquare(case01, board, 0, 0, 'alice').changed).toBe(true);
    expect(finalizeCharacter(case01, board, 0, 0, 'alice').changed).toBe(true);
  });

  it('finalizing a square crosses out all open unoccupied squares in the same row and column', () => {
    let board = createEmptyBoard();
    board = toggleCharacterNote(case01, board, 0, 0, 'dorian').board;
    board = setSquareCrossedOut(case01, board, 0, 5, true).board;
    board = finalizeCharacter(case01, board, 1, 3, 'clara').board;

    const res = finalizeCharacter(case01, board, 0, 1, 'alice');
    expect(res.changed).toBe(true);

    expect(getSquareState(res.board, 0, 0).crossedOut).toBe(true);
    expect(getSquareState(res.board, 0, 0).notes).toEqual(['dorian']);
    expect(getSquareState(res.board, 0, 4).crossedOut).toBe(true);
    expect(getSquareState(res.board, 0, 2).crossedOut).toBe(false); // blocked bookcase
    expect(getSquareState(res.board, 0, 6).crossedOut).toBe(false); // blocked fountain
    expect(getSquareState(res.board, 6, 1).crossedOut).toBe(false); // blocked fireplace
    expect(getSquareState(res.board, 1, 3).finalized).toBe('clara');

    for (let r = 2; r <= 5; r++) {
      expect(getSquareState(res.board, r, 1).crossedOut).toBe(true);
      expect(res.autoCrossedOutKeys).toContain(`${r},1`);
    }
    expect(res.autoCrossedOutKeys).toContain('0,0');
    expect(res.autoCrossedOutKeys).toContain('0,4');
    expect(res.autoCrossedOutKeys).not.toContain('0,5');
    expect(res.autoCrossedOutKeys).not.toContain('1,1');
    expect(res.autoCrossedOutKeys).not.toContain('0,2');
    expect(res.autoCrossedOutKeys).not.toContain('6,1');
  });

  it('rejects all mutations on blocked squares', () => {
    const board = createEmptyBoard();
    expect(tapCharacterSquare(case01, board, 0, 6, 'alice').changed).toBe(false);
    expect(finalizeCharacter(case01, board, 2, 3, 'alice').changed).toBe(false);
    expect(toggleCharacterNote(case01, board, 0, 6, 'alice').changed).toBe(false);
    expect(setSquareCrossedOut(case01, board, 0, 6, true).changed).toBe(false);
    expect(toggleSquareCrossOutOrUnfinalize(case01, board, 0, 6).changed).toBe(false);
    expect(eraseSquare(case01, board, 0, 6).changed).toBe(false);
  });

  it('manages notes, cross-outs, unfinalize, and erase cleanly', () => {
    let board = createEmptyBoard();

    board = toggleCharacterNote(case01, board, 0, 0, 'alice').board;
    board = toggleCharacterNote(case01, board, 0, 0, 'bruno').board;
    expect(getSquareState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    board = setSquareCrossedOut(case01, board, 0, 0, true).board;
    expect(getSquareState(board, 0, 0).crossedOut).toBe(true);
    expect(getSquareState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    board = eraseSquare(case01, board, 0, 0).board;
    expect(getSquareState(board, 0, 0)).toEqual({
      finalized: null,
      crossedOut: false,
      notes: [],
    });

    board = finalizeCharacter(case01, board, 1, 3, 'clara').board;
    board = unfinalizeCharacter(board, 'clara').board;
    expect(getFinalizedMap(case01, board)).toEqual({});
  });

  it('evaluates submission states (incomplete, incorrect, and solved)', () => {
    let board = createEmptyBoard();

    board = finalizeCharacter(case01, board, 0, 1, 'alice').board;
    expect(submitBoard(case01, board)).toEqual({
      status: 'incomplete',
      finalizedCount: 1,
      totalCount: 7,
    });

    // Finalize remaining 6 with felix and victor swapped -> wrong
    board = finalizeCharacter(case01, board, 2, 0, 'bruno').board;
    board = finalizeCharacter(case01, board, 1, 3, 'clara').board;
    board = finalizeCharacter(case01, board, 6, 2, 'dorian').board;
    board = finalizeCharacter(case01, board, 3, 6, 'elena').board;
    board = finalizeCharacter(case01, board, 4, 4, 'felix').board;
    board = finalizeCharacter(case01, board, 5, 5, 'victor').board;

    expect(submitBoard(case01, board)).toEqual({
      status: 'incorrect',
      hasRowColConflict: false,
      correctCount: 5,
      totalCount: 7,
    });

    // Fix felix and victor -> solved
    board = finalizeCharacter(case01, board, 5, 5, 'felix').board;
    board = finalizeCharacter(case01, board, 4, 4, 'victor').board;

    const solved = submitBoard(case01, board);
    expect(solved.status).toBe('solved');
    if (solved.status === 'solved') {
      expect(solved.outcome.murderer.id).toBe('felix');
      expect(solved.outcome.victim.id).toBe('victor');
      expect(solved.outcome.room.id).toBe('dining');
    }
    expect(getSolvedOutcome(case01, board)?.murderer.id).toBe('felix');
    expect(getNextUnfinalizedCharacterId(case01, board, 'victor')).toBeNull();
  });

  it('finds the next unfinalized character in order and wraps around', () => {
    let board = createEmptyBoard();
    expect(getNextUnfinalizedCharacterId(case01, board)).toBe('alice');

    board = finalizeCharacter(case01, board, 0, 1, 'alice').board;
    expect(getNextUnfinalizedCharacterId(case01, board, 'alice')).toBe('bruno');

    board = finalizeCharacter(case01, board, 2, 0, 'bruno').board;
    expect(getNextUnfinalizedCharacterId(case01, board, 'alice')).toBe('clara');

    expect(getNextUnfinalizedCharacterId(case01, board, 'victor')).toBe('clara');
  });
});
