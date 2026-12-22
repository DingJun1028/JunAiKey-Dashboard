import { useCallback, useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from './useSupabaseRealtime';
import { WV } from './worldview';
const TAB_TO_KEY: Record<string, string> = {
  '角色': 'character', '任務': 'task', '習慣': 'habit', '日記': 'diary', '回憶': 'memory',
  '成就': 'achievement', '物品': 'item', '卡牌': 'card', '碎片': 'fragment', '技能': 'skill',
  '建設': 'building', '徽章': 'badge', '稱號': 'title', '里程碑': 'milestone',
  '承諾': 'commitment', '社群': 'community',
};

const API_BASE = 'https://sync.esggo.co';

async function getToken(): Promise<string | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

async function api(path: string, init?: RequestInit) {
  try {
    const token = await getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) return { ok: false, error: { code: 'HTTP_ERROR', message: `HTTP ${res.status}` } };
    return await res.json();
  } catch (e) {
    return { ok: false, error: { code: 'NETWORK_ERROR', message: String(e) } };
  }
}

const TABS = ['角色', '任務', '習慣', '日記', '回憶', '成就', '物品', '卡牌', '碎片', '技能', '建設', '徽章', '稱號', '里程碑', '承諾', '社群', '世界觀', '體悟'] as const;
const TAB_LABEL: Record<string, string> = {
  '角色': WV.character,
  '任務': WV.task,
  '習慣': WV.habit,
  '日記': WV.diary,
  '回憶': WV.memory,
  '成就': WV.achievement,
  '物品': WV.item,
  '卡牌': WV.card,
  '碎片': WV.fragment,
  '技能': WV.skill,
  '建設': WV.building,
  '徽章': WV.badge,
  '稱號': WV.title,
  '里程碑': WV.milestone,
  '承諾': WV.commitment,
  '社群': WV.community,
};
type Tab = (typeof TABS)[number];

export function RpgPanel() {
  const [tab, setTab] = useState<Tab>('角色');
  const [character, setCharacter] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [habits, setHabits] = useState<any[]>([]);
  const [diary, setDiary] = useState<any[]>([]);
  const [memories, setMemories] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [cards, setCards] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [fragments, setFragments] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [titles, setTitles] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [commitments, setCommitments] = useState<any[]>([]);
  const [community, setCommunity] = useState<any[]>([]);
  const [worldviews, setWorldviews] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const loadAll = useCallback(async () => {
    const [ch, tk, hb, dj, mem, ach, it, cd, fr, sk, bd, bg, tl, ms, cm, co, wv, ins, cat] = await Promise.all([
      api('/api/rpg/character'),
      api('/api/rpg/tasks'),
      api('/api/rpg/habits'),
      api('/api/rpg/diary'),
      api('/api/rpg/memories'),
      api('/api/rpg/achievements'),
      api('/api/rpg/items'),
      api('/api/rpg/cards'),
      api('/api/rpg/fragments'),
      api('/api/rpg/skills'),
      api('/api/rpg/buildings'),
      api('/api/rpg/badges'),
      api('/api/rpg/titles'),
      api('/api/rpg/milestones'),
      api('/api/rpg/commitments'),
      api('/api/rpg/community'),
      api('/api/rpg/worldviews'),
      api('/api/rpg/sprite/insights'),
      api('/api/rpg/catalog'),
    ]);
    if (ch?.character) setCharacter(ch.character);
    setTasks(tk?.tasks ?? []);
    setHabits(hb?.habits ?? []);
    setDiary(dj?.entries ?? []);
    setMemories(mem?.memories ?? []);
    setAchievements(ach?.achievements ?? []);
    setItems(it?.items ?? []);
    setCards(cd?.cards ?? []);
    setCatalog(cat?.items ?? []);
    setFragments(fr?.fragments ?? []);
    setSkills(sk?.skills ?? []);
    setBuildings(bd?.buildings ?? []);
    setBadges(bg?.badges ?? []);
    setTitles(tl?.titles ?? []);
    setMilestones(ms?.milestones ?? []);
    setCommitments(cm?.commitments ?? []);
    setCommunity(co?.posts ?? []);
    setWorldviews(wv?.worldviews ?? []);
    setInsights(ins?.insights ?? []);
  }, []);

  useEffect(() => { void loadAll(); }, [loadAll]);

  const checkin = async () => {
    const r = await api('/api/rpg/checkin', { method: 'POST' });
    setMsg(r?.alreadyCheckedIn ? '今日已簽到' : `簽到成功 +${r?.reward} XP`);
    await loadAll();
  };

  const addTask = async () => {
    const title = prompt('任務標題');
    if (!title) return;
    await api('/api/rpg/tasks', { method: 'POST', body: JSON.stringify({ title, xpReward: 20 }) });
    await loadAll();
  };

  const completeTask = async (id: string) => {
    await api(`/api/rpg/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ completed: true }) });
    await loadAll();
  };

  const addHabit = async () => {
    const name = prompt('習慣名稱');
    if (!name) return;
    await api('/api/rpg/habits', { method: 'POST', body: JSON.stringify({ name }) });
    await loadAll();
  };

  const habitCheckin = async (id: string) => {
    await api(`/api/rpg/habits/${id}/checkin`, { method: 'POST' });
    await loadAll();
  };

  const addSkill = async () => {
    const code = prompt('技能代碼');
    if (!code) return;
    await api('/api/rpg/skills', { method: 'POST', body: JSON.stringify({ skillCode: code }) });
    await loadAll();
  };

  const upgradeSkill = async (code: string) => {
    await api('/api/rpg/skills', { method: 'POST', body: JSON.stringify({ skillCode: code, xp: 25 }) });
    await loadAll();
  };

  const addBuilding = async () => {
    const code = prompt('建築代碼');
    if (!code) return;
    await api('/api/rpg/buildings', { method: 'POST', body: JSON.stringify({ buildingCode: code }) });
    await loadAll();
  };

  const upgradeBuilding = async (code: string) => {
    await api('/api/rpg/buildings', { method: 'POST', body: JSON.stringify({ buildingCode: code }) });
    await loadAll();
  };

  const addBadge = async () => {
    const code = prompt('徽章代碼');
    if (!code) return;
    await api('/api/rpg/badges', { method: 'POST', body: JSON.stringify({ badgeCode: code }) });
    await loadAll();
  };

  const addTitle = async () => {
    const code = prompt('稱號代碼');
    if (!code) return;
    await api('/api/rpg/titles', { method: 'POST', body: JSON.stringify({ titleCode: code }) });
    await loadAll();
  };

  const equipTitle = async (code: string) => {
    await api('/api/rpg/titles', { method: 'POST', body: JSON.stringify({ titleCode: code, equip: true }) });
    await loadAll();
  };

  const toggleMilestone = async (code: string, completed: boolean) => {
    await api('/api/rpg/milestones', { method: 'POST', body: JSON.stringify({ milestoneCode: code, completed }) });
    await loadAll();
  };

  const addCommitment = async () => {
    const title = prompt('承諾標題');
    if (!title) return;
    const type = prompt('承諾類型 (personal/team/public)', 'personal') ?? 'personal';
    const witnessName = prompt('見證人姓名 (可空)') ?? '';
    const witnessEmail = prompt('見證人 Email (可空)') ?? '';
    await api('/api/rpg/commitments', { method: 'POST', body: JSON.stringify({ title, type, witnessName, witnessEmail }) });
    await loadAll();
  };

  const addCommitmentTask = async (commitmentId: string) => {
    const title = prompt('子任務標題');
    if (!title) return;
    await api('/api/rpg/tasks', { method: 'POST', body: JSON.stringify({ title, commitmentId, xpReward: 10 }) });
    await loadAll();
  };

  const completeCommitment = async (id: string) => {
    await api('/api/rpg/commitments', { method: 'POST', body: JSON.stringify({ id, complete: true }) });
    await loadAll();
  };

  const shareCommitment = async (cm: any) => {
    await api('/api/rpg/community/share', { method: 'POST', body: JSON.stringify({ commitmentId: cm.id, title: cm.title, type: cm.type, witnessName: cm.witness_name }) });
    await loadAll();
  };

  const addDiary = async () => {
    const content = prompt('日記內容');
    if (!content) return;
    await api('/api/rpg/diary', { method: 'POST', body: JSON.stringify({ content }) });
    await loadAll();
  };

  const addMemory = async () => {
    const title = prompt('回憶標題');
    const content = prompt('回憶內容');
    if (!title || !content) return;
    await api('/api/rpg/memories', { method: 'POST', body: JSON.stringify({ title, content }) });
    await loadAll();
  };

  const activeCode = character?.worldview ?? 'omnikey-origin';
  const activeWv = worldviews.find((w) => w.code === activeCode);
  const vocab = (activeWv?.vocab && Object.keys(activeWv.vocab).length) ? activeWv.vocab : WV;
  const tabLabel = (key: string) => {
    const gk = TAB_TO_KEY[key];
    if (gk && vocab[gk]) return vocab[gk];
    return TAB_LABEL[key] ?? key;
  };

  const createWorldview = async () => {
    const code = prompt('世界觀代碼');
    if (!code) return;
    const name = prompt('世界觀名稱');
    if (!name) return;
    const vocabJson = prompt('詞彙 JSON (例 {"character":"勇者"})', '{}');
    let v = {};
    try { v = vocabJson ? JSON.parse(vocabJson) : {}; } catch { v = {}; }
    await api('/api/rpg/worldviews', { method: 'POST', body: JSON.stringify({ code, name, vocab: v }) });
    await api('/api/rpg/character/worldview', { method: 'POST', body: JSON.stringify({ code }) });
    await loadAll();
  };

  const selectWorldview = async (code: string) => {
    await api('/api/rpg/character/worldview', { method: 'POST', body: JSON.stringify({ code }) });
    await loadAll();
  };

  const realize = async () => {
    const insight = prompt('萬能精靈的體悟');
    if (!insight) return;
    await api('/api/rpg/sprite/realize', { method: 'POST', body: JSON.stringify({ insight }) });
    await loadAll();
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">萬能元鑰・始源</h2>
        <button onClick={checkin} className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-200 text-xs">每日簽到</button>
      </div>
      {msg && <div className="text-xs text-emerald-300">{msg}</div>}
      {character && (
        <div className="rounded-xl bg-white/5 p-3 text-white text-sm">
          <div>等級 Lv.{character.level} · XP {character.xp}</div>
          <div>萬能精靈 Lv.{character.sprite_level} · XP {character.sprite_xp}</div>
          <div>累計使用 {character.total_time_minutes} 分鐘</div>
        </div>
      )}
      <div className="flex gap-2 flex-wrap">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-2 py-1 rounded text-xs ${tab === t ? 'bg-white/20 text-white' : 'bg-white/5 text-white/60'}`}>{tabLabel(t)}</button>
        ))}
      </div>

      {tab === '任務' && (
        <div className="space-y-2">
          <button onClick={addTask} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增任務</button>
          {tasks.map((t) => (
            <div key={t.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{t.title} ({t.status}) +{t.xp_reward}XP</span>
              {t.status !== 'done' && <button onClick={() => completeTask(t.id)} className="text-xs text-emerald-300">完成</button>}
            </div>
          ))}
        </div>
      )}
      {tab === '習慣' && (
        <div className="space-y-2">
          <button onClick={addHabit} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增習慣</button>
          {habits.map((h) => (
            <div key={h.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{h.name} 連續 {h.streak}</span>
              <button onClick={() => habitCheckin(h.id)} className="text-xs text-emerald-300">打卡</button>
            </div>
          ))}
        </div>
      )}
      {tab === '日記' && (
        <div className="space-y-2">
          <button onClick={addDiary} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增日記</button>
          {diary.map((d) => (
            <div key={d.id} className="rounded bg-white/5 p-2 text-white text-sm">{d.content}</div>
          ))}
        </div>
      )}
      {tab === '回憶' && (
        <div className="space-y-2">
          <button onClick={addMemory} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增回憶</button>
          {memories.map((m) => (
            <div key={m.id} className="rounded bg-white/5 p-2 text-white text-sm">
              <div className="font-bold">{m.title}</div>
              <div>{m.content}</div>
            </div>
          ))}
        </div>
      )}
      {tab === '成就' && (
        <div className="space-y-2">
          {achievements.map((a) => (
            <div key={a.id} className="rounded bg-white/5 p-2 text-white text-sm">🏆 {a.code}</div>
          ))}
          {achievements.length === 0 && <div className="text-white/50 text-xs">尚無成就</div>}
        </div>
      )}
      {tab === '物品' && (
        <div className="space-y-2">
          {items.map((i) => (
            <div key={i.id} className="rounded bg-white/5 p-2 text-white text-sm">{i.item_code} x{i.quantity}</div>
          ))}
        </div>
      )}
      {tab === '卡牌' && (
        <div className="space-y-2">
          {cards.map((c) => (
            <div key={c.id} className="rounded bg-white/5 p-2 text-white text-sm">{c.card_code} Lv.{c.level} x{c.count}</div>
          ))}
          <div className="text-xs text-white/60 mt-2">目錄 ({catalog.length})</div>
          {catalog.map((c) => (
            <div key={c.item_id} className="rounded bg-white/5 p-2 text-white text-sm">{c.name} [{c.rarity}]</div>
          ))}
        </div>
      )}
      {tab === '碎片' && (
        <div className="space-y-2">
          {fragments.map((f) => (
            <div key={f.id} className="rounded bg-white/5 p-2 text-white text-sm">{f.fragment_type} {f.element ?? ''} x{f.count}</div>
          ))}
        </div>
      )}
      {tab === '技能' && (
        <div className="space-y-2">
          <button onClick={addSkill} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增技能</button>
          {skills.map((s) => (
            <div key={s.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{s.skill_code} Lv.{s.level} XP {s.xp}/{s.max_level * 50}</span>
              <button onClick={() => upgradeSkill(s.skill_code)} className="text-xs text-emerald-300">升級</button>
            </div>
          ))}
        </div>
      )}
      {tab === '建設' && (
        <div className="space-y-2">
          <button onClick={addBuilding} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新建建築</button>
          {buildings.map((b) => (
            <div key={b.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{b.building_code} Lv.{b.level} ({b.status})</span>
              <button onClick={() => upgradeBuilding(b.building_code)} className="text-xs text-emerald-300">升級</button>
            </div>
          ))}
        </div>
      )}
      {tab === '徽章' && (
        <div className="space-y-2">
          <button onClick={addBadge} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增徽章</button>
          {badges.map((b) => (
            <div key={b.id} className="rounded bg-white/5 p-2 text-white text-sm">🏅 {b.badge_code}</div>
          ))}
        </div>
      )}
      {tab === '稱號' && (
        <div className="space-y-2">
          <button onClick={addTitle} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增稱號</button>
          {titles.map((t) => (
            <div key={t.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{t.title_code} {t.equipped ? '(裝備中)' : ''}</span>
              {!t.equipped && <button onClick={() => equipTitle(t.title_code)} className="text-xs text-emerald-300">裝備</button>}
            </div>
          ))}
        </div>
      )}
      {tab === '里程碑' && (
        <div className="space-y-2">
          {milestones.map((m) => (
            <div key={m.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{m.milestone_code} {m.completed ? '✅' : ''}</span>
              <button onClick={() => toggleMilestone(m.milestone_code, !m.completed)} className="text-xs text-emerald-300">{m.completed ? '取消' : '完成'}</button>
            </div>
          ))}
          {milestones.length === 0 && <div className="text-white/50 text-xs">尚無里程碑</div>}
        </div>
      )}
      {tab === '承諾' && (
        <div className="space-y-2">
          <button onClick={addCommitment} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增承諾</button>
          {commitments.map((cm) => (
            <div key={cm.id} className="rounded bg-white/5 p-2 text-white text-sm space-y-1">
              <div className="flex justify-between">
                <span>{cm.title} ({cm.type}) {cm.status !== 'completed' ? '' : '✅'}</span>
                <div className="flex gap-2">
                  <button onClick={() => addCommitmentTask(cm.id)} className="text-xs text-blue-300">+子任務</button>
                  <button onClick={() => shareCommitment(cm)} className="text-xs text-purple-300">分享</button>
                  {cm.status !== 'completed' && <button onClick={() => completeCommitment(cm.id)} className="text-xs text-emerald-300">完成</button>}
                </div>
              </div>
              {cm.witness_name && <div className="text-xs text-white/50">見證人：{cm.witness_name} {cm.witness_email}</div>}
              <div className="pl-3 space-y-1">
                {tasks.filter((t) => t.commitment_id === cm.id).map((t) => (
                  <div key={t.id} className="text-xs text-white/70">- {t.title} ({t.status})</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === '社群' && (
        <div className="space-y-2">
          {community.map((p) => (
            <div key={p.id} className="rounded bg-white/5 p-2 text-white text-sm">
              <div className="font-bold">{p.title} ({p.type})</div>
              {p.witness_name && <div className="text-xs text-white/50">見證人：{p.witness_name}</div>}
            </div>
          ))}
          {community.length === 0 && <div className="text-white/50 text-xs">尚無公開承諾</div>}
        </div>
      )}
      {tab === '世界觀' && (
        <div className="space-y-2">
          <button onClick={createWorldview} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">新增世界觀</button>
          <div className="text-xs text-white/60">目前：{activeCode}</div>
          {worldviews.map((w) => (
            <div key={w.id} className="rounded bg-white/5 p-2 text-white text-sm flex justify-between">
              <span>{w.name} ({w.code})</span>
              <button onClick={() => selectWorldview(w.code)} className="text-xs text-emerald-300">套用</button>
            </div>
          ))}
        </div>
      )}
      {tab === '體悟' && (
        <div className="space-y-2">
          <button onClick={realize} className="px-3 py-1.5 rounded bg-white/10 text-white text-xs">記錄體悟</button>
          {insights.map((i) => (
            <div key={i.id} className="rounded bg-white/5 p-2 text-white text-sm">{i.insight}</div>
          ))}
          {insights.length === 0 && <div className="text-white/50 text-xs">尚無體悟</div>}
        </div>
      )}
      {tab === '角色' && (
        <div className="text-white/60 text-xs">使用上方簽到與各模組累積 XP 與碎片。</div>
      )}
    </div>
  );
}