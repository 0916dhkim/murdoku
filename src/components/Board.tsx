import { For, Show, createSignal, onCleanup } from 'solid-js';
import type {
  CellMarkState,
  CharacterDef,
  CharacterId,
  PuzzleDef,
  RoomDef,
  TileDef,
  ToolMode,
} from '../game/types';
import { coordKey, getTile } from '../game/solver';
import type { ConflictSet } from '../game/solver';
import { FEATURE_LABELS, FeatureIcon } from './FeatureIcon';

const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

interface BoardProps {
  puzzle: PuzzleDef;
  cells: Record<string, CellMarkState>;
  selectedCharId: CharacterId;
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
      const current = props.cells[coordKey(tile.row, tile.col)];
      const action = current?.eliminated ? 'eliminate-remove' : 'eliminate-add';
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

  const rows = () => Array.from({ length: props.puzzle.size }, (_, i) => i);
  const cols = () => Array.from({ length: props.puzzle.size }, (_, i) => i);

  return (
    <div class="board-frame">
      <div class="board-col-headers" aria-hidden="true">
        <div class="board-corner-spacer" />
        <For each={cols()}>
          {(col) => (
            <div
              class="board-axis-label"
              classList={{ 'is-conflict': props.conflicts.cols.has(col) }}
            >
              {COL_LABELS[col]}
            </div>
          )}
        </For>
      </div>

      <div class="board-body">
        <div class="board-row-headers" aria-hidden="true">
          <For each={rows()}>
            {(row) => (
              <div
                class="board-axis-label"
                classList={{ 'is-conflict': props.conflicts.rows.has(row) }}
              >
                {row + 1}
              </div>
            )}
          </For>
        </div>

        <div
          class="board-grid"
          style={{ '--grid-size': props.puzzle.size }}
          role="grid"
          aria-label={`${props.puzzle.title} crime scene grid`}
        >
          <For each={props.puzzle.tiles}>
            {(tile) => {
              const key = coordKey(tile.row, tile.col);
              const room = () => roomById()[tile.roomId];
              const isLabelCell = () =>
                room().labelCoord.row === tile.row && room().labelCoord.col === tile.col;
              const cellState = () =>
                props.cells[key] ?? { placed: null, eliminated: false, notes: [] };
              const placedChar = () => {
                const id = cellState().placed;
                return id ? charById()[id] : undefined;
              };
              const hasConflict = () =>
                Boolean(placedChar()) &&
                (props.conflicts.rows.has(tile.row) || props.conflicts.cols.has(tile.col));
              const isSolvedKiller = () =>
                props.solvedKillerId != null && cellState().placed === props.solvedKillerId;
              const isSolvedVictim = () =>
                props.solvedVictimId != null && cellState().placed === props.solvedVictimId;
              const coordName = `${COL_LABELS[tile.col]}${tile.row + 1}`;

              return (
                <button
                  type="button"
                  role="gridcell"
                  class={`tile ${getWallClasses(tile)}`}
                  classList={{
                    'is-blocked': Boolean(tile.blocked),
                    'is-eliminated': !tile.blocked && cellState().eliminated && !placedChar(),
                    'is-conflict': hasConflict(),
                    'is-solved-killer': isSolvedKiller(),
                    'is-solved-victim': isSolvedVictim(),
                  }}
                  style={{ '--room-bg': room().color }}
                  disabled={tile.blocked}
                  aria-label={`${coordName}, ${room().name}${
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
                      <FeatureIcon feature={tile.feature!} size={22} />
                      <span class="tile-fixture-label">{FEATURE_LABELS[tile.feature!]}</span>
                    </div>
                  </Show>

                  <Show when={!tile.blocked && tile.feature}>
                    <div
                      class="tile-floor-feature"
                      classList={{ 'is-under-token': Boolean(placedChar()) }}
                      title={FEATURE_LABELS[tile.feature!]}
                    >
                      <FeatureIcon feature={tile.feature!} size={placedChar() ? 14 : 20} />
                      <Show when={!placedChar() && cellState().notes.length === 0 && !cellState().eliminated}>
                        <span class="tile-floor-label">{FEATURE_LABELS[tile.feature!]}</span>
                      </Show>
                    </div>
                  </Show>

                  <Show when={!tile.blocked && placedChar()}>
                    {(ch) => (
                      <div
                        class="token"
                        classList={{
                          'is-victim': ch().role === 'victim',
                          'is-selected-char': ch().id === props.selectedCharId,
                        }}
                        style={{ '--char-color': ch().color }}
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
                            style={{ '--char-color': ch.color }}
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
    </div>
  );
}
