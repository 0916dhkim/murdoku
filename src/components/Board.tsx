import { For, Show, createSignal, onCleanup } from 'solid-js';
import type {
  BoardState,
  CaseDef,
  CharacterDef,
  CharacterId,
  ClueHighlights,
  Coord,
  RoomDef,
  RoomId,
  SquareDef,
} from '../game/types';
import { getSquareState } from '../game/board';
import { coordKey, getSquare } from '../game/solver';
import type { ConflictSet } from '../game/solver';
import {
  CLUE_HIGHLIGHT_COLOR,
  FINALIZE_RIPPLE_STEP_MS,
  HOLD_ANIMATION_DELAY_MS,
  HOLD_RING_FILL_MS,
  HOLD_TO_FINALIZE_MS,
} from '../ui/presentation';
import type { ToolMode } from '../ui/presentation';
import {
  OBJECT_LABELS,
  getSquareObjectSprite,
  isConnectedObjectEdge,
} from '../ui/sprites';
import type { SpriteRef } from '../ui/sprites';
import { PixelSprite } from './PixelSprite';

export interface FinalizeRipple {
  id: number;
  origin: Coord;
  crossedOutKeys: Set<string>;
}

interface BoardProps {
  caseDef: CaseDef;
  board: BoardState;
  roomFloorSprites: Record<RoomId, SpriteRef>;
  roomLabelCoords: Record<RoomId, Coord>;
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId | null;
  activeHighlightCharId: CharacterId | null;
  clueHighlights: ClueHighlights | null;
  finalizeRipple: FinalizeRipple | null;
  toolMode: ToolMode;
  conflicts: ConflictSet;
  solvedMurdererId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onSquareTap: (row: number, col: number) => void;
  onSquareFinalize: (row: number, col: number) => void;
  onSquareDragPaint: (
    row: number,
    col: number,
    action: 'cross-out-add' | 'cross-out-remove' | 'erase',
    isFirstInStroke: boolean,
  ) => void;
  onSquareRightClick: (row: number, col: number) => void;
}

export function Board(props: BoardProps) {
  const [dragAction, setDragAction] = createSignal<
    'cross-out-add' | 'cross-out-remove' | 'erase' | null
  >(null);
  const [holdingKey, setHoldingKey] = createSignal<string | null>(null);

  let holdVisualTimer: number | null = null;
  let holdTimer: number | null = null;
  let holdTarget: { row: number; col: number; key: string } | null = null;
  let holdCompleted = false;

  const cancelHold = () => {
    if (holdVisualTimer != null) {
      window.clearTimeout(holdVisualTimer);
      holdVisualTimer = null;
    }
    if (holdTimer != null) {
      window.clearTimeout(holdTimer);
      holdTimer = null;
    }
    holdTarget = null;
    holdCompleted = false;
    setHoldingKey(null);
  };

  const handleWindowPointerUp = () => {
    setDragAction(null);
    cancelHold();
  };
  window.addEventListener('pointerup', handleWindowPointerUp);
  onCleanup(() => {
    window.removeEventListener('pointerup', handleWindowPointerUp);
    cancelHold();
  });

  const roomById = (): Record<string, RoomDef> => {
    const map: Record<string, RoomDef> = {};
    for (const room of props.caseDef.rooms) {
      map[room.id] = room;
    }
    return map;
  };

  const charById = (): Record<string, CharacterDef> => {
    const map: Record<string, CharacterDef> = {};
    for (const ch of props.caseDef.characters) {
      map[ch.id] = ch;
    }
    return map;
  };

  const getWallClasses = (square: SquareDef): string => {
    const classes: string[] = [];
    const top = getSquare(props.caseDef, square.row - 1, square.col);
    const right = getSquare(props.caseDef, square.row, square.col + 1);
    const bottom = getSquare(props.caseDef, square.row + 1, square.col);
    const left = getSquare(props.caseDef, square.row, square.col - 1);

    if (!top || top.roomId !== square.roomId) classes.push('wall-top');
    if (!right || right.roomId !== square.roomId) classes.push('wall-right');
    if (!bottom || bottom.roomId !== square.roomId) classes.push('wall-bottom');
    if (!left || left.roomId !== square.roomId) classes.push('wall-left');

    if (isConnectedObjectEdge(props.caseDef, square, 'left')) classes.push('seam-left-none');
    if (isConnectedObjectEdge(props.caseDef, square, 'right')) classes.push('seam-right-none');

    return classes.join(' ');
  };

  const handlePointerDown = (e: PointerEvent, square: SquareDef) => {
    if (e.button !== 0 || square.blocked) return;

    const current = getSquareState(props.board, square.row, square.col);

    if (props.toolMode === 'cross-out') {
      const action = current.crossedOut ? 'cross-out-remove' : 'cross-out-add';
      setDragAction(action);
      props.onSquareDragPaint(square.row, square.col, action, true);
      return;
    }

    if (props.toolMode === 'erase') {
      setDragAction('erase');
      props.onSquareDragPaint(square.row, square.col, 'erase', true);
      return;
    }

    // Add tool cannot interact with a crossed-out (×) square or when no character is selected
    if (current.crossedOut || props.selectedCharId == null) return;

    // Add mode: short tap = note (or un-finalize same character); long press = finalize
    cancelHold();
    const key = coordKey(square.row, square.col);
    const alreadySameCharacter = current.finalized === props.selectedCharId;

    holdTarget = { row: square.row, col: square.col, key };
    holdCompleted = false;

    if (!alreadySameCharacter) {
      holdVisualTimer = window.setTimeout(() => {
        holdVisualTimer = null;
        if (holdTarget?.key === key && !holdCompleted) {
          setHoldingKey(key);
        }
      }, HOLD_ANIMATION_DELAY_MS);

      holdTimer = window.setTimeout(() => {
        holdTimer = null;
        holdCompleted = true;
        setHoldingKey(null);
        props.onSquareFinalize(square.row, square.col);
      }, HOLD_TO_FINALIZE_MS);
    }
  };

  const handlePointerUp = (e: PointerEvent, square: SquareDef) => {
    if (e.button !== 0 || square.blocked) return;
    if (props.toolMode !== 'add') return;

    const key = coordKey(square.row, square.col);
    const shouldTap = holdTarget?.key === key && !holdCompleted;
    cancelHold();

    if (shouldTap) {
      props.onSquareTap(square.row, square.col);
    }
  };

  const handlePointerLeave = (square: SquareDef) => {
    const key = coordKey(square.row, square.col);
    if (holdTarget?.key === key) {
      cancelHold();
    }
  };

  const handlePointerEnter = (square: SquareDef) => {
    const action = dragAction();
    if (!action || square.blocked) return;
    props.onSquareDragPaint(square.row, square.col, action, false);
  };

  const handleKeyDown = (e: KeyboardEvent, square: SquareDef) => {
    if (square.blocked) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();

    const current = getSquareState(props.board, square.row, square.col);

    if (props.toolMode === 'cross-out') {
      props.onSquareDragPaint(
        square.row,
        square.col,
        current.crossedOut ? 'cross-out-remove' : 'cross-out-add',
        true,
      );
      return;
    }
    if (props.toolMode === 'erase') {
      props.onSquareDragPaint(square.row, square.col, 'erase', true);
      return;
    }
    if (current.crossedOut || props.selectedCharId == null) return;

    if (e.shiftKey) {
      props.onSquareFinalize(square.row, square.col);
    } else {
      props.onSquareTap(square.row, square.col);
    }
  };

  const handleContextMenu = (e: MouseEvent, square: SquareDef) => {
    e.preventDefault();
    if (square.blocked) return;
    cancelHold();
    props.onSquareRightClick(square.row, square.col);
  };

  return (
    <div class="board-frame">
      <div
        class="board-squares"
        classList={{ 'is-large-board': props.caseDef.size >= 9 }}
        style={{
          '--board-size': props.caseDef.size,
          '--highlight-color': CLUE_HIGHLIGHT_COLOR,
          '--hold-duration': `${HOLD_RING_FILL_MS}ms`,
        }}
        role="grid"
        aria-label={`${props.caseDef.title} board`}
      >
        <For each={props.caseDef.squares}>
          {(square) => {
            const key = coordKey(square.row, square.col);
            const room = () => roomById()[square.roomId];
            const floorSprite = () => props.roomFloorSprites[square.roomId];
            const objectSprite = () => getSquareObjectSprite(props.caseDef, square);
            const isLabelSquare = () => {
              const anchor = props.roomLabelCoords[square.roomId];
              return Boolean(anchor && anchor.row === square.row && anchor.col === square.col);
            };
            const squareState = () => getSquareState(props.board, square.row, square.col);
            const finalizedChar = () => {
              const id = squareState().finalized;
              return id ? charById()[id] : undefined;
            };
            const isCrossedOut = () =>
              !square.blocked && squareState().crossedOut && !finalizedChar();
            const isAddLocked = () => props.toolMode === 'add' && isCrossedOut();
            const inConflictLine = () =>
              props.conflicts.rows.has(square.row) || props.conflicts.cols.has(square.col);
            const hasConflict = () => Boolean(finalizedChar()) && inConflictLine();
            const isSolvedMurderer = () =>
              props.solvedMurdererId != null && squareState().finalized === props.solvedMurdererId;
            const isSolvedVictim = () =>
              props.solvedVictimId != null && squareState().finalized === props.solvedVictimId;
            const isClueRoom = () => Boolean(props.clueHighlights?.roomIds.has(square.roomId));
            const isClueCandidate = () => Boolean(props.clueHighlights?.candidateKeys.has(key));
            const isClueLandmark = () => Boolean(props.clueHighlights?.landmarkKeys.has(key));
            const isHighlightedToken = () =>
              props.activeHighlightCharId != null &&
              squareState().finalized === props.activeHighlightCharId;
            const isHolding = () => holdingKey() === key;

            const isRippleCrossingOut = () =>
              Boolean(props.finalizeRipple?.crossedOutKeys.has(key));
            const rippleDelay = () => {
              const ripple = props.finalizeRipple;
              if (!ripple || !ripple.crossedOutKeys.has(key)) return undefined;
              const distance =
                Math.abs(square.row - ripple.origin.row) +
                Math.abs(square.col - ripple.origin.col);
              return `${distance * FINALIZE_RIPPLE_STEP_MS}ms`;
            };
            const isJustFinalized = () => {
              const ripple = props.finalizeRipple;
              return Boolean(
                ripple &&
                  ripple.origin.row === square.row &&
                  ripple.origin.col === square.col,
              );
            };

            return (
              <button
                type="button"
                role="gridcell"
                class={`square ${getWallClasses(square)}`}
                classList={{
                  'is-blocked': Boolean(square.blocked),
                  'is-crossed-out': isCrossedOut(),
                  'is-add-locked': isAddLocked(),
                  'is-ripple-crossing-out': isRippleCrossingOut(),
                  'is-conflict-line': !square.blocked && inConflictLine(),
                  'is-conflict': hasConflict(),
                  'is-solved-murderer': isSolvedMurderer(),
                  'is-solved-victim': isSolvedVictim(),
                  'is-clue-room': isClueRoom(),
                  'is-clue-candidate': isClueCandidate(),
                  'is-clue-landmark': isClueLandmark(),
                }}
                style={{
                  ...(rippleDelay() ? { '--ripple-delay': rippleDelay() } : {}),
                }}
                disabled={square.blocked}
                aria-label={`${room().name}, row ${square.row + 1} column ${square.col + 1}${
                  square.object ? `, ${OBJECT_LABELS[square.object]}` : ''
                }${square.blocked ? ', blocked' : ''}${
                  finalizedChar() ? `, ${finalizedChar()!.name}` : ''
                }`}
                onPointerDown={(e) => handlePointerDown(e, square)}
                onPointerUp={(e) => handlePointerUp(e, square)}
                onPointerLeave={() => handlePointerLeave(square)}
                onPointerCancel={() => cancelHold()}
                onPointerEnter={() => handlePointerEnter(square)}
                onKeyDown={(e) => handleKeyDown(e, square)}
                onContextMenu={(e) => handleContextMenu(e, square)}
              >
                <div class="square-floor-layer" aria-hidden="true">
                  <PixelSprite sprite={floorSprite()} class="square-floor-texture" />
                </div>

                <Show when={isLabelSquare()}>
                  <span class="square-room-label">{room().name}</span>
                </Show>

                <Show when={square.blocked && objectSprite()}>
                  {(sprite) => (
                    <div
                      class={`square-blocked-object square-blocked-object-${square.object}`}
                      title={OBJECT_LABELS[square.object!]}
                    >
                      <PixelSprite sprite={sprite()} class="square-object-sprite" />
                    </div>
                  )}
                </Show>

                <Show when={!square.blocked && objectSprite()}>
                  {(sprite) => (
                    <div
                      class={`square-standable-object square-standable-object-${square.object}`}
                      title={OBJECT_LABELS[square.object!]}
                    >
                      <PixelSprite sprite={sprite()} class="square-object-sprite" />
                    </div>
                  )}
                </Show>

                <Show when={!square.blocked && finalizedChar()}>
                  {(ch) => (
                    <div
                      class="token"
                      classList={{
                        'is-victim': ch().role === 'victim',
                        'is-hovered-token': isHighlightedToken(),
                        'is-just-finalized': isJustFinalized(),
                      }}
                      style={{ '--char-color': props.characterColors[ch().id] }}
                    >
                      <svg class="token-letter" viewBox="0 0 64 64" aria-hidden="true">
                        <text
                          x="32"
                          y="34"
                          text-anchor="middle"
                          dominant-baseline="central"
                        >
                          {ch().initial}
                        </text>
                      </svg>
                      <Show when={isSolvedMurderer()}>
                        <span class="token-badge token-badge-murderer">Murderer</span>
                      </Show>
                      <Show when={isSolvedVictim()}>
                        <span class="token-badge token-badge-victim">Victim</span>
                      </Show>
                    </div>
                  )}
                </Show>

                <Show when={isCrossedOut()}>
                  <svg
                    class="square-x-mark"
                    classList={{ 'is-animated': isRippleCrossingOut() }}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <g class="square-x-halo">
                      <line x1="6" y1="6" x2="94" y2="94" />
                      <line x1="94" y1="6" x2="6" y2="94" />
                    </g>
                    <g class="square-x-stroke">
                      <line x1="6" y1="6" x2="94" y2="94" />
                      <line x1="94" y1="6" x2="6" y2="94" />
                    </g>
                  </svg>
                </Show>

                <Show
                  when={
                    !square.blocked &&
                    !finalizedChar() &&
                    !squareState().crossedOut &&
                    squareState().notes.length > 0
                  }
                >
                  <div class="square-notes">
                    <For each={props.caseDef.characters}>
                      {(ch) => (
                        <span
                          class="square-note-item"
                          classList={{
                            'is-visible': squareState().notes.includes(ch.id),
                            'is-note-highlighted':
                              props.solvedMurdererId == null &&
                              props.selectedCharId != null &&
                              ch.id === props.selectedCharId &&
                              squareState().notes.includes(ch.id),
                          }}
                          style={{ '--char-color': props.characterColors[ch.id] }}
                        >
                          {ch.initial}
                        </span>
                      )}
                    </For>
                  </div>
                </Show>

                <Show when={isHolding() && props.selectedCharId != null}>
                  <svg
                    class="hold-ring"
                    viewBox="0 0 44 44"
                    aria-hidden="true"
                    style={{ '--hold-color': props.characterColors[props.selectedCharId!] }}
                  >
                    <circle class="hold-ring-track" cx="22" cy="22" r="18" />
                    <circle class="hold-ring-progress" cx="22" cy="22" r="18" />
                  </svg>
                </Show>
              </button>
            );
          }}
        </For>
      </div>
    </div>
  );
}
