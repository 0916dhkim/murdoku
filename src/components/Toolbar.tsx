import type { ToolMode } from '../ui/presentation';

interface ToolbarProps {
  toolMode: ToolMode;
  canUndo: boolean;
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
  { id: 'guest', label: 'Guest', shortcut: 'G', hint: 'Tap to note · Hold to finalize guest' },
  { id: 'eliminate', label: 'Mark ×', shortcut: 'X', hint: 'Mark impossible squares (or right-click)' },
  { id: 'erase', label: 'Erase', shortcut: 'E', hint: 'Clear squares' },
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
          onClick={props.onUndo}
          title="Undo (Ctrl/Cmd+Z)"
        >
          Undo
        </button>
        <button
          type="button"
          class="action-btn action-btn-muted"
          onClick={props.onReset}
          title="Clear the entire board"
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
              : `Finalize all ${props.totalCount} guests to submit`
          }
        >
          Submit
        </button>
      </div>
    </div>
  );
}
