import { useEffect, useMemo, useRef } from 'react';
import { computeLevelInfo, computeGennieEvolution, getTodayKey, resolveWorldview, type RpgAppState } from '../rpgStore';
import { getArtifactById, getEnvCardById } from '../tcgRealityCatalog';
import { computeDomainSync } from '../tcgRealityEngine';
import { buildChronicleRadarPoints, computeChronicle5THash } from '../omniInnovations';
import type { CitadelLocale } from '../citadelI18n';

interface BattleReportCardModalProps {
  readonly open: boolean;
  readonly state: RpgAppState;
  readonly locale: CitadelLocale;
  readonly onClose: () => void;
  readonly onShowToast: (msg: string) => void;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildBattleReportCardSvg(state: RpgAppState, todayStr = getTodayKey()): string {
  const wv = resolveWorldview(state);
  const form = wv.forms[state.formIdx] ?? wv.forms[0]!;
  const levelInfo = computeLevelInfo(state.xp, wv);
  const gennieEvo = computeGennieEvolution(state.gennieXp);
  const domainSync = computeDomainSync(state);
  const env = getEnvCardById(state.daily_draw.environment_card_id);
  const weapon = getArtifactById(state.equipped_artifacts.weapon_id);
  const relic = getArtifactById(state.equipped_artifacts.relic_id);
  const delivered = state.quests.filter((q) => q.status === 'done').length;

  const accent =
    form.id === 'auric'
      ? '#d97706'
      : form.id === 'urban'
        ? '#1e6049'
        : form.id === 'silver'
          ? '#64748b'
          : '#00a8c6';

  const domainNodes = domainSync.items
    .map((d, idx) => {
      const cx = 69 + idx * 74;
      const fill = d.lit ? accent : '#dfd3b7';
      const stroke = d.lit ? '#8f6b28' : '#b5a27d';
      const textFill = d.lit ? '#ffffff' : '#6e604b';
      return `<g>
        <circle cx="${cx}" cy="316" r="18" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <text x="${cx}" y="321" text-anchor="middle" font-size="13" fill="${textFill}">${escapeXml(d.glyph)}</text>
        <text x="${cx}" y="346" text-anchor="middle" font-size="9" font-family="Noto Sans TC, sans-serif" font-weight="700" fill="#5e4c2e">${escapeXml(d.name)}</text>
      </g>`;
    })
    .join('');

  const radarPts = buildChronicleRadarPoints(
    {
      str: 10 + delivered * 2,
      vit: 10 + state.pomodoroCount * 2,
      int: 10 + state.omniNotes.length * 2,
      wis: 10 + state.streak * 3,
      luk: 10 + state.shards,
    },
    286,
    126,
    26
  );
  const hashWatermark = computeChronicle5THash(`${todayStr}|${state.xp}|${delivered}|${state.streak}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 504" width="360" height="504" style="width:100%;height:auto;display:block;">
  <defs>
    <linearGradient id="bgParchment" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fbf7ec"/>
      <stop offset="55%" stop-color="#f3e9d2"/>
      <stop offset="100%" stop-color="#e8d8b5"/>
    </linearGradient>
    <linearGradient id="goldFrame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ebd49a"/>
      <stop offset="50%" stop-color="#c9a14a"/>
      <stop offset="100%" stop-color="#8f6b28"/>
    </linearGradient>
    <linearGradient id="accentBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#8f6b28"/>
      <stop offset="50%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="#c9a14a"/>
    </linearGradient>
  </defs>

  <!-- 外框（63mm × 88mm 新藝術古金拱框） -->
  <rect x="4" y="4" width="352" height="496" rx="22" fill="#1b1712" stroke="url(#goldFrame)" stroke-width="3.5"/>
  <rect x="13" y="13" width="334" height="478" rx="16" fill="url(#bgParchment)" stroke="#c9a14a" stroke-width="1.6"/>
  <path d="M 28 84 Q 28 24 180 24 Q 332 24 332 84 L 332 468 Q 332 478 320 478 L 40 478 Q 28 478 28 468 Z" fill="none" stroke="#c9a14a" stroke-width="1.2" opacity="0.8"/>

  <!-- 頂部識別與日期 -->
  <text x="180" y="46" text-anchor="middle" font-size="9" letter-spacing="2.5" font-family="Noto Sans TC, sans-serif" font-weight="700" fill="${accent}">OMNI-KEY · CITADEL CHRONICLE CARD</text>
  <text x="180" y="68" text-anchor="middle" font-size="18" font-family="Noto Serif TC, Georgia, serif" font-weight="700" fill="#2a241c">${escapeXml(wv.name)}</text>
  <text x="180" y="84" text-anchor="middle" font-size="10" font-family="Noto Sans TC, sans-serif" fill="#6e604b">${escapeXml(todayStr)} · ${escapeXml(form.label)}</text>

  <!-- 精靈徽章與稱號 -->
  <circle cx="180" cy="136" r="34" fill="#fffdf7" stroke="url(#goldFrame)" stroke-width="2.6"/>
  <circle cx="180" cy="136" r="28" fill="none" stroke="${accent}" stroke-width="1" stroke-dasharray="3 2"/>
  <text x="180" y="147" text-anchor="middle" font-size="30" fill="#8f6b28">${escapeXml(form.glyph)}</text>

  <text x="180" y="190" text-anchor="middle" font-size="14" font-family="Noto Serif TC, Georgia, serif" font-weight="700" fill="#2a241c">Lv.${levelInfo.level} ${escapeXml(levelInfo.rankTitle)}</text>
  <text x="180" y="206" text-anchor="middle" font-size="10.5" font-family="Noto Sans TC, sans-serif" font-weight="700" fill="${accent}">【${escapeXml(state.equippedTitle)}】· 精靈 Lv.${gennieEvo.level} ${escapeXml(gennieEvo.stageName)}</text>

  <!-- 四大戰績格子 -->
  <g font-family="Noto Sans TC, sans-serif">
    <rect x="34" y="220" width="70" height="54" rx="9" fill="#fffdf7" stroke="#c9a14a" stroke-width="1"/>
    <text x="69" y="242" text-anchor="middle" font-size="15" font-weight="700" fill="#2a241c">${state.xp}</text>
    <text x="69" y="261" text-anchor="middle" font-size="9" fill="#6e604b">總累積 XP</text>

    <rect x="109" y="220" width="70" height="54" rx="9" fill="#fffdf7" stroke="#c9a14a" stroke-width="1"/>
    <text x="144" y="242" text-anchor="middle" font-size="15" font-weight="700" fill="${accent}">${delivered}</text>
    <text x="144" y="261" text-anchor="middle" font-size="9" fill="#6e604b">送達特急件</text>

    <rect x="184" y="220" width="70" height="54" rx="9" fill="#fffdf7" stroke="#c9a14a" stroke-width="1"/>
    <text x="219" y="242" text-anchor="middle" font-size="15" font-weight="700" fill="#b45309">${state.starlight}/9</text>
    <text x="219" y="261" text-anchor="middle" font-size="9" fill="#6e604b">✦ 星輝能量</text>

    <rect x="259" y="220" width="67" height="54" rx="9" fill="#fffdf7" stroke="#c9a14a" stroke-width="1"/>
    <text x="292" y="242" text-anchor="middle" font-size="15" font-weight="700" fill="#7e22ce">${state.streak}d</text>
    <text x="292" y="261" text-anchor="middle" font-size="9" fill="#6e604b">🔥 燈塔連勝</text>
  </g>

  <!-- 四神域維度同調 -->
  <text x="180" y="292" text-anchor="middle" font-size="10" font-family="Noto Sans TC, sans-serif" font-weight="700" fill="#8f6b28">四神域維度同調 (${domainSync.count}/4) · 雙神合體覺醒 ×${state.dualFusion.awakenedCount}</text>
  ${domainNodes}

  <!-- 當日戰場與裝備神器 -->
  <rect x="34" y="360" width="292" height="82" rx="10" fill="#fffdf7" stroke="url(#accentBar)" stroke-width="1.3"/>
  <text x="46" y="379" font-size="10" font-family="Noto Sans TC, sans-serif" font-weight="700" fill="${accent}">戰場環境：${escapeXml(env.glyph)} ${escapeXml(env.name)} [${escapeXml(env.id)}]</text>
  <text x="46" y="399" font-size="10" font-family="Noto Sans TC, sans-serif" fill="#2a241c">武器槽：${escapeXml(weapon ? `${weapon.glyph} ${weapon.name}` : '未裝備')}</text>
  <text x="46" y="416" font-size="10" font-family="Noto Sans TC, sans-serif" fill="#2a241c">寶具槽：${escapeXml(relic ? `${relic.glyph} ${relic.name}` : '未裝備')}</text>
  <text x="46" y="433" font-size="9.5" font-family="Noto Sans TC, sans-serif" fill="#6e604b">番茄遠征 ${state.pomodoroCount} 趟 · 萬能筆記 ${state.omniNotes.length} 篇 · 魂能 ${state.soulEnergy}/9</text>

  <!-- 五維屬性微型雷達圖 -->
  <g>
    <circle cx="286" cy="126" r="26" fill="none" stroke="#c9a14a" stroke-width="0.7" opacity="0.45"/>
    <circle cx="286" cy="126" r="14" fill="none" stroke="#c9a14a" stroke-width="0.5" opacity="0.35"/>
    <polygon points="${radarPts}" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="1.4"/>
    <text x="286" y="160" text-anchor="middle" font-size="7.5" font-family="monospace" fill="#6e604b">5-STAT RADAR</text>
  </g>

  <!-- 底部母牌序號與 5T 雜湊水印 -->
  <line x1="44" y1="456" x2="316" y2="456" stroke="#c9a14a" stroke-width="1" opacity="0.65"/>
  <text x="46" y="470" font-size="8.5" font-family="monospace" font-weight="700" fill="#8f6b28">OMNI-CORE-01 · ${hashWatermark}</text>
  <text x="314" y="470" text-anchor="end" font-size="8.5" font-family="Noto Sans TC, sans-serif" font-weight="700" fill="#6e604b">5T VERIFIED</text>
</svg>`;
}

export function BattleReportCardModal({
  open,
  state,
  locale,
  onClose,
  onShowToast,
}: BattleReportCardModalProps) {
  const todayStr = getTodayKey();
  const svgMarkup = useMemo(() => buildBattleReportCardSvg(state, todayStr), [state, todayStr]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnikey-battle-card-${todayStr}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(locale === 'en' ? '🎴 Downloaded SVG Battle Card!' : '🎴 已下載 63×88 新藝術成就戰報卡 (SVG)！');
  };

  const handleDownloadPng = () => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 1008;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 720, 1008);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `omnikey-battle-card-${todayStr}.png`;
        a.click();
        onShowToast(locale === 'en' ? '🖼️ Exported High-Res PNG Battle Card!' : '🖼️ 已匯出高解析 720×1008 新藝術戰報卡 (PNG)！');
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      handleDownloadSvg();
    };
    img.src = url;
  };

  return (
    <div
      className="fixed inset-0 z-[138] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'en' ? 'Art Nouveau Battle Report Card' : '新藝術每週成就戰報卡'}
    >
      <div
        className="w-full max-w-[420px] max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f6f0e2] p-4 shadow-2xl space-y-3 citadel-fade"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
          <div>
            <div className="text-[9.5px] tracking-[2.4px] citadel-sans font-bold text-[var(--accent-dark)]">
              CONFIDENTIAL BRIEFCASE · 戰報卡鑄造儀
            </div>
            <h2 className="text-base font-bold text-[#2a241c]">
              🎴 {locale === 'en' ? 'Art Nouveau Achievement Card' : '本週新藝術成就戰報卡'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="citadel-btn-ghost">
            ✕
          </button>
        </div>

        <div
          ref={containerRef}
          className="mx-auto w-full max-w-[320px] rounded-[20px] shadow-xl overflow-hidden tcg-foil-card [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onClick={handleDownloadPng} className="citadel-btn-primary !py-2.5 !text-xs">
            🖼️ {locale === 'en' ? 'Export PNG (HD)' : '匯出高解析 PNG'}
          </button>
          <button type="button" onClick={handleDownloadSvg} className="citadel-btn-accent !py-2.5 !text-xs">
            ✦ {locale === 'en' ? 'Download SVG' : '下載向量 SVG'}
          </button>
        </div>
      </div>
    </div>
  );
}
