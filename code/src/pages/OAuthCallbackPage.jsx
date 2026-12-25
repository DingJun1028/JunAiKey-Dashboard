import React, { useState, useEffect } from 'react';

const CODE_VERIFIER = 'psearHIoqhJBnb5r5nKVE2MthmVl4Su3dDCYlouG07fKCPOOJUm1auyPaWywBxkYLf7_D0_QDfFiZr7ubJ_Ddw';
const REDIRECT_URI = 'https://omnioa-esg-l0oyka.freebuff.site/auth/callback';

// OAuth 授權完成後的回呼頁：透過 Worker 代理端點交換 token（client secret 留在 Site secrets）。
export default function OAuthCallbackPage() {
  // Supabase 可能將授權碼放在 query 或 hash fragment，兩者都解析。
  const searchParams = new URLSearchParams(window.location.search || '');
  const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
  const getParam = (key) => searchParams.get(key) || hashParams.get(key) || '';
  const code = getParam('code');
  const state = getParam('state');
  const error = getParam('error');
  const errorDescription = getParam('error_description');

  const [status, setStatus] = useState(code ? 'exchanging' : 'idle');
  const [tokenData, setTokenData] = useState(null);
  const [exchangeError, setExchangeError] = useState('');
  const [userInfo, setUserInfo] = useState(null);
  const [userInfoError, setUserInfoError] = useState('');

  const copy = async (value) => {
    try { await navigator.clipboard.writeText(value); } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    if (error || !code) return;
    let cancelled = false;
    (async () => {
      setStatus('exchanging');
      setExchangeError('');
      try {
        const res = await fetch('/api/oauth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, code_verifier: CODE_VERIFIER, redirect_uri: REDIRECT_URI }),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setExchangeError(data?.error_description || data?.error || `HTTP ${res.status}`);
          setStatus('error');
          return;
        }
        setTokenData(data);
        setStatus('success');
      } catch (e) {
        if (cancelled) return;
        setExchangeError(String(e?.message || e));
        setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [code, error]);

  const fetchUserInfo = async () => {
    if (!tokenData?.access_token) return;
    setUserInfoError('');
    try {
      const res = await fetch('/api/oauth/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUserInfoError(data?.error_description || data?.error || `HTTP ${res.status}`);
        return;
      }
      setUserInfo(data);
    } catch (e) {
      setUserInfoError(String(e?.message || e));
    }
  };

  if (error) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl shadow p-6">
          <h1 className="text-xl font-bold text-red-600">OAuth 授權失敗</h1>
          <p className="mt-2 text-sm text-gray-700">{error}</p>
          {errorDescription && <p className="mt-1 text-xs text-gray-500">{errorDescription}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow p-6 space-y-4">
        <h1 className="text-xl font-bold text-gray-800">OAuth 回呼</h1>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">code</label>
          <div className="flex gap-2">
            <input readOnly value={code} className="flex-1 rounded-xl border border-black/10 px-3 py-2 text-xs font-mono" />
            <button type="button" onClick={() => copy(code)} className="px-3 py-2 rounded-xl bg-gray-100 text-sm">複製</button>
          </div>
        </div>

        {state && (
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">state</label>
            <input readOnly value={state} className="w-full rounded-xl border border-black/10 px-3 py-2 text-xs font-mono" />
          </div>
        )}

        {status === 'exchanging' && (
          <p className="text-sm text-gray-600">正在透過 Worker 交換 token…</p>
        )}

        {status === 'error' && (
          <div className="space-y-2">
            <p className="text-sm text-red-600">Token 交換失敗：{exchangeError}</p>
            <p className="text-xs text-gray-500">可改在本機用 client secret 手動交換（不要把 secret 貼到對話）。</p>
          </div>
        )}

        {status === 'success' && tokenData && (
          <div className="space-y-3">
            <p className="text-sm text-emerald-700 font-medium">Token 交換成功</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><span className="text-gray-500">token_type</span><p className="font-mono">{tokenData.token_type || '—'}</p></div>
              <div><span className="text-gray-500">expires_in</span><p className="font-mono">{tokenData.expires_in ?? '—'}</p></div>
              <div className="col-span-2"><span className="text-gray-500">scope</span><p className="font-mono break-all">{tokenData.scope || '—'}</p></div>
            </div>
            {tokenData.access_token && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">access_token</label>
                <div className="flex gap-2">
                  <input readOnly value={tokenData.access_token} className="flex-1 rounded-xl border border-black/10 px-3 py-2 text-xs font-mono" />
                  <button type="button" onClick={() => copy(tokenData.access_token)} className="px-3 py-2 rounded-xl bg-gray-100 text-sm">複製</button>
                </div>
              </div>
            )}
            <button type="button" onClick={fetchUserInfo} className="px-3 py-2 rounded-xl bg-gray-100 text-sm">取得 userinfo</button>
            {userInfoError && <p className="text-xs text-red-600">{userInfoError}</p>}
            {userInfo && (
              <pre className="bg-gray-50 rounded-xl p-3 overflow-x-auto text-[11px]">{JSON.stringify(userInfo, null, 2)}</pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
