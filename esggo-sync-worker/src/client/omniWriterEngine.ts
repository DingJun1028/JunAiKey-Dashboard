/**
 * OmniWriter Engine — 萬能筆記 / 每日筆記 / 主堡日誌 AI 智慧寫作引擎
 * 支援：
 * 1. 貼上段落自動分析：最佳實踐 Markdown 排版、重點整理、項目列點、自動抓取標題與推薦 #OmniTag
 * 2. AI 增量擴寫（保留原本文字並延伸結構化洞見、執行步驟與反思提問）
 * 3. AI 摘要濃縮（提煉核心結論 + 3~5 條精要重點）
 * 4. 一鍵翻譯（自動偵測中⇄英，或指定繁中／英文／日文，優先串接線上免費翻譯 / Workers AI，離線優雅降級）
 * 5. 三合一聯動：從筆記列點自動萃取可執行行動項（轉待辦／推入四象限／設提醒）
 */

import { OMNI_TAG_PRESETS } from './rpgCatalog';

export type TranslateTargetLang = 'auto' | 'en' | 'zh-TW' | 'ja';

export interface AnalyzedArticleResult {
  readonly title: string;
  readonly summary: string;
  readonly bullets: readonly string[];
  readonly actions: readonly string[];
  readonly tags: readonly string[];
  readonly formattedMarkdown: string;
}

export interface AiWriteResult {
  readonly text: string;
  readonly source: 'cloud-ai' | 'mymemory' | 'local-engine';
  readonly note: string;
}

const API_BASE =
  (typeof window !== 'undefined' && (window as unknown as { __API_BASE__?: string }).__API_BASE__) ||
  'https://omniesggo-sync-worker.dingjunhong1028.workers.dev';

/** 統計字數、段數與預估閱讀分鐘 */
export function computeWritingMetrics(text: string): {
  chars: number;
  words: number;
  paragraphs: number;
  readMinutes: number;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { chars: 0, words: 0, paragraphs: 0, readMinutes: 0 };
  }
  const chars = trimmed.replace(/\s+/g, '').length;
  const cjkCount = (trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff]/g) ?? []).length;
  const latinWords = (trimmed.replace(/[\u4e00-\u9fff\u3040-\u30ff]/g, ' ').match(/[A-Za-z0-9'-]+/g) ?? []).length;
  const words = cjkCount + latinWords;
  const paragraphs = trimmed.split(/\n{2,}/).filter((p) => p.trim().length > 0).length;
  const readMinutes = Math.max(1, Math.ceil(words / 320));
  return { chars, words, paragraphs, readMinutes };
}

/** 偵測文本主要語言（zh / en / ja） */
export function detectDominantLang(text: string): 'zh' | 'en' | 'ja' {
  const jaKana = (text.match(/[\u3040-\u30ff]/g) ?? []).length;
  if (jaKana >= 4) return 'ja';
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return cjk * 2 >= latin ? 'zh' : 'en';
}

/** 從文本自動抓取最具代表性的簡潔標題 */
export function extractSmartTitle(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/^[#>*\-\d.\s•●▪︎📌🔹✅✦]+/, '').trim())
    .filter(Boolean);
  if (lines.length === 0) return '未命名靈感筆記';

  const first = lines[0]!;
  // 若第一行本身就是標題長度
  if (first.length >= 4 && first.length <= 36) {
    return first.replace(/[。，、：:；;！？!?]+$/, '');
  }
  // 取第一句核心子句
  const firstSentence = first.split(/[。！？!?\n]/)[0]?.trim() || first;
  if (firstSentence.length <= 34) {
    return firstSentence.replace(/[，、：:；;]+$/, '');
  }
  const clause = firstSentence.split(/[，,：:；;—–]/)[0]?.trim() || firstSentence;
  return clause.length >= 5 && clause.length <= 34
    ? clause
    : `${firstSentence.slice(0, 28).trim()}…`;
}

/** 自動推薦 #OmniTag 標籤 */
export function suggestOmniTags(raw: string): string[] {
  const tags = new Set<string>();
  const explicit = raw.match(/#[\u4e00-\u9fffA-Za-z0-9_-]{2,18}/g) ?? [];
  for (const t of explicit.slice(0, 4)) tags.add(t);

  const lower = raw.toLowerCase();
  const keywordMap: ReadonlyArray<[RegExp, string]> = [
    [/(ai|人工智慧|llm|gpt|gemini|模型|程式|架構|系統|code|react|typescript|api)/i, '#AI與架構'],
    [/(生產力|效率|番茄|專注|待辦|任務|時間管理|複盤|計畫|專案|四象限)/i, '#高效生產力'],
    [/(筆記|知識|第二大腦|學習|閱讀|整理|摘要|思維|卡片盒|omninote)/i, '#第二大腦'],
    [/(工作|會議|客戶|簡報|提案|溝通|專案|策略|商業|管理|團隊)/i, '#工作策略'],
    [/(健康|運動|睡眠|冥想|飲食|情緒|感恩|休息|心情|日記|生活)/i, '#身心平衡'],
    [/(卡牌|tcg|神域|荷米斯|雅典娜|索爾|天照|星盤|萬能|rpg)/i, '#萬能元鑰'],
    [/(投資|財務|預算|理財|營收|商業模式|成長)/i, '#財務成長'],
  ];

  for (const [re, tag] of keywordMap) {
    if (re.test(lower)) tags.add(tag);
  }
  if (tags.size === 0) {
    tags.add(OMNI_TAG_PRESETS[0]?.tag ?? '#第二大腦');
  }
  return Array.from(tags).slice(0, 5);
}

/** 將段落切分為獨立有意義的句子 */
function splitIntoCleanSentences(raw: string): string[] {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n+/)
    .map((b) => b.replace(/^[#>*\-•●▪︎\d.、)\s]+/, '').trim())
    .filter((b) => b.length >= 4);

  const sentences: string[] = [];
  for (const b of blocks) {
    if (b.length <= 36 && !/[。！？!?]/.test(b)) {
      sentences.push(b);
    } else {
      const parts = b
        .split(/(?<=[。！？!?\.])\s*/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 5);
      if (parts.length > 0) {
        sentences.push(...parts);
      } else {
        sentences.push(b);
      }
    }
  }
  return Array.from(new Set(sentences));
}

/** 偵測文本中的可執行行動項目 */
export function extractActionablesFromNote(raw: string): string[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/^[#>*\-•●▪︎\d.、\[\]xX✅☑️🔹\s]+/, '').trim())
    .filter((l) => l.length >= 4 && l.length <= 120);

  const actionVerbs = /(需要|記得|安排|完成|確認|聯絡|寄出|提交|整理|撰寫|開始|執行|追蹤|準備|預約|購買|回覆|檢視|更新|todo|action|follow up|finish|send|call|schedule|review|fix|build)/i;
  const picked = lines.filter((l) => actionVerbs.test(l));
  if (picked.length > 0) return Array.from(new Set(picked)).slice(0, 6);
  // 若無明顯動詞，取項目列點前 3 條
  const bullets = raw
    .split(/\r?\n/)
    .filter((l) => /^\s*([-*•●🔹✅]|\d+\.)\s+/.test(l))
    .map((l) => l.replace(/^\s*([-*•●🔹✅]|\d+\.)\s+/, '').trim())
    .filter((l) => l.length >= 4 && l.length <= 90);
  return Array.from(new Set(bullets)).slice(0, 4);
}

/**
 * 貼上段落自動分析＆最佳實踐格式優化：
 * 自動抓取標題 + 核心摘要 + 項目列點 + 可執行行動項 + 推薦標籤
 */
export function analyzeAndFormatPastedText(
  raw: string,
  options?: { readonly includeOriginalAppendix?: boolean }
): AnalyzedArticleResult {
  const cleaned = raw.trim();
  const title = extractSmartTitle(cleaned);
  const sentences = splitIntoCleanSentences(cleaned);
  const tags = suggestOmniTags(cleaned);
  const actions = extractActionablesFromNote(cleaned);

  // 過濾掉與標題完全重複的第一句，保留真正有資訊量的重點
  const bodySentences = sentences.filter((s, idx) => !(idx === 0 && s.replace(/[。！？!?]+$/, '') === title));
  const pool = bodySentences.length > 0 ? bodySentences : sentences;

  const summary =
    pool.slice(0, 2).join(' ').slice(0, 140) ||
    cleaned.slice(0, 140) ||
    title;

  const bullets = pool.slice(0, 7).map((s) => s.replace(/^[。，、：:\s]+/, '').trim());

  const mdLines: string[] = [
    `## 📌 核心摘要`,
    summary,
    '',
    `## 🔹 重點整理與項目列點`,
    ...bullets.map((b, i) => `${i + 1}. ${b}`),
  ];

  if (actions.length > 0) {
    mdLines.push('', `## ✅ 關鍵行動項目`, ...actions.map((a) => `- [ ] ${a}`));
  }

  mdLines.push('', `> 🏷️ 推薦標籤：${tags.join(' ')}`);

  if (options?.includeOriginalAppendix) {
    mdLines.push('', '---', '### 📄 保留原文備份', cleaned);
  }

  return {
    title,
    summary,
    bullets,
    actions,
    tags,
    formattedMarkdown: mdLines.join('\n'),
  };
}

/** 嘗試呼叫 Cloudflare Workers AI 寫作助手（無 token 或網路異常時回傳 null 並優雅降級） */
async function tryCloudAiRewrite(instruction: string, content: string): Promise<string | null> {
  try {
    const token =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('esggo_auth_token') || localStorage.getItem('supabase_access_token')
        : null;
    if (!token) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7500);
    const res = await fetch(`${API_BASE}/api/gennie/think`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: ctrl.signal,
      body: JSON.stringify({
        prompt: `${instruction}\n\n內容：\n${content.slice(0, 1800)}`,
        valence: 0.4,
        pendingTaskCount: 1,
        staleInboxCount: 0,
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; reply?: string };
    if (json.ok && json.reply && json.reply.trim().length > 8) {
      return json.reply.trim();
    }
  } catch {
    // graceful local fallback
  }
  return null;
}

/** AI 增量擴寫（不覆寫原意，補充深度觀點、具體步驟與反思問題） */
export async function aiExpandWriting(
  text: string,
  mode: 'note' | 'diary' | 'daily' = 'note'
): Promise<AiWriteResult> {
  const cleaned = text.trim();
  if (!cleaned) {
    return { text: '', source: 'local-engine', note: '請先輸入或貼上內容再進行擴寫' };
  }

  const modePrompt =
    mode === 'diary'
      ? '請保留原本日記語氣與所有重點，以繁體中文進行溫暖且具深度的增量擴寫，補充感受洞察與明日微行動。'
      : mode === 'daily'
        ? '請保留原本每日筆記內容，以繁體中文進行結構化增量擴寫，補充優先順序建議、具體檢核清單與今日復盤提問。'
        : '請保留原本筆記核心，以繁體中文進行專業增量擴寫，補充原理說明、實務應用場景與可落地步驟。';

  const cloudReply = await tryCloudAiRewrite(modePrompt, cleaned);
  if (cloudReply) {
    return {
      text: `${cleaned}\n\n---\n## ✨ AI 增量擴寫延伸\n${cloudReply}`,
      source: 'cloud-ai',
      note: '✨ 已由雲端 Workers AI 完成增量擴寫',
    };
  }

  // 本地高品質結構化增量擴寫（100% 離線零延遲可用）
  const analyzed = analyzeAndFormatPastedText(cleaned);
  const title = analyzed.title;
  const topBullet = analyzed.bullets[0] ?? cleaned.slice(0, 60);

  const expansionBlock =
    mode === 'diary'
      ? [
          '',
          '---',
          '## ✨ AI 增量擴寫・深度覺察與明日延展',
          `- **核心情緒與意義**：圍繞「${title}」，這段紀錄反映出你正在主動整理經驗，將模糊感受轉化為清晰洞見。`,
          `- **值得延續的亮點**：特別呼應「${topBullet.slice(0, 48)}」，可將其拆解為可重複執行的微習慣。`,
          `- **明日一句話微行動**：明天優先投入 15 分鐘聚焦在最核心的一步，其餘雜訊安心封緘留白。`,
          `- **自我提問**：如果一週後回頭看今天的這段文字，我最感謝自己做對了哪一件事？`,
        ].join('\n')
      : mode === 'daily'
        ? [
            '',
            '---',
            '## ✨ AI 增量擴寫・今日推進藍圖',
            `- **核心主軸**：聚焦「${title}」，建議先在 2×2 四象限的 Q1／Q2 鎖定最關鍵 1 件任務。`,
            `- **落地執行拆解**：`,
            `  1. 啟動階段（5 分鐘）：打開對應檔案／資料，寫下最小可交付雛形。`,
            `  2. 攻堅階段（25 分鐘）：搭配零度潛行番茄鐘完成主體推進。`,
            `  3. 收尾封存（5 分鐘）：記錄成果與下一步，設定明日提醒。`,
            `- **防干擾護盾**：執行期間突發的念頭先暫存於本頁待辦，不中斷當前心流。`,
          ].join('\n')
        : [
            '',
            '---',
            '## ✨ AI 增量擴寫・知識深化與實戰框架',
            `- **底層原理拆解**：以「${title}」為核心節點，建議從「為何重要（Why）→ 怎麼運作（How）→ 如何套用（Apply）」三層建立長期記憶連結。`,
            `- **延伸實戰應用**：針對「${topBullet.slice(0, 50)}」，可嘗試在接下來 48 小時內套用至一個真實專案或工作流程中驗證成效。`,
            `- **跨界關聯建議**：已對應萬能標籤 ${analyzed.tags.join(' ')}，可與第二大腦中同標籤筆記串聯形成複利。`,
            `- **進階思考題**：這個概念在極端時間受限的情況下，最精簡的 20% 關鍵動作是什麼？`,
          ].join('\n');

  return {
    text: `${cleaned}\n${expansionBlock}`,
    source: 'local-engine',
    note: '✨ 已完成 AI 增量擴寫（已保留原始內容並追加結構化延伸）',
  };
}

/** AI 摘要濃縮（提煉一句話結論 + 3~5 條重點） */
export async function aiSummarizeWriting(text: string): Promise<AiWriteResult> {
  const cleaned = text.trim();
  if (!cleaned) {
    return { text: '', source: 'local-engine', note: '請先輸入或貼上內容再進行摘要濃縮' };
  }

  const cloudReply = await tryCloudAiRewrite(
    '請將以下內容摘要濃縮成：1 句核心結論 + 3 條精簡繁體中文項目列點（總字數精簡至原本的 35% 以內）。',
    cleaned
  );
  if (cloudReply) {
    return {
      text: `## 🗜️ AI 摘要濃縮\n${cloudReply}`,
      source: 'cloud-ai',
      note: '🗜️ 已由雲端 Workers AI 濃縮為精華摘要',
    };
  }

  const analyzed = analyzeAndFormatPastedText(cleaned);
  const top3 = analyzed.bullets.slice(0, 4);
  const condensed = [
    `## 🗜️ 摘要濃縮：${analyzed.title}`,
    `**一句話核心**：${analyzed.summary.slice(0, 95)}`,
    '',
    '### 關鍵精華',
    ...top3.map((b, i) => `${i + 1}. ${b.length > 72 ? `${b.slice(0, 70)}…` : b}`),
    '',
    `> 🏷️ ${analyzed.tags.join(' ')}`,
  ].join('\n');

  return {
    text: condensed,
    source: 'local-engine',
    note: `🗜️ 已濃縮為 ${top3.length} 條核心精華（原文仍完整備份，可隨時還原）`,
  };
}

/** 透過 MyMemory 免費開放 API 翻譯單段（最多 450 chars），失敗時回傳 null */
async function translateChunkMyMemory(chunk: string, langPair: string): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5500);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(langPair)}`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const out = data.responseData?.translatedText?.trim();
    if (!out || out.includes('MYMEMORY WARNING') || out.includes('QUERY LENGTH LIMIT')) {
      return null;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * 一鍵翻譯（自動偵測 中⇄英，或指定目標語言 en / zh-TW / ja）
 * 支援「直接替換」或「保留雙語對照」
 */
export async function aiTranslateWriting(
  text: string,
  target: TranslateTargetLang = 'auto',
  bilingualAppend = false
): Promise<AiWriteResult> {
  const cleaned = text.trim();
  if (!cleaned) {
    return { text: '', source: 'local-engine', note: '請先輸入要翻譯的內容' };
  }

  const detected = detectDominantLang(cleaned);
  const resolvedTarget: 'en' | 'zh-TW' | 'ja' =
    target === 'auto' ? (detected === 'zh' ? 'en' : 'zh-TW') : target;

  const targetLabel =
    resolvedTarget === 'en' ? 'English' : resolvedTarget === 'ja' ? '日本語' : '繁體中文';

  // 1. 優先嘗試 Cloudflare Workers AI（保留 Markdown 格式最自然）
  const cloudReply = await tryCloudAiRewrite(
    `請將以下文章精準翻譯成自然流暢的 ${targetLabel}，完整保留原本的 Markdown 標題與列點結構，不要額外加開場白：`,
    cleaned
  );
  if (cloudReply) {
    const finalText = bilingualAppend
      ? `${cleaned}\n\n---\n## 🌐 ${targetLabel} 雙語對照\n${cloudReply}`
      : cloudReply;
    return {
      text: finalText,
      source: 'cloud-ai',
      note: `🌐 已由 AI 完成一鍵翻譯（${targetLabel}）`,
    };
  }

  // 2. 免費線上 MyMemory API 分段翻譯（支援無登入直接使用）
  const sourceCode = detected === 'zh' ? 'zh-TW' : detected === 'ja' ? 'ja' : 'en';
  if (sourceCode !== resolvedTarget) {
    const lines = cleaned.split('\n');
    const chunks: string[] = [];
    let buf = '';
    for (const line of lines) {
      if ((buf + '\n' + line).length > 420 && buf.trim()) {
        chunks.push(buf);
        buf = line;
      } else {
        buf = buf ? `${buf}\n${line}` : line;
      }
    }
    if (buf.trim()) chunks.push(buf);

    const translatedChunks: string[] = [];
    let apiSuccess = true;
    for (const ch of chunks.slice(0, 6)) {
      const tr = await translateChunkMyMemory(ch, `${sourceCode}|${resolvedTarget}`);
      if (!tr) {
        apiSuccess = false;
        break;
      }
      translatedChunks.push(tr);
    }

    if (apiSuccess && translatedChunks.length > 0) {
      const joined = translatedChunks.join('\n');
      const finalText = bilingualAppend
        ? `${cleaned}\n\n---\n## 🌐 ${targetLabel} 雙語對照\n${joined}`
        : joined;
      return {
        text: finalText,
        source: 'mymemory',
        note: `🌐 已完成即時翻譯（${sourceCode} → ${targetLabel}）`,
      };
    }
  }

  // 3. 離線語彙對照降級（確保離線環境仍有雙語結構輸出，絕不報錯）
  const analyzed = analyzeAndFormatPastedText(cleaned);
  const offlineBlock =
    resolvedTarget === 'en'
      ? [
          `## 🌐 Bilingual Digest (Offline Mode — ${targetLabel})`,
          `- **Topic**: ${analyzed.title}`,
          `- **Key Points (${analyzed.bullets.length})**:`,
          ...analyzed.bullets.map((b, i) => `  ${i + 1}. ${b}`),
          `- **Tags**: ${analyzed.tags.join(' ')}`,
          '> 💡 Connect to network for full neural translation; original text is safely preserved.',
        ].join('\n')
      : [
          `## 🌐 雙語結構整理（離線模式 — ${targetLabel}）`,
          `- **核心主題**：${analyzed.title}`,
          `- **重點條列（${analyzed.bullets.length}）**：`,
          ...analyzed.bullets.map((b, i) => `  ${i + 1}. ${b}`),
          `- **萬能標籤**：${analyzed.tags.join(' ')}`,
          '> 💡 目前為離線模式，連線後點「一鍵翻譯」將自動進行全文神經翻譯。',
        ].join('\n');

  return {
    text: bilingualAppend ? `${cleaned}\n\n---\n${offlineBlock}` : offlineBlock,
    source: 'local-engine',
    note: `🌐 離線翻譯模式：已產生 ${targetLabel} 結構對照（連線時自動啟用全文翻譯）`,
  };
}
