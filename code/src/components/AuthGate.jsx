import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, backendConfig, isSupabaseConfigured } from '../backend/index.js';
import {
  LogIn, UserPlus, Loader2, ShieldCheck, AlertCircle, MailCheck,
  Eye, EyeOff, FileText, Users,
} from 'lucide-react';

const FIELD_CLASS = 'w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-ink placeholder:text-gray-400 transition focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20';

const BRAND_POINTS = [
  { icon: FileText, title: '280,000 字報告', desc: '零算力內容庫重用為主，AI 僅作備援' },
  { icon: ShieldCheck, title: '證據可追溯', desc: '每筆證據寫入稽核帳本，留存指紋與時間' },
  { icon: Users, title: '團隊與權限', desc: '組織成員角色由 Supabase RLS 強制把關' },
];

// 全站登入閘門：未登入時顯示 Supabase Email 帳號的登入／註冊畫面。
// 開啟 VITE_ALLOW_ANONYMOUS=true 時可略過（由資料層匿名登入）。
export default function AuthGate({ children }) {
  const navigate = useNavigate();
  const configured = isSupabaseConfigured();
  const bypass = backendConfig.allowAnonymous;
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(auth.getCurrentUser());
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [recovery, setRecovery] = useState(() => auth.isRecoveryPending());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (bypass) return undefined;
    if (!configured) { setReady(true); return undefined; }
    // 未登入就開啟邀請連結時，先把邀請碼暫存，登入後導回團隊頁。
    try {
      const m = window.location.hash.match(/[?&]join=([^&]+)/);
      if (m) sessionStorage.setItem('pendingTeamJoin', decodeURIComponent(m[1]));
    } catch (e) { /* 忽略無法解析的網址 */ }
    const unsub = auth.onAuthChange((u) => {
      setUser(u);
      setRecovery(auth.isRecoveryPending());
    });
    auth.ready().then(() => {
      setRecovery(auth.isRecoveryPending());
      setReady(true);
    });
    return unsub;
  }, [bypass, configured]);

  const goAfterSignIn = () => {
    let pending = '';
    try { pending = sessionStorage.getItem('pendingTeamJoin') || ''; } catch (e) { /* ignore */ }
    if (pending) navigate(`/team?join=${encodeURIComponent(pending)}`);
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setInfo('');
    try {
      await auth.signIn({ email, password });
      goAfterSignIn();
    } catch (err) {
      setError(err.message || '登入失敗，請稍後再試。');
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError(''); setInfo('');
    if (password.length < 6) { setError('密碼至少需要 6 個字元。'); return; }
    if (password !== confirmPassword) { setError('兩次輸入的密碼不一致。'); return; }
    setBusy(true);
    try {
      const result = await auth.signUp({ email, password, displayName });
      if (result?.needsEmailConfirm) {
        setInfo(`已寄出確認信到 ${email.trim()}，請到信箱點擊確認連結，完成後回到平台登入。`);
        setMode('signin');
        setPassword('');
        setConfirmPassword('');
      } else {
        goAfterSignIn();
      }
    } catch (err) {
      setError(err.message || '註冊失敗，請稍後再試。');
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim()) { setError('請先輸入 Email。'); return; }
    setBusy(true); setError(''); setInfo('');
    try {
      await auth.resetPassword({ email });
      setInfo(`若此 Email 已註冊，系統已寄出重設密碼信到 ${email.trim()}。請點擊信中的連結設定新密碼（連結有時效），完成後再登入。`);
      setMode('signin');
    } catch (err) {
      setError(err.message || '寄送重設密碼信失敗，請稍後再試。');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError(''); setInfo('');
    if (newPassword.length < 6) { setError('新密碼至少需要 6 個字元。'); return; }
    if (newPassword !== confirmNewPassword) { setError('兩次輸入的新密碼不一致。'); return; }
    setBusy(true);
    try {
      await auth.updatePassword({ newPassword });
      setNewPassword('');
      setConfirmNewPassword('');
      setRecovery(false);
    } catch (err) {
      setError(err.message || '更新密碼失敗，請重新申請重設密碼。');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next) => {
    setMode(next); setError(''); setInfo('');
  };

  if (bypass) return children;

  if (!configured) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-primary via-[#064b78] to-secondary p-5">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-primary">ESG GO</h1>
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 text-left" role="alert">
            <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
            <span>後端尚未設定：缺少 Supabase URL 或 publishable key，請確認網站設定。</span>
          </div>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary via-[#064b78] to-secondary text-white" aria-label="載入中" role="status">
        <Loader2 size={28} className="animate-spin text-gold" />
        <p className="text-xs text-white/75">正在檢查登入狀態…</p>
      </div>
    );
  }

  if (user && !recovery) return children;

  const isSignUp = mode === 'signup';
  const isForgot = !recovery && mode === 'forgot';
  const isRecovery = recovery;
  const formMode = isRecovery ? 'recovery' : (isForgot ? 'forgot' : (isSignUp ? 'signup' : 'signin'));
  const heading = isRecovery ? '設定新密碼' : (isForgot ? '忘記密碼' : (isSignUp ? '建立新帳號' : '歡迎回來'));
  const subtitle = isRecovery
    ? '請輸入新密碼，完成後即可登入平台。'
    : (isForgot ? '輸入你的 Email，我們會寄出重設密碼連結。' : (isSignUp ? '填寫 Email 與密碼，建立你的 Supabase 帳號。' : '請輸入 Email 與密碼登入平台。'));

  return (
    <div className="min-h-dvh overflow-y-auto flex justify-center md:items-center bg-gradient-to-br from-primary via-[#064b78] to-secondary md:p-6 lg:p-8">
      <div className="w-full max-w-md md:max-w-2xl lg:max-w-5xl min-h-dvh md:min-h-0 md:my-2 flex flex-col lg:grid lg:grid-cols-[1.05fr_minmax(0,0.95fr)] md:rounded-3xl overflow-hidden shadow-2xl bg-white">

        {/* 品牌面板：行動版精簡、桌機版完整 */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary via-[#064b78] to-secondary px-6 py-7 md:px-10 md:py-9 lg:px-12 lg:py-12 text-white">
          <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-gold/15 blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-gold">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
              5T 數據信託 · Supabase 帳號
            </span>
            <h1 className="font-display text-3xl md:text-4xl font-bold mt-4 leading-tight">ESG GO</h1>
            <p className="mt-2 text-sm text-white/80">永續治理平台 · 使用 Supabase 帳號</p>
            <p className="hidden md:block mt-4 text-sm text-white/75 leading-relaxed max-w-md">
              以內容庫重用為核心撰寫永續報告，證據寫入稽核帳本，團隊權限由資料庫把關。
            </p>
            <ul className="hidden lg:grid gap-3 mt-8">
              {BRAND_POINTS.map(({ icon: Icon, title, desc }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center flex-shrink-0">
                    <Icon size={17} className="text-gold" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="block text-xs text-white/70 mt-0.5">{desc}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 表單面板 */}
        <section className="flex-1 px-6 py-7 md:px-10 md:py-9 lg:px-10 lg:py-10 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto">
            <h2 className="font-display text-xl font-bold text-gray-800">
              {heading}
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              {subtitle}
            </p>

            {!isRecovery && !isForgot && (
            <div className="mt-4 grid grid-cols-2 gap-1 bg-gray-100 rounded-xl p-1" role="tablist" aria-label="登入或建立帳號">
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                onClick={() => switchMode('signin')}
                className={`py-2.5 rounded-lg text-sm font-semibold transition min-h-[44px] ${!isSignUp ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                登入
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                onClick={() => switchMode('signup')}
                className={`py-2.5 rounded-lg text-sm font-semibold transition min-h-[44px] ${isSignUp ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                建立帳號
              </button>
            </div>
            )}

            <form
              onSubmit={isRecovery ? handleUpdatePassword : (isForgot ? handleForgot : (isSignUp ? handleSignUp : handleSignIn))}
              className="mt-4 space-y-3"
              noValidate={false}
            >
              {isSignUp && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-gray-600 mb-1">顯示名稱（選填）</label>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="例如：王小明"
                    autoComplete="name"
                    maxLength={60}
                    className={FIELD_CLASS}
                  />
                </div>
              )}
              {!isRecovery && (
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-gray-600 mb-1">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="email"
                  required
                  aria-invalid={Boolean(error)}
                  className={FIELD_CLASS}
                />
              </div>
              )}
              {!isRecovery && !isForgot && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-gray-600 mb-1">密碼</label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSignUp ? '至少 6 個字元' : '請輸入密碼'}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    required
                    aria-invalid={Boolean(error)}
                    className={`${FIELD_CLASS} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-50 transition"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {!isSignUp && (
                  <div className="mt-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-secondary hover:underline inline-block py-1 px-1"
                    >
                      忘記密碼？
                    </button>
                  </div>
                )}
              </div>
              )}
              {isRecovery && (
                <>
                  <div>
                    <label htmlFor="auth-new-password" className="block text-xs font-medium text-gray-600 mb-1">新密碼</label>
                    <div className="relative">
                      <input
                        id="auth-new-password"
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="至少 6 個字元"
                        autoComplete="new-password"
                        required
                        aria-invalid={Boolean(error)}
                        className={`${FIELD_CLASS} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                        aria-pressed={showPassword}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-50 transition"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-confirm-new" className="block text-xs font-medium text-gray-600 mb-1">確認新密碼</label>
                    <input
                      id="auth-confirm-new"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="再輸入一次新密碼"
                      autoComplete="new-password"
                      required
                      aria-invalid={Boolean(error)}
                      className={FIELD_CLASS}
                    />
                  </div>
                </>
              )}
              {isSignUp && (
                <div>
                  <label htmlFor="auth-confirm" className="block text-xs font-medium text-gray-600 mb-1">確認密碼</label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再輸入一次密碼"
                    autoComplete="new-password"
                    required
                    aria-invalid={Boolean(error)}
                    className={FIELD_CLASS}
                  />
                </div>
              )}

              <div aria-live="polite" className="space-y-2">
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700" role="alert">
                    <AlertCircle size={15} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}
                {info && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800" role="status">
                    <MailCheck size={15} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <span>{info}</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={busy || (isRecovery ? (!newPassword || !confirmNewPassword) : (isForgot ? !email : (!email || !password || (isSignUp && !confirmPassword))))}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
              >
                {busy ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : (isSignUp ? <UserPlus size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />)}
                {busy
                  ? (formMode === 'recovery' ? '更新密碼中…' : (isForgot ? '寄送中…' : (isSignUp ? '建立帳號中…' : '登入中…')))
                  : (formMode === 'recovery' ? '更新密碼並登入' : (isForgot ? '寄送重設密碼信' : (isSignUp ? '建立帳號' : '登入')))}
              </button>
            </form>

            {(isForgot || isRecovery) && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => { setRecovery(false); switchMode('signin'); setNewPassword(''); setConfirmNewPassword(''); }}
                  className="text-xs font-medium text-gray-500 hover:text-primary hover:underline inline-block py-2 px-3"
                >
                  返回登入
                </button>
              </div>
            )}

            <p className="mt-4 text-[11px] text-gray-400 flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck size={14} className="mt-0.5 flex-shrink-0 text-secondary" aria-hidden="true" />
              帳號由 Supabase 管理；登入後才能存取報告、證據與團隊資料，權限由資料庫 RLS 強制。
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
