import { Show, createEffect, createSignal } from 'solid-js';
import type { ToolMode } from '../ui/presentation';

interface ToolbarProps {
  toolMode: ToolMode;
  canUndo: boolean;
  canReset: boolean;
  canSubmit: boolean;
  isSolved: boolean;
  placedCount: number;
  totalCount: number;
  onSelectMode: (mode: ToolMode) => void;
  onUndo: () => void;
  onReset: () => void;
  onSubmit: () => void;
}

const MODES: { id: ToolMode; label: string; shortcut: string; hint: string }[] = [
  { id: 'add', label: 'Add', shortcut: 'A', hint: 'Tap to note · Hold to finalize' },
  { id: 'eliminate', label: 'Mark ×', shortcut: 'X', hint: 'Mark impossible squares (or right-click)' },
  { id: 'erase', label: 'Erase', shortcut: 'E', hint: 'Clear squares' },
];

export function Toolbar(props: ToolbarProps) {
  const [confirmingReset, setConfirmingReset] = createSignal(false);

  createEffect(() => {
    if (!props.canReset) {
      setConfirmingReset(false);
    }
  });

  const handleConfirmReset = () => {
    setConfirmingReset(false);
    props.onReset();
  };

  return (
    <div class="toolbar">
      <div class="toolbar-modes" role="group" aria-label="Board tools">
        {MODES.map((mode) => (
          <button
            type="button"
            class="tool-btn"
            classList={{ 'is-active': props.toolMode === mode.id }}
            title={`${mode.hint} (${mode.shortcut})`}
            aria-pressed={props.toolMode === mode.id}
            onClick={() => props.onSelectMode(mode.id)}
          >
            <span>{mode.label}</span>
            <kbd class="tool-kbd">{mode.shortcut}</kbd>
          </button>
        ))}
      </div>

      <div class="toolbar-actions">
        <span class="placed-counter" aria-live="polite">
          <strong>{props.placedCount}</strong>/{props.totalCount} finalized
        </span>
        <button
          type="button"
          class="action-btn"
          disabled={!props.canUndo}
          onClick={() => {
            setConfirmingReset(false);
            props.onUndo();
          }}
          title="Undo (Ctrl/Cmd+Z)"
        >
          Undo
        </button>

        <Show
          when={confirmingReset()}
          fallback={
            <button
              type="button"
              class="action-btn action-btn-muted"
              disabled={!props.canReset}
              onClick={() => setConfirmingReset(true)}
              title="Clear the entire board"
            >
              Reset
            </button>
          }
        >
          <span class="reset-confirm-group" role="group" aria-label="Confirm board reset">
            <button
              type="button"
              class="action-btn action-btn-danger"
              onClick={handleConfirmReset}
            >
              Confirm Reset
            </button>
            <button
              type="button"
              class="action-btn action-btn-muted"
              onClick={() => setConfirmingReset(false)}
            >
              Cancel
            </button>
          </span>
        </Show>

        <button
          type="button"
          class="action-btn action-btn-primary"
          disabled={!props.canSubmit || props.isSolved}
          onClick={() => {
            setConfirmingReset(false);
            props.onSubmit();
          }}
          title={
            props.canSubmit
              ? 'Submit your finalized board'
              : `Finalize all ${props.totalCount} guests to submit`
          }
        >
          Submit
        </button>
      </div>
    </div>
  );
}
