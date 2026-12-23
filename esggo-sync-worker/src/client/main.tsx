import { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './ErrorBoundary';
import { OmniCitadelApp } from './OmniCitadelApp';

const LazySyncWorkbench = lazy(() =>
  import('./SyncWorkbench').then((m) => ({ default: m.SyncWorkbench }))
);

type AppMode = 'rpg' | 'workbench';
const MODE_KEY = 'omnikey_app_mode_v1';

function getInitialMode(): AppMode {
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('mode');
    if (param === 'workbench' || param === 'sync') return 'workbench';
    if (param === 'rpg') return 'rpg';
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === 'workbench') return 'workbench';
  } catch {
    // ignore
  }
  return 'rpg';
}

function AppRoot() {
  const [mode, setMode] = useState<AppMode>(getInitialMode);

  const switchMode = (next: AppMode) => {
    setMode(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {
      // ignore
    }
  };

  if (mode === 'workbench') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-950 text-[#ebd49a] flex items-center justify-center text-sm tracking-wider">
            ⚙ 正在載入工程同步工作台…
          </div>
        }
      >
        <LazySyncWorkbench onOpenRpg={() => switchMode('rpg')} />
      </Suspense>
    );
  }

  return <OmniCitadelApp onSwitchToWorkbench={() => switchMode('workbench')} />;
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <ErrorBoundary>
      <AppRoot />
    </ErrorBoundary>
  );
}