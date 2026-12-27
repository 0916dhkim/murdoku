import { For, Show } from 'solid-js';
import type { CharacterDef, CharacterId, Coord } from '../game/types';
import { formatCoord } from '../ui/presentation';

interface SuspectPanelProps {
  characters: CharacterDef[];
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId;
  placements: Partial<Record<CharacterId, Coord>>;
  checkedClues: Record<CharacterId, boolean>;
  solvedKillerId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onSelectCharacter: (id: CharacterId) => void;
  onToggleClueChecked: (id: CharacterId) => void;
  onRemovePlacement: (id: CharacterId) => void;
}

export function SuspectPanel(props: SuspectPanelProps) {
  return (
    <section class="suspect-panel" aria-label="Suspects and clues">
      <div class="panel-header">
        <h2 class="panel-title">Guests &amp; Clues</h2>
        <span class="panel-subtitle">Select a guest to place or note</span>
      </div>

      <ul class="suspect-list">
        <For each={props.characters}>
          {(ch) => {
            const coord = () => props.placements[ch.id];
            const isSelected = () => props.selectedCharId === ch.id;
            const isChecked = () => Boolean(props.checkedClues[ch.id]);
            const isSolvedKiller = () => props.solvedKillerId === ch.id;
            const isSolvedVictim = () => props.solvedVictimId === ch.id;

            return (
              <li
                class="suspect-card"
                classList={{
                  'is-selected': isSelected(),
                  'is-placed': Boolean(coord()),
                  'is-checked': isChecked(),
                  'is-victim': ch.role === 'victim',
                  'is-solved-killer': isSolvedKiller(),
                  'is-solved-victim': isSolvedVictim(),
                }}
                style={{ '--char-color': props.characterColors[ch.id] }}
              >
                <div
                  class="suspect-main"
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected()}
                  onClick={() => props.onSelectCharacter(ch.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      props.onSelectCharacter(ch.id);
                    }
                  }}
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
                      <Show when={coord()}>
                        {(c) => (
                          <button
                            type="button"
                            class="coord-pill"
                            title={`Placed at ${formatCoord(c())} — click to remove`}
                            onClick={(e) => {
                              e.stopPropagation();
                              props.onRemovePlacement(ch.id);
                            }}
                          >
                            {formatCoord(c())} ×
                          </button>
                        )}
                      </Show>
                    </div>
                    <p class="suspect-clue">{ch.clueText}</p>
                  </div>
                </div>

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
