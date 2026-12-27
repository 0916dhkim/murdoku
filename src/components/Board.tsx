import { For, Show, createSignal, onCleanup } from 'solid-js';
import type {
  BoardState,
  CharacterDef,
  CharacterId,
  ClueHighlights,
  Coord,
  PuzzleDef,
  RoomDef,
  RoomId,
  TileDef,
} from '../game/types';
import { getCellState } from '../game/board';
import { coordKey, getTile } from '../game/solver';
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
  FEATURE_LABELS,
  getTileFeatureSprite,
  isConnectedFixtureEdge,
} from '../ui/sprites';
import type { SpriteRef } from '../ui/sprites';
import { TileSprite } from './TileSprite';

export interface FinalizeRipple {
  id: number;
  origin: Coord;
  eliminatedKeys: Set<string>;
}

interface BoardProps {
  puzzle: PuzzleDef;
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
  solvedKillerId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onCellTap: (row: number, col: number) => void;
  onCellFinalize: (row: number, col: number) => void;
  onCellDragPaint: (
    row: number,
    col: number,
    action: 'eliminate-add' | 'eliminate-remove' | 'erase',
    isFirstInStroke: boolean,
  ) => void;
  onCellRightClick: (row: number, col: number) => void;
}

export function Board(props: BoardProps) {
  const [dragAction, setDragAction] = createSignal<
    'eliminate-add' | 'eliminate-remove' | 'erase' | null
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
    for (const room of props.puzzle.rooms) {
      map[room.id] = room;
    }
    return map;
  };

  const charById = (): Record<string, CharacterDef> => {
    const map: Record<string, CharacterDef> = {};
    for (const ch of props.puzzle.characters) {
      map[ch.id] = ch;
    }
    return map;
  };

  const getWallClasses = (tile: TileDef): string => {
    const classes: string[] = [];
    const top = getTile(props.puzzle, tile.row - 1, tile.col);
    const right = getTile(props.puzzle, tile.row, tile.col + 1);
    const bottom = getTile(props.puzzle, tile.row + 1, tile.col);
    const left = getTile(props.puzzle, tile.row, tile.col - 1);

    if (!top || top.roomId !== tile.roomId) classes.push('wall-top');
    if (!right || right.roomId !== tile.roomId) classes.push('wall-right');
    if (!bottom || bottom.roomId !== tile.roomId) classes.push('wall-bottom');
    if (!left || left.roomId !== tile.roomId) classes.push('wall-left');

    if (isConnectedFixtureEdge(props.puzzle, tile, 'left')) classes.push('seam-left-none');
    if (isConnectedFixtureEdge(props.puzzle, tile, 'right')) classes.push('seam-right-none');

    return classes.join(' ');
  };

  const handlePointerDown = (e: PointerEvent, tile: TileDef) => {
    if (e.button !== 0 || tile.blocked) return;

    const current = getCellState(props.board, tile.row, tile.col);

    if (props.toolMode === 'eliminate') {
      const action = current.eliminated ? 'eliminate-remove' : 'eliminate-add';
      setDragAction(action);
      props.onCellDragPaint(tile.row, tile.col, action, true);
      return;
    }

    if (props.toolMode === 'erase') {
      setDragAction('erase');
      props.onCellDragPaint(tile.row, tile.col, 'erase', true);
      return;
    }

    // Add tool cannot interact with an X (eliminated) cell or when no guest is selected
    if (current.eliminated || props.selectedCharId == null) return;

    // Add mode: short tap = note (or un-finalize same guest); long press = finalize
    cancelHold();
    const key = coordKey(tile.row, tile.col);
    const alreadySameGuest = current.placed === props.selectedCharId;

    holdTarget = { row: tile.row, col: tile.col, key };
    holdCompleted = false;

    if (!alreadySameGuest) {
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
        props.onCellFinalize(tile.row, tile.col);
      }, HOLD_TO_FINALIZE_MS);
    }
  };

  const handlePointerUp = (e: PointerEvent, tile: TileDef) => {
    if (e.button !== 0 || tile.blocked) return;
    if (props.toolMode !== 'add') return;

    const key = coordKey(tile.row, tile.col);
    const shouldTap = holdTarget?.key === key && !holdCompleted;
    cancelHold();

    if (shouldTap) {
      props.onCellTap(tile.row, tile.col);
    }
  };

  const handlePointerLeave = (tile: TileDef) => {
    const key = coordKey(tile.row, tile.col);
    if (holdTarget?.key === key) {
      cancelHold();
    }
  };

  const handlePointerEnter = (tile: TileDef) => {
    const action = dragAction();
    if (!action || tile.blocked) return;
    props.onCellDragPaint(tile.row, tile.col, action, false);
  };

  const handleKeyDown = (e: KeyboardEvent, tile: TileDef) => {
    if (tile.blocked) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();

    const current = getCellState(props.board, tile.row, tile.col);

    if (props.toolMode === 'eliminate') {
      props.onCellDragPaint(
        tile.row,
        tile.col,
        current.eliminated ? 'eliminate-remove' : 'eliminate-add',
        true,
      );
      return;
    }
    if (props.toolMode === 'erase') {
      props.onCellDragPaint(tile.row, tile.col, 'erase', true);
      return;
    }
    if (current.eliminated || props.selectedCharId == null) return;

    if (e.shiftKey) {
      props.onCellFinalize(tile.row, tile.col);
    } else {
      props.onCellTap(tile.row, tile.col);
    }
  };

  const handleContextMenu = (e: MouseEvent, tile: TileDef) => {
    e.preventDefault();
    if (tile.blocked) return;
    cancelHold();
    props.onCellRightClick(tile.row, tile.col);
  };

  return (
    <div class="board-frame">
      <div
        class="board-grid"
        style={{
          '--grid-size': props.puzzle.size,
          '--highlight-color': CLUE_HIGHLIGHT_COLOR,
          '--hold-duration': `${HOLD_RING_FILL_MS}ms`,
        }}
        role="grid"
        aria-label={`${props.puzzle.title} crime scene grid`}
      >
        <For each={props.puzzle.tiles}>
          {(tile) => {
            const key = coordKey(tile.row, tile.col);
            const room = () => roomById()[tile.roomId];
            const floorSprite = () => props.roomFloorSprites[tile.roomId];
            const featureSprite = () => getTileFeatureSprite(props.puzzle, tile);
            const isLabelCell = () => {
              const anchor = props.roomLabelCoords[tile.roomId];
              return Boolean(anchor && anchor.row === tile.row && anchor.col === tile.col);
            };
            const cellState = () => getCellState(props.board, tile.row, tile.col);
            const placedChar = () => {
              const id = cellState().placed;
              return id ? charById()[id] : undefined;
            };
            const isEliminated = () =>
              !tile.blocked && cellState().eliminated && !placedChar();
            const isAddLocked = () => props.toolMode === 'add' && isEliminated();
            const inConflictLine = () =>
              props.conflicts.rows.has(tile.row) || props.conflicts.cols.has(tile.col);
            const hasConflict = () => Boolean(placedChar()) && inConflictLine();
            const isSolvedKiller = () =>
              props.solvedKillerId != null && cellState().placed === props.solvedKillerId;
            const isSolvedVictim = () =>
              props.solvedVictimId != null && cellState().placed === props.solvedVictimId;
            const isClueRoom = () => Boolean(props.clueHighlights?.roomIds.has(tile.roomId));
            const isClueCandidate = () => Boolean(props.clueHighlights?.candidateKeys.has(key));
            const isClueLandmark = () => Boolean(props.clueHighlights?.landmarkKeys.has(key));
            const isHighlightedToken = () =>
              props.activeHighlightCharId != null &&
              cellState().placed === props.activeHighlightCharId;
            const isHolding = () => holdingKey() === key;

            const isRippleEliminating = () =>
              Boolean(props.finalizeRipple?.eliminatedKeys.has(key));
            const rippleDelay = () => {
              const ripple = props.finalizeRipple;
              if (!ripple || !ripple.eliminatedKeys.has(key)) return undefined;
              const distance =
                Math.abs(tile.row - ripple.origin.row) +
                Math.abs(tile.col - ripple.origin.col);
              return `${distance * FINALIZE_RIPPLE_STEP_MS}ms`;
            };
            const isJustFinalized = () => {
              const ripple = props.finalizeRipple;
              return Boolean(
                ripple &&
                  ripple.origin.row === tile.row &&
                  ripple.origin.col === tile.col,
              );
            };

            return (
              <button
                type="button"
                role="gridcell"
                class={`tile ${getWallClasses(tile)}`}
                classList={{
                  'is-blocked': Boolean(tile.blocked),
                  'is-eliminated': isEliminated(),
                  'is-add-locked': isAddLocked(),
                  'is-ripple-eliminating': isRippleEliminating(),
                  'is-conflict-line': !tile.blocked && inConflictLine(),
                  'is-conflict': hasConflict(),
                  'is-solved-killer': isSolvedKiller(),
                  'is-solved-victim': isSolvedVictim(),
                  'is-clue-room': isClueRoom(),
                  'is-clue-candidate': isClueCandidate(),
                  'is-clue-landmark': isClueLandmark(),
                }}
                style={{
                  ...(rippleDelay() ? { '--ripple-delay': rippleDelay() } : {}),
                }}
                disabled={tile.blocked}
                aria-label={`${room().name}, row ${tile.row + 1} column ${tile.col + 1}${
                  tile.feature ? `, ${FEATURE_LABELS[tile.feature]}` : ''
                }${tile.blocked ? ', blocked' : ''}${
                  placedChar() ? `, ${placedChar()!.name}` : ''
                }`}
                onPointerDown={(e) => handlePointerDown(e, tile)}
                onPointerUp={(e) => handlePointerUp(e, tile)}
                onPointerLeave={() => handlePointerLeave(tile)}
                onPointerCancel={() => cancelHold()}
                onPointerEnter={() => handlePointerEnter(tile)}
                onKeyDown={(e) => handleKeyDown(e, tile)}
                onContextMenu={(e) => handleContextMenu(e, tile)}
              >
                <div class="tile-floor-layer" aria-hidden="true">
                  <TileSprite sprite={floorSprite()} class="tile-floor-texture" />
                </div>

                <Show when={isLabelCell()}>
                  <span class="tile-room-label">{room().name}</span>
                </Show>

                <Show when={tile.blocked && featureSprite()}>
                  {(sprite) => (
                    <div
                      class={`tile-fixture tile-fixture-${tile.feature}`}
                      title={FEATURE_LABELS[tile.feature!]}
                    >
                      <TileSprite sprite={sprite()} class="tile-fixture-sprite" />
                    </div>
                  )}
                </Show>

                <Show when={!tile.blocked && featureSprite()}>
                  {(sprite) => (
                    <div
                      class={`tile-floor-feature tile-floor-feature-${tile.feature}`}
                      title={FEATURE_LABELS[tile.feature!]}
                    >
                      <TileSprite sprite={sprite()} class="tile-feature-sprite" />
                    </div>
                  )}
                </Show>

                <Show when={!tile.blocked && placedChar()}>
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
                      <Show when={isSolvedKiller()}>
                        <span class="token-badge token-badge-killer">Killer</span>
                      </Show>
                      <Show when={isSolvedVictim()}>
                        <span class="token-badge token-badge-victim">Victim</span>
                      </Show>
                    </div>
                  )}
                </Show>

                <Show when={isEliminated()}>
                  <svg
                    class="tile-x-mark"
                    classList={{ 'is-animated': isRippleEliminating() }}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <g class="tile-x-halo">
                      <line x1="6" y1="6" x2="94" y2="94" />
                      <line x1="94" y1="6" x2="6" y2="94" />
                    </g>
                    <g class="tile-x-stroke">
                      <line x1="6" y1="6" x2="94" y2="94" />
                      <line x1="94" y1="6" x2="6" y2="94" />
                    </g>
                  </svg>
                </Show>

                <Show
                  when={
                    !tile.blocked &&
                    !placedChar() &&
                    !cellState().eliminated &&
                    cellState().notes.length > 0
                  }
                >
                  <div class="tile-notes">
                    <For each={props.puzzle.characters}>
                      {(ch) => (
                        <span
                          class="tile-note-item"
                          classList={{
                            'is-visible': cellState().notes.includes(ch.id),
                            'is-note-highlighted':
                              props.solvedKillerId == null &&
                              props.selectedCharId != null &&
                              ch.id === props.selectedCharId &&
                              cellState().notes.includes(ch.id),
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
