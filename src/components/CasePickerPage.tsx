import { For, Show } from 'solid-js';
import type { PuzzleDef, TileDef } from '../game/types';
import { getTile } from '../game/solver';
import { getRoomFloorSprites } from '../ui/sprites';
import { TileSprite } from './TileSprite';

interface CasePickerPageProps {
  puzzles: PuzzleDef[];
  solvedIds: Set<string>;
  onSelectCase: (puzzleId: string) => void;
}

function MiniBoardPreview(props: { puzzle: PuzzleDef }) {
  const floorSprites = () => getRoomFloorSprites(props.puzzle);

  const wallClass = (tile: TileDef): string => {
    const classes: string[] = [];
    const top = getTile(props.puzzle, tile.row - 1, tile.col);
    const right = getTile(props.puzzle, tile.row, tile.col + 1);
    const bottom = getTile(props.puzzle, tile.row + 1, tile.col);
    const left = getTile(props.puzzle, tile.row, tile.col - 1);

    if (!top || top.roomId !== tile.roomId) classes.push('mini-wall-top');
    if (!right || right.roomId !== tile.roomId) classes.push('mini-wall-right');
    if (!bottom || bottom.roomId !== tile.roomId) classes.push('mini-wall-bottom');
    if (!left || left.roomId !== tile.roomId) classes.push('mini-wall-left');
    return classes.join(' ');
  };

  return (
    <div
      class="mini-board"
      style={{ '--grid-size': props.puzzle.size }}
      aria-hidden="true"
    >
      <For each={props.puzzle.tiles}>
        {(tile) => (
          <div class={`mini-tile ${wallClass(tile)}`}>
            <TileSprite sprite={floorSprites()[tile.roomId]} class="mini-tile-sprite" />
          </div>
        )}
      </For>
    </div>
  );
}

export function CasePickerPage(props: CasePickerPageProps) {
  const solvedCount = () =>
    props.puzzles.filter((p) => props.solvedIds.has(p.id)).length;

  return (
    <div class="app-shell picker-shell">
      <header class="picker-header">
        <div>
          <div class="case-kicker">Murder Mystery Logic Puzzles</div>
          <h1 class="picker-title">Murdoku</h1>
          <p class="case-subtitle">
            Choose a case below. Place every guest on the floor plan so each row and column holds
            one person, and find who was alone with the victim.
          </p>
        </div>
        <div class="picker-progress" aria-live="polite">
          <strong>{solvedCount()}</strong> / {props.puzzles.length} solved
        </div>
      </header>

      <main class="case-grid" aria-label="Available cases">
        <For each={props.puzzles}>
          {(puzzle) => {
            const isSolved = () => props.solvedIds.has(puzzle.id);

            return (
              <button
                type="button"
                class="case-card"
                classList={{ 'is-solved': isSolved() }}
                onClick={() => props.onSelectCase(puzzle.id)}
              >
                <MiniBoardPreview puzzle={puzzle} />

                <div class="case-card-body">
                  <div class="case-card-meta">
                    <span class="case-number">Case #{puzzle.number}</span>
                    <span class="case-tag">
                      {puzzle.size}×{puzzle.size}
                    </span>
                    <span
                      class={`case-tag case-difficulty-${puzzle.difficulty.toLowerCase()}`}
                    >
                      {puzzle.difficulty}
                    </span>
                    <Show when={isSolved()}>
                      <span class="case-tag case-tag-solved">Solved</span>
                    </Show>
                  </div>

                  <h2 class="case-card-title">{puzzle.title}</h2>
                  <p class="case-card-desc">{puzzle.subtitle}</p>

                  <div class="case-card-footer">
                    <span>
                      {puzzle.characters.length} guests · {puzzle.rooms.length} rooms
                    </span>
                    <span class="case-card-cta">
                      {isSolved() ? 'Replay →' : 'Investigate →'}
                    </span>
                  </div>
                </div>
              </button>
            );
          }}
        </For>
      </main>
    </div>
  );
}
