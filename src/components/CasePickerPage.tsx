import { For, Show } from 'solid-js';
import type { CaseDef, SquareDef } from '../game/types';
import { getSquare } from '../game/solver';
import { getRoomFloorSprites } from '../ui/sprites';
import { PixelSprite } from './PixelSprite';

interface CasePickerPageProps {
  cases: CaseDef[];
  solvedIds: Set<string>;
  onSelectCase: (caseId: string) => void;
}

function MiniBoardPreview(props: { caseDef: CaseDef }) {
  const floorSprites = () => getRoomFloorSprites(props.caseDef);

  const wallClass = (square: SquareDef): string => {
    const classes: string[] = [];
    const top = getSquare(props.caseDef, square.row - 1, square.col);
    const right = getSquare(props.caseDef, square.row, square.col + 1);
    const bottom = getSquare(props.caseDef, square.row + 1, square.col);
    const left = getSquare(props.caseDef, square.row, square.col - 1);

    if (!top || top.roomId !== square.roomId) classes.push('mini-wall-top');
    if (!right || right.roomId !== square.roomId) classes.push('mini-wall-right');
    if (!bottom || bottom.roomId !== square.roomId) classes.push('mini-wall-bottom');
    if (!left || left.roomId !== square.roomId) classes.push('mini-wall-left');
    return classes.join(' ');
  };

  return (
    <div
      class="mini-board"
      style={{ '--board-size': props.caseDef.size }}
      aria-hidden="true"
    >
      <For each={props.caseDef.squares}>
        {(square) => (
          <div class={`mini-square ${wallClass(square)}`}>
            <PixelSprite sprite={floorSprites()[square.roomId]} class="mini-square-sprite" />
          </div>
        )}
      </For>
    </div>
  );
}

export function CasePickerPage(props: CasePickerPageProps) {
  const solvedCount = () =>
    props.cases.filter((c) => props.solvedIds.has(c.id)).length;

  return (
    <div class="app-shell picker-shell">
      <header class="picker-header">
        <div>
          <div class="case-kicker">Murder Mystery Logic Cases</div>
          <h1 class="picker-title">Murdoku</h1>
          <p class="case-subtitle">
            Choose a case below. Finalize every character on the board so each row and column holds
            one character, and uncover who was alone with the victim.
          </p>
        </div>
        <div class="picker-progress" aria-live="polite">
          <strong>{solvedCount()}</strong> / {props.cases.length} solved
        </div>
      </header>

      <main class="case-grid" aria-label="Available cases">
        <For each={props.cases}>
          {(caseDef) => {
            const isSolved = () => props.solvedIds.has(caseDef.id);

            return (
              <button
                type="button"
                class="case-card"
                classList={{ 'is-solved': isSolved() }}
                onClick={() => props.onSelectCase(caseDef.id)}
              >
                <MiniBoardPreview caseDef={caseDef} />

                <div class="case-card-body">
                  <div class="case-card-meta">
                    <span class="case-number">Case #{caseDef.number}</span>
                    <span class="case-tag">
                      {caseDef.size}×{caseDef.size}
                    </span>
                    <span
                      class={`case-tag case-difficulty-${caseDef.difficulty.toLowerCase()}`}
                    >
                      {caseDef.difficulty}
                    </span>
                    <Show when={isSolved()}>
                      <span class="case-tag case-tag-solved">Solved</span>
                    </Show>
                  </div>

                  <h2 class="case-card-title">{caseDef.title}</h2>
                  <p class="case-card-desc">{caseDef.subtitle}</p>

                  <div class="case-card-footer">
                    <span>
                      {caseDef.characters.length} characters · {caseDef.rooms.length} rooms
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
