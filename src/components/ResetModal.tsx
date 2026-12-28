import { onCleanup, onMount } from 'solid-js';

interface ResetModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetModal(props: ResetModalProps) {
  let cancelBtnRef: HTMLButtonElement | undefined;

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      props.onCancel();
    }
  };

  onMount(() => {
    window.addEventListener('keydown', handleKeyDown);
    cancelBtnRef?.focus();
  });

  onCleanup(() => {
    window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <div
      class="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          props.onCancel();
        }
      }}
    >
      <div
        class="modal-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
        aria-describedby="reset-modal-desc"
      >
        <h2 id="reset-modal-title" class="modal-title">
          Reset board?
        </h2>
        <p id="reset-modal-desc" class="modal-desc">
          This will clear all finalized characters, notes, and × marks on the current board.
        </p>
        <div class="modal-actions">
          <button
            ref={cancelBtnRef}
            type="button"
            class="action-btn action-btn-muted"
            onClick={props.onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            class="action-btn action-btn-danger"
            onClick={props.onConfirm}
          >
            Reset Board
          </button>
        </div>
      </div>
    </div>
  );
}
