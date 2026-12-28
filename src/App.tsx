import { Show, createMemo, createSignal, onCleanup } from 'solid-js';
import { ALL_CASES, getCaseById } from './game/cases';
import { CasePickerPage } from './components/CasePickerPage';
import { CasePage } from './components/CasePage';

const SOLVED_STORAGE_KEY = 'murdoku.solvedCases.v1';

function readCaseIdFromPath(): string | null {
  const match = window.location.pathname.match(/^\/case\/([^/]+)\/?$/);
  if (!match) return null;
  const id = decodeURIComponent(match[1]);
  return getCaseById(id) ? id : null;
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

  const navigateToCase = (caseId: string) => {
    const url = `/case/${encodeURIComponent(caseId)}`;
    if (window.location.pathname !== url) {
      window.history.pushState(null, '', url);
    }
    setActiveCaseId(caseId);
    window.scrollTo({ top: 0 });
  };

  const navigateHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    setActiveCaseId(null);
    window.scrollTo({ top: 0 });
  };

  const markSolved = (caseId: string) => {
    setSolvedIds((prev) => {
      if (prev.has(caseId)) return prev;
      const next = new Set(prev);
      next.add(caseId);
      saveSolvedIds(next);
      return next;
    });
  };

  const activeCase = createMemo(() => {
    const id = activeCaseId();
    return id ? getCaseById(id) ?? null : null;
  });

  const nextCaseId = createMemo(() => {
    const current = activeCase();
    if (!current) return null;
    const idx = ALL_CASES.findIndex((c) => c.id === current.id);
    if (idx < 0 || idx + 1 >= ALL_CASES.length) return null;
    return ALL_CASES[idx + 1].id;
  });

  return (
    <Show
      when={activeCase()}
      keyed
      fallback={
        <CasePickerPage
          cases={ALL_CASES}
          solvedIds={solvedIds()}
          onSelectCase={navigateToCase}
        />
      }
    >
      {(caseDef) => (
        <CasePage
          caseDef={caseDef}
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
