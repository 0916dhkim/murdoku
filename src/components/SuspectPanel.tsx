import { For, Show } from 'solid-js';
import type { CharacterDef, CharacterId, Gender } from '../game/types';
import { getCharacterClueText } from '../game/solver';

interface SuspectPanelProps {
  characters: CharacterDef[];
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId | null;
  placedRooms: Partial<Record<CharacterId, string>>;
  solvedKillerId: CharacterId | null;
  solvedVictimId: CharacterId | null;
  onSelectCharacter: (id: CharacterId) => void;
  onHoverCharacter: (id: CharacterId | null) => void;
}

function GenderBadge(props: { gender: Gender }) {
  return (
    <span
      class={`gender-indicator gender-${props.gender}`}
      title={props.gender === 'male' ? 'Male' : 'Female'}
      aria-label={props.gender === 'male' ? 'Male' : 'Female'}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        {props.gender === 'male' ? (
          <>
            <circle cx="6.5" cy="9.5" r="4" />
            <path d="M9.5 6.5L13.5 2.5" />
            <path d="M10 2.5h3.5V6" />
          </>
        ) : (
          <>
            <circle cx="8" cy="5.8" r="3.8" />
            <path d="M8 9.6v4.6" />
            <path d="M5.6 12h4.8" />
          </>
        )}
      </svg>
    </span>
  );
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
                  disabled={Boolean(roomName())}
                  aria-pressed={isSelected()}
                  onClick={() => props.onSelectCharacter(ch.id)}
                  onMouseEnter={() => {
                    if (!roomName()) props.onHoverCharacter(ch.id);
                  }}
                  onMouseLeave={() => props.onHoverCharacter(null)}
                  onFocus={() => {
                    if (!roomName()) props.onHoverCharacter(ch.id);
                  }}
                  onBlur={() => props.onHoverCharacter(null)}
                >
                  <div class="suspect-avatar" aria-hidden="true">
                    {ch.initial}
                  </div>
                  <div class="suspect-info">
                    <div class="suspect-name-row">
                      <span class="suspect-name">{ch.name}</span>
                      <GenderBadge gender={ch.gender} />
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
              </li>
            );
          }}
        </For>
      </ul>
    </section>
  );
}
