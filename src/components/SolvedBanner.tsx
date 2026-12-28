import { Show } from 'solid-js';
import type { CharacterDef, CharacterId, RoomDef } from '../game/types';

interface SolvedBannerProps {
  killer: CharacterDef;
  victim: CharacterDef;
  room: RoomDef;
  characterColors: Record<CharacterId, string>;
  onReset: () => void;
  onNextCase?: () => void;
  onAllCases: () => void;
}

export function SolvedBanner(props: SolvedBannerProps) {
  return (
    <section class="solved-banner" role="status" aria-live="polite">
      <div class="solved-kicker">Case Solved</div>
      <div class="solved-headline">
        <strong>{props.killer.name}</strong> killed <strong>{props.victim.name}</strong> in the{' '}
        <strong>{props.room.name}</strong>.
      </div>
      <div class="solved-pair">
        <div
          class="solved-card"
          style={{ '--char-color': props.characterColors[props.killer.id] }}
        >
          <span class="solved-avatar">{props.killer.initial}</span>
          <div>
            <div class="solved-role">Killer</div>
            <div class="solved-name">{props.killer.name}</div>
          </div>
        </div>
        <div
          class="solved-card"
          style={{ '--char-color': props.characterColors[props.victim.id] }}
        >
          <span class="solved-avatar">{props.victim.initial}</span>
          <div>
            <div class="solved-role">Victim</div>
            <div class="solved-name">{props.victim.name}</div>
          </div>
        </div>
        <div class="solved-actions">
          <button type="button" class="action-btn action-btn-muted" onClick={props.onReset}>
            Play Again
          </button>
          <Show
            when={props.onNextCase}
            fallback={
              <button
                type="button"
                class="action-btn action-btn-primary"
                onClick={props.onAllCases}
              >
                All Cases
              </button>
            }
          >
            {(next) => (
              <button
                type="button"
                class="action-btn action-btn-primary"
                onClick={() => next()()}
              >
                Next Case →
              </button>
            )}
          </Show>
        </div>
      </div>
    </section>
  );
}
