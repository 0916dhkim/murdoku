import { For, Show } from 'solid-js';
import type { CharacterDef, CharacterId } from '../game/types';
import { getCharacterClueText } from '../game/solver';

interface SuspectPanelProps {
  characters: CharacterDef[];
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId;
  placedRooms: Partial<Record<CharacterId, string>>;
  solvedKillerId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onSelectCharacter: (id: CharacterId) => void;
  onHoverCharacter: (id: CharacterId | null) => void;
  onRemovePlacement: (id: CharacterId) => void;
}

export function SuspectPanel(props: SuspectPanelProps) {
  return (
    <section class="suspect-panel" aria-label="Suspects and clues">
      <div class="panel-header">
        <h2 class="panel-title">Guests &amp; Clues</h2>
        <span class="panel-subtitle">Tap tile to note · hold to finalize</span>
      </div>

      <ul class="suspect-list">
        <For each={props.characters}>
          {(ch) => {
            const roomName = () => props.placedRooms[ch.id];
            const isSelected = () => props.selectedCharId === ch.id;
            const isSolvedKiller = () => props.solvedKillerId === ch.id;
            const isSolvedVictim = () => props.solvedVictimId === ch.id;

            return (
              <li
                class="suspect-card"
                classList={{
                  'is-selected': isSelected(),
                  'is-placed': Boolean(roomName()),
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
                    <p class="suspect-clue">{getCharacterClueText(ch)}</p>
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
              </li>
            );
          }}
        </For>
      </ul>
    </section>
  );
}
