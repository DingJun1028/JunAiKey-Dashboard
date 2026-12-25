import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { auth, team } from '../backend/index.js';
import {
  Users, Building2, UserPlus, Copy, Trash2, RefreshCw, LogIn, ShieldCheck,
  Loader2, CheckCircle2, AlertTriangle, Link2, Crown, UserRound, Ban,
} from 'lucide-react';

const ROLE_LABELS = { owner: '擁有者', admin: '管理員', member: '成員', viewer: '檢視者' };
const MEMBER_ROLE_OPTIONS = [
  { value: 'admin', label: '管理員' },
  { value: 'member', label: '成員' },
  { value: 'viewer', label: '檢視者' },
];

function formatDate(value) {
  if (!value) return '—';
  try { return new Date(value).toLocaleString('zh-TW', { dateStyle: 'short', timeStyle: 'short' }); }
  catch { return String(value); }
}

function inviteStatus(invite) {
  if (invite.accepted_at) return { key: 'accepted', label: '已接受', cls: 'bg-emerald-50 text-emerald-700' };
  if (invite.expires_at && new Date(invite.expires_at).getTime() < Date.now()) {
    return { key: 'expired', label: '已過期', cls: 'bg-gray-100 text-gray-500' };
  }
  return { key: 'active', label: '有效', cls: 'bg-amber-50 text-amber-700' };
}

export default function TeamPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlJoin = searchParams.get('join') || '';
  const [user, setUser] = useState(auth.getCurrentUser());
  const [joinCode, setJoinCode] = useState(() => urlJoin || sessionStorage.getItem('pendingTeamJoin') || '');
  const [joinInfo, setJoinInfo] = useState(null);
  const [joinBusy, setJoinBusy] = useState(false);

  const [orgs, setOrgs] = useState([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [newOrgName, setNewOrgName] = useState('');
  const [orgBusy, setOrgBusy] = useState(false);
  const [inviteRole, setInviteRole] = useState('member');
  const [inviteDays, setInviteDays] = useState('7');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [createdInvite, setCreatedInvite] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selectedOrg = orgs.find((o) => o.id === selectedId) || null;
  const canManage = Boolean(selectedOrg && (selectedOrg.role === 'owner' || selectedOrg.role === 'admin'));

  useEffect(() => {
    const unsub = auth.onAuthChange(setUser);
    return unsub;
  }, []);

  useEffect(() => {
    if (urlJoin) {
      sessionStorage.setItem('pendingTeamJoin', urlJoin);
      setJoinCode(urlJoin);
    }
  }, [urlJoin]);

  const clearJoin = () => {
    sessionStorage.removeItem('pendingTeamJoin');
    setJoinCode('');
    setJoinInfo(null);
    setSearchParams({}, { replace: true });
  };

  const lookupJoin = useCallback(async () => {
    if (!joinCode || !user) return;
    setJoinInfo({ status: 'loading' });
    try {
      const data = await team.inviteInfo(joinCode);
      setJoinInfo({ status: 'ok', orgName: data.org_name, role: data.role, expiresAt: data.expires_at });
    } catch (e) {
      setJoinInfo({ status: 'error', error: e.message || '邀請碼無效。' });
    }
  }, [joinCode, user]);

  useEffect(() => {
    if (user && joinCode) lookupJoin();
    else if (!joinCode) setJoinInfo(null);
  }, [user, joinCode, lookupJoin]);

  const loadOrgs = useCallback(async (preferId) => {
    if (!user) {
      setOrgs([]);
      setSelectedId('');
      return;
    }
    setOrgsLoading(true);
    try {
      const list = await team.listMyOrgs();
      setOrgs(list);
      setSelectedId((prev) => {
        const target = preferId || prev;
        return list.some((o) => o.id === target) ? target : (list[0]?.id || '');
      });
    } catch (e) {
      setError(e.message || '讀取組織失敗。');
    } finally {
      setOrgsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadOrgs();
    else {
      setOrgs([]);
      setMembers([]);
      setInvites([]);
      setSelectedId('');
    }
  }, [user, loadOrgs]);

  const reloadDetail = useCallback(async (orgId, manage) => {
    if (!orgId) {
      setMembers([]);
      setInvites([]);
      return;
    }
    setDetailLoading(true);
    try {
      const list = await team.listMembers(orgId);
      setMembers(list);
      setInvites(manage ? await team.listInvites(orgId) : []);
    } catch (e) {
      setError(e.message || '讀取組織資料失敗。');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedOrg) reloadDetail(selectedOrg.id, canManage);
    else {
      setMembers([]);
      setInvites([]);
    }
    setCreatedInvite(null);
    setCopied(false);
  }, [selectedId, canManage, selectedOrg, reloadDetail]);

  const acceptJoin = async () => {
    if (!joinCode) return;
    setJoinBusy(true);
    setError('');
    try {
      const data = await team.acceptInvite(joinCode);
      setMessage(`已加入「${data.org_name}」，角色：${ROLE_LABELS[data.role] || data.role}`);
      clearJoin();
      await loadOrgs(data.org_id);
    } catch (e) {
      setJoinInfo({ status: 'error', error: e.message || '接受邀請失敗。' });
    } finally {
      setJoinBusy(false);
    }
  };

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    if (!newOrgName.trim() || orgBusy) return;
    setOrgBusy(true);
    setError('');
    setMessage('');
    try {
      const org = await team.createOrg(newOrgName);
      setNewOrgName('');
      setMessage(`已建立組織「${org.name}」`);
      await loadOrgs(org.id);
    } catch (err) {
      setError(err.message || '建立組織失敗。');
    } finally {
      setOrgBusy(false);
    }
  };

  const handleCreateInvite = async () => {
    if (!selectedOrg || inviteBusy) return;
    setInviteBusy(true);
    setError('');
    setCopied(false);
    try {
      const days = Number(inviteDays);
      const result = await team.createInvite(selectedOrg.id, {
        role: inviteRole,
        expiresInDays: days > 0 ? days : null,
      });
      setCreatedInvite(result);
      setMessage('邀請已建立。邀請連結只顯示這一次，請立即複製。');
      await reloadDetail(selectedOrg.id, canManage);
    } catch (err) {
      setError(err.message || '建立邀請失敗。');
    } finally {
      setInviteBusy(false);
    }
  };

  const copyInvite = async () => {
    if (!createdInvite) return;
    try {
      await navigator.clipboard.writeText(createdInvite.joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('無法自動複製，請手動選取連結複製。');
    }
  };

  const handleRevoke = async (inviteId) => {
    if (!selectedOrg) return;
    if (!window.confirm('撤銷此邀請後，連結將立即失效。要繼續嗎？')) return;
    setBusyKey(`invite:${inviteId}`);
    setError('');
    try {
      await team.revokeInvite(inviteId);
      await reloadDetail(selectedOrg.id, canManage);
    } catch (err) {
      setError(err.message || '撤銷邀請失敗。');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRoleChange = async (member, role) => {
    if (!selectedOrg) return;
    setBusyKey(`role:${member.userId}`);
    setError('');
    try {
      await team.updateMemberRole(selectedOrg.id, member.userId, role);
      setMessage(`已將 ${member.displayName || member.email || '成員'} 設為${ROLE_LABELS[role] || role}`);
      await reloadDetail(selectedOrg.id, canManage);
      await loadOrgs(selectedOrg.id);
    } catch (err) {
      setError(err.message || '更新角色失敗。');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemoveMember = async (member) => {
    if (!selectedOrg) return;
    const label = member.displayName || member.email || '此成員';
    if (!window.confirm(`確定要將 ${label} 移出組織嗎？`)) return;
    setBusyKey(`remove:${member.userId}`);
    setError('');
    try {
      await team.removeMember(selectedOrg.id, member.userId);
      setMessage(`已移除 ${label}`);
      await reloadDetail(selectedOrg.id, canManage);
    } catch (err) {
      setError(err.message || '移除成員失敗。');
    } finally {
      setBusyKey(null);
    }
  };

  const refreshAll = async () => {
    setError('');
    await loadOrgs(selectedId);
    if (selectedOrg) await reloadDetail(selectedOrg.id, canManage);
  };

  return (
    <div className="h-full overflow-y-auto scrollbar-hide pb-[calc(3.5rem+env(safe-area-inset-bottom,0px)+1rem)]">
      <div className="pt-[env(safe-area-inset-top)] bg-white border-b border-gray-100">
        <div className="px-5 md:px-8 pt-4 pb-3 flex items-center gap-3">
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold text-gray-800">團隊與組織</h1>
            <p className="text-xs text-gray-400 mt-0.5">組織、成員與邀請連結（權限由 Supabase RLS 與資料庫觸發器強制）</p>
          </div>
          {user && (
            <button
              onClick={refreshAll}
              disabled={orgsLoading || detailLoading}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 active:bg-gray-200 disabled:opacity-50"
              aria-label="重新整理"
            >
              <RefreshCw size={16} className={orgsLoading || detailLoading ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
      </div>

      <div className="px-5 md:px-8 pt-4 space-y-4">
        {message && (
          <div className="bg-emerald-50 text-emerald-700 rounded-xl px-4 py-3 flex items-start gap-2" role="status">
            <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
            <p className="text-xs font-medium break-all">{message}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 text-red-600 rounded-xl px-4 py-3 flex items-start gap-2" role="alert">
            <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
            <p className="text-xs font-medium break-all">{error}</p>
          </div>
        )}

        {/* 邀請接受 */}
        {joinCode && !user && (
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <UserPlus size={18} className="text-primary" />
              <h2 className="font-bold text-gray-800 text-sm">你收到一則組織邀請</h2>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              請先以 email 登入或建立帳號，完成後回到此頁即可接受邀請。邀請碼已暫存在此分頁。
            </p>
            <button
              onClick={() => navigate('/profile')}
              className="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <LogIn size={16} />前往「我的」登入
            </button>
          </div>
        )}

        {joinCode && user && (
          <div className="card p-4 border border-primary/15">
            <div className="flex items-center gap-2 mb-2">
              <UserPlus size={18} className="text-primary" />
              <h2 className="font-bold text-gray-800 text-sm">組織邀請</h2>
            </div>
            {(!joinInfo || joinInfo.status === 'loading') && (
              <div className="flex items-center gap-2 text-xs text-gray-500 py-2">
                <Loader2 size={14} className="animate-spin" />正在檢查邀請碼…
              </div>
            )}
            {joinInfo?.status === 'ok' && (
              <>
                <p className="text-sm text-gray-700">
                  你受邀加入「<span className="font-bold">{joinInfo.orgName}</span>」，角色為
                  <span className="font-bold"> {ROLE_LABELS[joinInfo.role] || joinInfo.role}</span>。
                </p>
                {joinInfo.expiresAt && (
                  <p className="text-[11px] text-gray-400 mt-1">邀請有效期限：{formatDate(joinInfo.expiresAt)}</p>
                )}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={acceptJoin}
                    disabled={joinBusy}
                    className="flex-1 py-2.5 rounded-xl bg-primary text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {joinBusy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    接受邀請
                  </button>
                  <button onClick={clearJoin} disabled={joinBusy} className="px-4 py-2.5 rounded-xl border border-black/10 text-gray-500 text-sm">
                    清除
                  </button>
                </div>
              </>
            )}
            {joinInfo?.status === 'error' && (
              <>
                <p className="text-sm text-red-600">{joinInfo.error}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={lookupJoin} className="flex-1 py-2.5 rounded-xl border border-black/10 text-sm font-medium text-gray-700">
                    重新檢查
                  </button>
                  <button onClick={clearJoin} className="px-4 py-2.5 rounded-xl bg-gray-100 text-gray-500 text-sm">
                    清除
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {!user ? (
          !joinCode && (
            <div className="card p-5 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
                <Users size={22} className="text-primary" />
              </div>
              <h2 className="mt-3 font-bold text-gray-800">請先登入</h2>
              <p className="text-xs text-gray-500 mt-1">登入後可建立組織、邀請成員，或接受他人的邀請。</p>
              <button
                onClick={() => navigate('/profile')}
                className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <LogIn size={16} />前往「我的」登入
              </button>
            </div>
          )
        ) : (
          <>
            {/* 組織列表 */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">我的組織</p>
              {orgsLoading && !orgs.length ? (
                <div className="bg-white rounded-2xl p-5 flex items-center justify-center gap-2 text-xs text-gray-400">
                  <Loader2 size={15} className="animate-spin" />讀取中…
                </div>
              ) : orgs.length ? (
                <>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                    {orgs.map((org) => (
                      <button
                        key={org.id}
                        onClick={() => setSelectedId(org.id)}
                        className={`flex-shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-full text-sm transition ${
                          org.id === selectedId
                            ? 'bg-primary text-white font-semibold shadow'
                            : 'bg-white text-gray-600 shadow-sm'
                        }`}
                      >
                        <Building2 size={14} />
                        <span className="max-w-[10rem] truncate">{org.name}</span>
                      </button>
                    ))}
                  </div>

                  {selectedOrg && (
                    <div className="mt-3 card overflow-hidden">
                      <div className="p-4 flex items-start gap-3 border-b border-gray-50">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Building2 size={19} className="text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h2 className="font-bold text-gray-800 break-words">{selectedOrg.name}</h2>
                          <p className="text-[11px] text-gray-400 mt-0.5">加入時間：{formatDate(selectedOrg.createdAt)}</p>
                        </div>
                        <span className={`text-[10px] px-2 py-1 rounded-full font-semibold ${
                          selectedOrg.role === 'owner' ? 'bg-amber-50 text-amber-700'
                            : selectedOrg.role === 'admin' ? 'bg-violet-50 text-violet-700'
                              : 'bg-gray-100 text-gray-600'
                        }`}>
                          {ROLE_LABELS[selectedOrg.role] || selectedOrg.role}
                        </span>
                      </div>

                      {/* 成員 */}
                      <div className="p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Users size={15} className="text-primary" />
                          <h3 className="font-semibold text-gray-800 text-sm">成員</h3>
                          <span className="text-[10px] text-gray-400 ml-auto">{members.length} 人</span>
                        </div>
                        {detailLoading && !members.length ? (
                          <div className="flex items-center gap-2 text-xs text-gray-400 py-3">
                            <Loader2 size={14} className="animate-spin" />讀取成員中…
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {members.map((member) => {
                              const isOwner = member.role === 'owner';
                              const isSelf = member.userId === user.id;
                              const editable = canManage && !isOwner && !isSelf;
                              return (
                                <div key={member.userId} className="flex items-center gap-3 bg-gray-50/70 rounded-xl px-3 py-2.5">
                                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                                    {isOwner ? <Crown size={15} className="text-amber-500" /> : <UserRound size={15} className="text-gray-400" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-semibold text-gray-800 truncate">
                                      {member.displayName || member.email || '（尚未設定名稱）'}
                                      {isSelf && <span className="text-gray-400 font-normal">（你）</span>}
                                    </p>
                                    <p className="text-[10px] text-gray-400 truncate">{member.email || member.userId}</p>
                                  </div>
                                  {editable ? (
                                    <>
                                      <select
                                        value={member.role}
                                        disabled={busyKey === `role:${member.userId}`}
                                        onChange={(e) => handleRoleChange(member, e.target.value)}
                                        className="text-[11px] bg-white border border-black/10 rounded-lg px-1.5 py-1 disabled:opacity-50"
                                        aria-label="成員角色"
                                      >
                                        {MEMBER_ROLE_OPTIONS.map((r) => (
                                          <option key={r.value} value={r.value}>{r.label}</option>
                                        ))}
                                      </select>
                                      <button
                                        onClick={() => handleRemoveMember(member)}
                                        disabled={busyKey === `remove:${member.userId}`}
                                        className="w-7 h-7 rounded-lg text-gray-400 hover:text-red-500 flex items-center justify-center disabled:opacity-50"
                                        aria-label="移除成員"
                                      >
                                        {busyKey === `remove:${member.userId}` ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={14} />}
                                      </button>
                                    </>
                                  ) : (
                                    <span className="text-[10px] px-2 py-1 rounded-full bg-white text-gray-500 font-medium flex-shrink-0">
                                      {ROLE_LABELS[member.role] || member.role}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {!canManage && (
                          <p className="text-[11px] text-gray-400 mt-3 flex items-center gap-1.5">
                            <ShieldCheck size={12} />僅組織擁有者或管理員可管理成員與邀請。
                          </p>
                        )}
                      </div>

                      {/* 邀請管理 */}
                      {canManage && (
                        <div className="p-4 border-t border-gray-50">
                          <div className="flex items-center gap-2 mb-3">
                            <Link2 size={15} className="text-primary" />
                            <h3 className="font-semibold text-gray-800 text-sm">邀請連結</h3>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <select
                              value={inviteRole}
                              onChange={(e) => setInviteRole(e.target.value)}
                              className="text-xs bg-gray-50 border border-black/10 rounded-xl px-2.5 py-2"
                              aria-label="邀請角色"
                            >
                              {MEMBER_ROLE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                              ))}
                            </select>
                            <select
                              value={inviteDays}
                              onChange={(e) => setInviteDays(e.target.value)}
                              className="text-xs bg-gray-50 border border-black/10 rounded-xl px-2.5 py-2"
                              aria-label="有效天數"
                            >
                              <option value="1">1 天內有效</option>
                              <option value="7">7 天內有效</option>
                              <option value="30">30 天內有效</option>
                              <option value="0">不設期限</option>
                            </select>
                            <button
                              onClick={handleCreateInvite}
                              disabled={inviteBusy}
                              className="ml-auto px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
                            >
                              {inviteBusy ? <Loader2 size={13} className="animate-spin" /> : <UserPlus size={13} />}
                              建立邀請
                            </button>
                          </div>

                          {createdInvite && (
                            <div className="mt-3 bg-primary/5 border border-primary/15 rounded-xl p-3">
                              <p className="text-[11px] font-semibold text-primary mb-1.5">
                                新邀請連結（角色：{ROLE_LABELS[createdInvite.role] || createdInvite.role}）— 只顯示一次
                              </p>
                              <div className="flex gap-2">
                                <input
                                  readOnly
                                  value={createdInvite.joinUrl}
                                  onFocus={(e) => e.target.select()}
                                  className="flex-1 min-w-0 bg-white rounded-lg px-2.5 py-2 text-[11px] text-gray-700 border border-black/5"
                                  aria-label="邀請連結"
                                />
                                <button
                                  onClick={copyInvite}
                                  className="px-3 py-2 rounded-lg bg-primary text-white text-[11px] font-semibold flex items-center gap-1 flex-shrink-0"
                                >
                                  {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
                                  {copied ? '已複製' : '複製'}
                                </button>
                              </div>
                              {createdInvite.expiresAt && (
                                <p className="text-[10px] text-gray-400 mt-1.5">有效期限：{formatDate(createdInvite.expiresAt)}</p>
                              )}
                            </div>
                          )}

                          <div className="mt-4 space-y-2">
                            {invites.length === 0 ? (
                              <p className="text-[11px] text-gray-400">尚無邀請紀錄。</p>
                            ) : invites.map((invite) => {
                              const st = inviteStatus(invite);
                              return (
                                <div key={invite.id} className="flex items-center gap-2 bg-gray-50/70 rounded-xl px-3 py-2">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-medium text-gray-700">
                                      角色：{ROLE_LABELS[invite.role] || invite.role}
                                      <span className="text-gray-400 font-normal"> · 建立 {formatDate(invite.created_at)}</span>
                                    </p>
                                    <p className="text-[10px] text-gray-400">
                                      {invite.accepted_at ? `接受於 ${formatDate(invite.accepted_at)}`
                                        : invite.expires_at ? `到期 ${formatDate(invite.expires_at)}` : '不設期限'}
                                    </p>
                                  </div>
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${st.cls}`}>{st.label}</span>
                                  {st.key !== 'accepted' && (
                                    <button
                                      onClick={() => handleRevoke(invite.id)}
                                      disabled={busyKey === `invite:${invite.id}`}
                                      className="w-7 h-7 rounded-lg text-gray-400 hover:text-red-500 flex items-center justify-center disabled:opacity-50"
                                      aria-label="撤銷邀請"
                                      title="撤銷邀請"
                                    >
                                      {busyKey === `invite:${invite.id}` ? <Loader2 size={13} className="animate-spin" /> : <Ban size={14} />}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="card p-5 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
                    <Building2 size={22} className="text-primary" />
                  </div>
                  <p className="mt-3 font-bold text-gray-800 text-sm">尚未加入任何組織</p>
                  <p className="text-xs text-gray-400 mt-1">建立一個組織來邀請團隊成員，或使用邀請連結加入。</p>
                </div>
              )}
            </div>

            {/* 建立組織 */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">建立新組織</p>
              <form onSubmit={handleCreateOrg} className="card p-4 flex gap-2">
                <input
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  maxLength={120}
                  placeholder="例如：善向永續股份有限公司"
                  className="flex-1 min-w-0 bg-gray-50 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="submit"
                  disabled={orgBusy || !newOrgName.trim()}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  {orgBusy ? <Loader2 size={14} className="animate-spin" /> : <Building2 size={14} />}
                  建立
                </button>
              </form>
              <p className="text-[11px] text-gray-400 mt-2 px-1">
                建立者會自動成為組織擁有者；成員只能透過邀請連結加入。
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
