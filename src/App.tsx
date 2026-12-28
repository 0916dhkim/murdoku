import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import { ALL_PUZZLES, getPuzzleById } from './game/puzzles';
import { CasePickerPage } from './components/CasePickerPage';
import { PuzzlePage } from './components/PuzzlePage';

const SOLVED_STORAGE_KEY = 'murdoku.solvedCases.v1';

function readCaseIdFromPath(): string | null {
  const match = window.location.pathname.match(/^\/case\/([^/]+)\/?$/);
  if (!match) return null;
  const id = decodeURIComponent(match[1]);
  return getPuzzleById(id) ? id : null;
}

function loadSolvedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SOLVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveSolvedIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const [activeCaseId, setActiveCaseId] = createSignal<string | null>(readCaseIdFromPath());
  const [solvedIds, setSolvedIds] = createSignal<Set<string>>(loadSolvedIds());

  const handlePopState = () => {
    setActiveCaseId(readCaseIdFromPath());
  };
  window.addEventListener('popstate', handlePopState);
  onCleanup(() => window.removeEventListener('popstate', handlePopState));

  const navigateToCase = (puzzleId: string) => {
    const url = `/case/${encodeURIComponent(puzzleId)}`;
    if (window.location.pathname !== url) {
      window.history.pushState(null, '', url);
    }
    setActiveCaseId(puzzleId);
    window.scrollTo({ top: 0 });
  };

  const navigateHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    setActiveCaseId(null);
    window.scrollTo({ top: 0 });
  };

  const markSolved = (puzzleId: string) => {
    setSolvedIds((prev) => {
      if (prev.has(puzzleId)) return prev;
      const next = new Set(prev);
      next.add(puzzleId);
      saveSolvedIds(next);
      return next;
    });
  };

  const activePuzzle = createMemo(() => {
    const id = activeCaseId();
    return id ? getPuzzleById(id) ?? null : null;
  });

  const nextCaseId = createMemo(() => {
    const current = activePuzzle();
    if (!current) return null;
    const idx = ALL_PUZZLES.findIndex((p) => p.id === current.id);
    if (idx < 0 || idx + 1 >= ALL_PUZZLES.length) return null;
    return ALL_PUZZLES[idx + 1].id;
  });

  return (
    <Show
      when={activePuzzle()}
      keyed
      fallback={
        <CasePickerPage
          puzzles={ALL_PUZZLES}
          solvedIds={solvedIds()}
          onSelectCase={navigateToCase}
        />
      }
    >
      {(puzzle) => (
        <PuzzlePage
          puzzle={puzzle}
          onBack={navigateHome}
          onSolved={markSolved}
          onNextCase={
            nextCaseId() ? () => navigateToCase(nextCaseId()!) : undefined
          }
        />
      )}
    </Show>
  );
}
