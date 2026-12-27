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
import type { ToolMode } from '../ui/presentation';
import { FEATURE_LABELS, FeatureIcon } from './FeatureIcon';

interface BoardProps {
  puzzle: PuzzleDef;
  board: BoardState;
  roomColors: Record<RoomId, string>;
  roomLabelCoords: Record<RoomId, Coord>;
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId;
  hoveredCharId: CharacterId | null;
  clueHighlights: ClueHighlights | null;
  toolMode: ToolMode;
  conflicts: ConflictSet;
  solvedKillerId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onCellPrimaryAction: (row: number, col: number) => void;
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

  const handleWindowPointerUp = () => {
    setDragAction(null);
  };
  window.addEventListener('pointerup', handleWindowPointerUp);
  onCleanup(() => {
    window.removeEventListener('pointerup', handleWindowPointerUp);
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
    return classes.join(' ');
  };

  const handlePointerDown = (e: PointerEvent, tile: TileDef) => {
    if (e.button !== 0 || tile.blocked) return;

    if (props.toolMode === 'eliminate') {
      const current = getCellState(props.board, tile.row, tile.col);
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

    props.onCellPrimaryAction(tile.row, tile.col);
  };

  const handlePointerEnter = (tile: TileDef) => {
    const action = dragAction();
    if (!action || tile.blocked) return;
    props.onCellDragPaint(tile.row, tile.col, action, false);
  };

  const handleContextMenu = (e: MouseEvent, tile: TileDef) => {
    e.preventDefault();
    if (tile.blocked) return;
    props.onCellRightClick(tile.row, tile.col);
  };

  const highlightColor = () =>
    props.hoveredCharId ? props.characterColors[props.hoveredCharId] : undefined;

  return (
    <div class="board-frame">
      <div
        class="board-grid"
        style={{
          '--grid-size': props.puzzle.size,
          ...(highlightColor() ? { '--highlight-color': highlightColor() } : {}),
        }}
        role="grid"
        aria-label={`${props.puzzle.title} crime scene grid`}
      >
        <For each={props.puzzle.tiles}>
          {(tile) => {
            const key = coordKey(tile.row, tile.col);
            const room = () => roomById()[tile.roomId];
            const isLabelCell = () => {
              const anchor = props.roomLabelCoords[tile.roomId];
              return Boolean(anchor && anchor.row === tile.row && anchor.col === tile.col);
            };
            const cellState = () => getCellState(props.board, tile.row, tile.col);
            const placedChar = () => {
              const id = cellState().placed;
              return id ? charById()[id] : undefined;
            };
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
            const isHoveredToken = () =>
              props.hoveredCharId != null && cellState().placed === props.hoveredCharId;

            return (
              <button
                type="button"
                role="gridcell"
                class={`tile ${getWallClasses(tile)}`}
                classList={{
                  'is-blocked': Boolean(tile.blocked),
                  'is-eliminated': !tile.blocked && cellState().eliminated && !placedChar(),
                  'is-conflict-line': !tile.blocked && inConflictLine(),
                  'is-conflict': hasConflict(),
                  'is-solved-killer': isSolvedKiller(),
                  'is-solved-victim': isSolvedVictim(),
                  'is-clue-room': isClueRoom(),
                  'is-clue-candidate': isClueCandidate(),
                  'is-clue-landmark': isClueLandmark(),
                }}
                style={{ '--room-bg': props.roomColors[tile.roomId] }}
                disabled={tile.blocked}
                aria-label={`${room().name}, row ${tile.row + 1} column ${tile.col + 1}${
                  tile.feature ? `, ${FEATURE_LABELS[tile.feature]}` : ''
                }${tile.blocked ? ', blocked' : ''}${
                  placedChar() ? `, ${placedChar()!.name}` : ''
                }`}
                onPointerDown={(e) => handlePointerDown(e, tile)}
                onPointerEnter={() => handlePointerEnter(tile)}
                onContextMenu={(e) => handleContextMenu(e, tile)}
              >
                <Show when={isLabelCell()}>
                  <span class="tile-room-label">{room().name}</span>
                </Show>

                <Show when={tile.blocked && tile.feature}>
                  <div class="tile-fixture" title={FEATURE_LABELS[tile.feature!]}>
                    <FeatureIcon feature={tile.feature!} size={26} />
                  </div>
                </Show>

                <Show when={!tile.blocked && tile.feature}>
                  <div
                    class="tile-floor-feature"
                    classList={{ 'is-under-token': Boolean(placedChar()) }}
                    title={FEATURE_LABELS[tile.feature!]}
                  >
                    <FeatureIcon feature={tile.feature!} size={placedChar() ? 14 : 24} />
                  </div>
                </Show>

                <Show when={!tile.blocked && placedChar()}>
                  {(ch) => (
                    <div
                      class="token"
                      classList={{
                        'is-victim': ch().role === 'victim',
                        'is-selected-char': ch().id === props.selectedCharId,
                        'is-hovered-token': isHoveredToken(),
                      }}
                      style={{ '--char-color': props.characterColors[ch().id] }}
                    >
                      <span class="token-initial">{ch().initial}</span>
                      <span class="token-name">{ch().name}</span>
                      <Show when={isSolvedKiller()}>
                        <span class="token-badge token-badge-killer">Killer</span>
                      </Show>
                      <Show when={isSolvedVictim()}>
                        <span class="token-badge token-badge-victim">Victim</span>
                      </Show>
                    </div>
                  )}
                </Show>

                <Show when={!tile.blocked && !placedChar() && cellState().eliminated}>
                  <span class="tile-x-mark" aria-hidden="true">
                    ×
                  </span>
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
                          classList={{ 'is-visible': cellState().notes.includes(ch.id) }}
                          style={{ '--char-color': props.characterColors[ch.id] }}
                        >
                          {ch.initial}
                        </span>
                      )}
                    </For>
                  </div>
                </Show>
              </button>
            );
          }}
        </For>
      </div>
    </div>
  );
}
