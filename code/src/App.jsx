import React, { lazy, Suspense, Component } from 'react';
import { HashRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { Home, FileCheck, Wand2, MessageCircle, User, ShieldCheck, Rocket, TrendingUp, Settings, Users } from 'lucide-react';
import { ToastProvider } from './components/Toast';
import BottomNav from './components/BottomNav';
import AuthGate from './components/AuthGate';
import NotificationBridge from './components/NotificationBridge';
import { FIVE_T } from './core/fiveT';

// 路由層程式碼分割：全部頁面按需載入，首屏只下外殼與必要程式碼。
const HomePage = lazy(() => import('./pages/HomePage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const AIChatPage = lazy(() => import('./pages/AIChatPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ReportEditorPage = lazy(() => import('./pages/ReportEditorPage'));
const DataWizardPage = lazy(() => import('./pages/DataWizardPage'));
const TrustCenterPage = lazy(() => import('./pages/TrustCenterPage'));
const ReadinessPage = lazy(() => import('./pages/ReadinessPage'));
const GrowthPage = lazy(() => import('./pages/GrowthPage'));
const TeamPage = lazy(() => import('./pages/TeamPage'));
const OAuthConsentPage = lazy(() => import('./pages/OAuthConsentPage'));
const OAuthCallbackPage = lazy(() => import('./pages/OAuthCallbackPage'));

// Supabase OAuth Server 的授權路徑（Site URL + /oauth/consent），走一般 path 而非 hash。
const isOAuthConsentPath = () => /^\/oauth\/consent\/?$/.test(window.location.pathname);
const isOAuthCallbackPath = () => /^\/auth\/callback\/?$/.test(window.location.pathname);

const NAV = [
  { path: '/', icon: Home, label: '首頁' },
  { path: '/reports', icon: FileCheck, label: '報告' },
  { path: '/wizard', icon: Wand2, label: '資料精靈' },
  { path: '/trust', icon: ShieldCheck, label: '信任中心' },
  { path: '/readiness', icon: Rocket, label: '揭露就緒' },
  { path: '/growth', icon: TrendingUp, label: '成長' },
  { path: '/ai-chat', icon: MessageCircle, label: 'AI 對話' },
  { path: '/profile', icon: User, label: '我的' },
  { path: '/team', icon: Users, label: '團隊' },
  { path: '/settings', icon: Settings, label: '設定' },
];

class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) {
    try {
      const endpoint = (import.meta.env?.VITE_ERROR_REPORT_URL || '').trim();
      if (endpoint) {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: String(error?.message ?? error), stack: error?.stack, componentStack: info?.componentStack }),
        }).catch(() => {});
      }
    } catch (e) {}
    console.error('ErrorBoundary caught', error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="glass m-4 p-6" role="alert">
        <h2 className="font-bold text-lg">頁面載入失敗</h2>
        <p className="text-sm opacity-70 mt-1">{String(this.state.error?.message ?? this.state.error)}</p>
        <button className="mt-4 px-4 py-2 rounded-xl bg-emerald text-white" onClick={() => location.reload()}>重新載入</button>
      </div>
    );
  }
}

function PageLoader() {
  return <div className="h-full flex items-center justify-center" aria-label="載入中">
    <div className="w-10 h-10 border-4 border-emerald/30 border-t-emerald rounded-full animate-spin" />
  </div>;
}

// RWD 外殼：一頁原則。手機＝底欄導覽；平板/桌機（lg+）＝左側欄 + 頂欄，內容置中限寬。
export default function App() {
  return (
    <ToastProvider>
      <NotificationBridge />
      <HashRouter>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:px-4 focus:py-2">跳至主要內容</a>
        <AuthGate>
        {isOAuthConsentPath() ? (
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <OAuthConsentPage />
            </Suspense>
          </ErrorBoundary>
        ) : isOAuthCallbackPath() ? (
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <OAuthCallbackPage />
            </Suspense>
          </ErrorBoundary>
        ) : (
        <div className="h-dvh flex">
          <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-1 p-4 glass !rounded-none border-r" aria-label="主導覽">
            <div className="px-2 py-3">
              <p className="font-display text-2xl font-bold text-primary">ESG GO</p>
              <p className="text-xs opacity-60">永續治理平台 · OmniAgent 萬能代理</p>
            </div>
            {NAV.map(({ path, icon: Icon, label }) => (
              <NavLink key={path} to={path} end={path === '/'}
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${isActive ? 'bg-emerald text-white font-bold shadow' : 'hover:bg-white/70'}`}>
                <Icon size={18} aria-hidden />{label}
              </NavLink>
            ))}
            <div className="mt-auto px-2 pt-4 border-t border-black/5">
              <p className="text-[11px] font-bold tracking-wide opacity-50">5T 數據信託</p>
              <ul className="mt-1 space-y-0.5 text-xs opacity-70">
                {FIVE_T.map(t => <li key={t.key}>{t.zh} {t.en} · {t.label}</li>)}
              </ul>
            </div>
          </aside>

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="lg:hidden glass !rounded-none px-4 py-3 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-primary">ESG GO</span>
              <span className="text-xs opacity-60">永續治理 · 萬能代理</span>
            </header>
            <main id="main" className="flex-1 min-h-0 overflow-hidden">
              <div className="h-full mx-auto w-full max-w-6xl">
                <ErrorBoundary>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/reports" element={<ReportsPage />} />
                      <Route path="/ai-chat" element={<AIChatPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="/team" element={<TeamPage />} />
                      <Route path="/report/:reportId" element={<ReportEditorPage />} />
                      <Route path="/wizard" element={<DataWizardPage />} />
                      <Route path="/trust" element={<TrustCenterPage />} />
                      <Route path="/readiness" element={<ReadinessPage />} />
                      <Route path="/growth" element={<GrowthPage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              </div>
            </main>
            <div className="lg:hidden"><BottomNav /></div>
          </div>
        </div>
        )}
        </AuthGate>
      </HashRouter>
    </ToastProvider>
  );
}
