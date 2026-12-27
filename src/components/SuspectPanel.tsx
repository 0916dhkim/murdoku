import { For, Show } from 'solid-js';
import type { CharacterDef, CharacterId } from '../game/types';

interface SuspectPanelProps {
  characters: CharacterDef[];
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId;
  placedRooms: Partial<Record<CharacterId, string>>;
  checkedClues: Record<CharacterId, boolean>;
  solvedKillerId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onSelectCharacter: (id: CharacterId) => void;
  onHoverCharacter: (id: CharacterId | null) => void;
  onToggleClueChecked: (id: CharacterId) => void;
  onRemovePlacement: (id: CharacterId) => void;
}

export function SuspectPanel(props: SuspectPanelProps) {
  return (
    <section class="suspect-panel" aria-label="Suspects and clues">
      <div class="panel-header">
        <h2 class="panel-title">Guests &amp; Clues</h2>
        <span class="panel-subtitle">Hover to highlight clue · click to select</span>
      </div>

      <ul class="suspect-list">
        <For each={props.characters}>
          {(ch) => {
            const roomName = () => props.placedRooms[ch.id];
            const isSelected = () => props.selectedCharId === ch.id;
            const isChecked = () => Boolean(props.checkedClues[ch.id]);
            const isSolvedKiller = () => props.solvedKillerId === ch.id;
            const isSolvedVictim = () => props.solvedVictimId === ch.id;

            return (
              <li
                class="suspect-card"
                classList={{
                  'is-selected': isSelected(),
                  'is-placed': Boolean(roomName()),
                  'is-checked': isChecked(),
                  'is-victim': ch.role === 'victim',
                  'is-solved-killer': isSolvedKiller(),
                  'is-solved-victim': isSolvedVictim(),
                }}
                style={{ '--char-color': props.characterColors[ch.id] }}
              >
                <button
                  type="button"
                  class="suspect-main"
                  aria-pressed={isSelected()}
                  onClick={() => props.onSelectCharacter(ch.id)}
                  onMouseEnter={() => props.onHoverCharacter(ch.id)}
                  onMouseLeave={() => props.onHoverCharacter(null)}
                  onFocus={() => props.onHoverCharacter(ch.id)}
                  onBlur={() => props.onHoverCharacter(null)}
                >
                  <div class="suspect-avatar" aria-hidden="true">
                    {ch.initial}
                  </div>
                  <div class="suspect-info">
                    <div class="suspect-name-row">
                      <span class="suspect-name">{ch.name}</span>
                      <Show when={ch.role === 'victim'}>
                        <span class="role-pill role-pill-victim">Victim</span>
                      </Show>
                      <Show when={isSolvedKiller()}>
                        <span class="role-pill role-pill-killer">Killer</span>
                      </Show>
                      <Show when={roomName()}>
                        {(name) => <span class="room-pill">{name()}</span>}
                      </Show>
                    </div>
                    <p class="suspect-clue">{ch.clueText}</p>
                  </div>
                </button>

                <Show when={roomName()}>
                  <button
                    type="button"
                    class="remove-placed-btn"
                    title={`Remove ${ch.name} from the board`}
                    aria-label={`Remove ${ch.name} from the board`}
                    onClick={() => props.onRemovePlacement(ch.id)}
                  >
                    ×
                  </button>
                </Show>

                <button
                  type="button"
                  class="clue-check-btn"
                  classList={{ 'is-checked': isChecked() }}
                  title={isChecked() ? 'Mark clue active' : 'Check off clue'}
                  aria-label={`${isChecked() ? 'Uncheck' : 'Check off'} clue for ${ch.name}`}
                  aria-pressed={isChecked()}
                  onClick={() => props.onToggleClueChecked(ch.id)}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 4.5"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
              </li>
            );
          }}
        </For>
      </ul>
    </section>
  );
}
