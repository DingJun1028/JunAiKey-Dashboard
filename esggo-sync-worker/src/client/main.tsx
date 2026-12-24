import { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './ErrorBoundary';
import { installGlobalErrorListeners } from './errorLogger';
import { OmniCitadelApp } from './OmniCitadelApp';

installGlobalErrorListeners();

// 防禦性 DOM 保護（React #11538 / iOS Safari & Edge 自動翻譯與 Suspense 切換防護）
// 避免瀏覽器或外部擴充改動文字節點後，React 執行 removeChild / insertBefore 拋出 NotFoundError
if (typeof Node === 'function' && Node.prototype && !(Node.prototype as unknown as { __omniDomGuarded?: boolean }).__omniDomGuarded) {
  (Node.prototype as unknown as { __omniDomGuarded?: boolean }).__omniDomGuarded = true;
  const origRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (!child || child.parentNode !== this) {
      return child;
    }
    try {
      return origRemoveChild.call(this, child) as T;
    } catch {
      return child;
    }
  };

  const origInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      try {
        return this.appendChild(newNode) as T;
      } catch {
        return newNode;
      }
    }
    try {
      return origInsertBefore.call(this, newNode, referenceNode) as T;
    } catch {
      return newNode;
    }
  };
}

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

  return (
    <div className="omni-app-shell min-h-screen" translate="no">
      {mode === 'workbench' ? (
        <div key="mode-workbench">
          <Suspense
            fallback={
              <div className="min-h-screen bg-slate-950 text-[#ebd49a] flex items-center justify-center text-sm tracking-wider">
                ⚙ 正在載入 JunAiKey 個人工作生產台…
              </div>
            }
          >
            <LazySyncWorkbench onOpenRpg={() => switchMode('rpg')} />
          </Suspense>
        </div>
      ) : (
        <div key="mode-rpg">
          <OmniCitadelApp onSwitchToWorkbench={() => switchMode('workbench')} />
        </div>
      )}
    </div>
  );
}

const container = document.getElementById('root');
if (container) {
  container.textContent = '';
  const root = createRoot(container);
  root.render(
    <ErrorBoundary>
      <AppRoot />
    </ErrorBoundary>
  );
}

// Web App (PWA) Service Worker & 安裝提示事件註冊
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // ignore registration failures in non-HTTPS/file preview environments
    });
  });
}