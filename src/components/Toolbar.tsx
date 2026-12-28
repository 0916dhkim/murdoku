import type { ToolMode } from '../ui/presentation';

interface ToolbarProps {
  toolMode: ToolMode;
  canUndo: boolean;
  canReset: boolean;
  canSubmit: boolean;
  isSolved: boolean;
  finalizedCount: number;
  totalCount: number;
  onSelectMode: (mode: ToolMode) => void;
  onUndo: () => void;
  onRequestReset: () => void;
  onSubmit: () => void;
}

function ToolIcon(props: { mode: ToolMode }) {
  if (props.mode === 'add') {
    return (
      <svg
        class="tool-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        <path d="m15 5 4 4" />
      </svg>
    );
  }

  if (props.mode === 'cross-out') {
    return (
      <svg
        class="tool-icon tool-icon-x"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    );
  }

  return (
    <svg
      class="tool-icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
      <path d="M22 21H7" />
      <path d="m5 11 9 9" />
    </svg>
  );
}

const MODES: { id: ToolMode; label: string; shortcut: string; hint: string }[] = [
  { id: 'add', label: 'Add', shortcut: 'A', hint: 'Add — Tap square to note, hold to finalize' },
  {
    id: 'cross-out',
    label: 'Mark ×',
    shortcut: 'X',
    hint: 'Mark × — Cross out squares (or right-click)',
  },
  { id: 'erase', label: 'Erase', shortcut: 'E', hint: 'Erase — Clear squares' },
];

export function Toolbar(props: ToolbarProps) {
  return (
    <div class="toolbar">
      <div class="toolbar-modes" role="group" aria-label="Board tools">
        {MODES.map((mode) => (
          <button
            type="button"
            class="tool-btn"
            classList={{ 'is-active': props.toolMode === mode.id }}
            title={`${mode.hint} (${mode.shortcut})`}
            aria-label={`${mode.label} (${mode.shortcut})`}
            aria-pressed={props.toolMode === mode.id}
            onClick={() => props.onSelectMode(mode.id)}
          >
            <ToolIcon mode={mode.id} />
            <kbd class="tool-kbd">{mode.shortcut}</kbd>
          </button>
        ))}
      </div>

      <div class="toolbar-actions">
        <span class="finalized-counter" aria-live="polite">
          <strong>{props.finalizedCount}</strong>/{props.totalCount} finalized
        </span>
        <button
          type="button"
          class="action-btn"
          disabled={!props.canUndo}
          onClick={props.onUndo}
          title="Undo (Ctrl/Cmd+Z)"
        >
          Undo
        </button>
        <button
          type="button"
          class="action-btn action-btn-muted"
          disabled={!props.canReset}
          onClick={props.onRequestReset}
          title="Reset the entire board"
        >
          Reset
        </button>
        <button
          type="button"
          class="action-btn action-btn-primary"
          disabled={!props.canSubmit || props.isSolved}
          onClick={props.onSubmit}
          title={
            props.canSubmit
              ? 'Submit your finalized board'
              : `Finalize all ${props.totalCount} characters to submit`
          }
        >
          Submit
        </button>
      </div>
    </div>
  );
}
