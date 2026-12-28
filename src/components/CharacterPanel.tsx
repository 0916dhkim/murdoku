import { For, Show } from 'solid-js';
import type { CharacterDef, CharacterId, Gender, GeneralClueDef } from '../game/types';
import { getCharacterClueText } from '../game/solver';

interface CharacterPanelProps {
  characters: CharacterDef[];
  generalClues?: GeneralClueDef[];
  characterColors: Record<CharacterId, string>;
  selectedCharId: CharacterId | null;
  finalizedRooms: Partial<Record<CharacterId, string>>;
  solvedMurdererId: CharacterId | null;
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

export function CharacterPanel(props: CharacterPanelProps) {
  return (
    <section class="character-panel" aria-label="Characters and clues">
      <div class="panel-header">
        <h2 class="panel-title">Characters &amp; Clues</h2>
        <span class="panel-subtitle">Tap square to note · hold to finalize</span>
      </div>

      <Show when={props.generalClues && props.generalClues.length > 0}>
        <div class="general-clues" aria-label="General clues">
          <div class="general-clues-title">General Clues</div>
          <ul class="general-clues-list">
            <For each={props.generalClues}>
              {(clue) => <li class="general-clue-item">{clue.text}</li>}
            </For>
          </ul>
        </div>
      </Show>

      <ul class="character-list">
        <For each={props.characters}>
          {(ch) => {
            const roomName = () => props.finalizedRooms[ch.id];
            const isFinalized = () => Boolean(roomName());
            const isSelected = () => props.selectedCharId === ch.id;
            const isSolvedMurderer = () => props.solvedMurdererId === ch.id;
            const isSolvedVictim = () => props.solvedVictimId === ch.id;

            return (
              <li
                class="character-card"
                classList={{
                  'is-selected': isSelected(),
                  'is-finalized': isFinalized(),
                  'is-victim': ch.role === 'victim',
                  'is-solved-murderer': isSolvedMurderer(),
                  'is-solved-victim': isSolvedVictim(),
                }}
                style={{ '--char-color': props.characterColors[ch.id] }}
              >
                <button
                  type="button"
                  class="character-main"
                  disabled={isFinalized()}
                  aria-pressed={isSelected()}
                  onClick={() => props.onSelectCharacter(ch.id)}
                  onMouseEnter={() => {
                    if (!isFinalized()) props.onHoverCharacter(ch.id);
                  }}
                  onMouseLeave={() => props.onHoverCharacter(null)}
                  onFocus={() => {
                    if (!isFinalized()) props.onHoverCharacter(ch.id);
                  }}
                  onBlur={() => props.onHoverCharacter(null)}
                >
                  <div class="character-avatar" aria-hidden="true">
                    {ch.initial}
                  </div>
                  <div class="character-info">
                    <div class="character-name-row">
                      <span class="character-name">{ch.name}</span>
                      <GenderBadge gender={ch.gender} />
                      <Show when={ch.role === 'victim'}>
                        <span class="role-pill role-pill-victim">Victim</span>
                      </Show>
                      <Show when={isSolvedMurderer()}>
                        <span class="role-pill role-pill-murderer">Murderer</span>
                      </Show>
                      <Show when={roomName()}>
                        {(name) => <span class="room-pill">{name()}</span>}
                      </Show>
                    </div>
                    <p class="character-clue">{getCharacterClueText(ch)}</p>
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
