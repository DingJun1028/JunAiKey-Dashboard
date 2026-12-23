export type FormThemeId = 'platinum' | 'silver' | 'auric' | 'urban';
export type Rarity = 'C' | 'R' | 'SR' | 'SSR' | 'UR' | 'SEC';
export type WorldviewId = 'omnikey-origin' | 'cultivation_default' | 'magic_academy_default';
export type KnowledgeTier = 'ROOT' | 'CORE' | 'PEAK';
export type OmniElementId =
  | 'omni_perception'
  | 'omni_cognition'
  | 'omni_action'
  | 'omni_emotion'
  | 'omni_learning'
  | 'omni_memory'
  | 'omni_comm'
  | 'omni_coord'
  | 'omni_adapt'
  | 'omni_create'
  | 'omni_govern'
  | 'omni_evolve';

export interface OmniElementDef {
  readonly id: OmniElementId;
  readonly name: string;
  readonly short: string;
  readonly glyph: string;
  readonly color: string;
  readonly role: string;
}

export const OMNI_12_ELEMENTS: readonly OmniElementDef[] = [
  { id: 'omni_perception', name: '萬能感知', short: '感知', glyph: '👁️', color: '#0284c7', role: '洞察訊號與環境' },
  { id: 'omni_cognition', name: '萬能認知', short: '認知', glyph: '🧠', color: '#4f46e5', role: '邏輯推理與體悟' },
  { id: 'omni_action', name: '萬能行動', short: '行動', glyph: '⚡', color: '#d97706', role: '特急件果斷送達' },
  { id: 'omni_emotion', name: '萬能情感', short: '情感', glyph: '💛', color: '#e11d48', role: '精力效價與情緒覺察' },
  { id: 'omni_learning', name: '持續學習', short: '學習', glyph: '📚', color: '#0d9488', role: '技能鍛鍊與知識複利' },
  { id: 'omni_memory', name: '記憶儲存', short: '記憶', glyph: '💾', color: '#7c3aed', role: '記憶琥珀與第二大腦' },
  { id: 'omni_comm', name: '溝通介面', short: '溝通', glyph: '💬', color: '#2563eb', role: '見證分享與對話共振' },
  { id: 'omni_coord', name: '協調中心', short: '協調', glyph: '🔗', color: '#059669', role: '子步驟拆解與排程' },
  { id: 'omni_adapt', name: '適應調整', short: '適應', glyph: '🔄', color: '#0891b2', role: '姿態連鎖與形態切換' },
  { id: 'omni_create', name: '創造生成', short: '創造', glyph: '✨', color: '#ca8a04', role: '卡牌煉金與主堡擴建' },
  { id: 'omni_govern', name: '治理規則', short: '治理', glyph: '⚖️', color: '#b45309', role: '奉獻契約與真相鎖' },
  { id: 'omni_evolve', name: '進化引擎', short: '進化', glyph: '🦋', color: '#9333ea', role: '每週迭代與世界觀演化' },
];

export interface RuneIntegrationConfig {
  readonly endpointOrUrl?: string; // 目標網址 / 雲端資料夾 / Worker 端點
  readonly accountOrRepo?: string; // 帳號 / 倉庫 slug (如 DingJun1028/JunAiKey-Dashboard)
  readonly queryOrTag?: string; // 搜尋過濾語法 / 標籤前綴 / 分支名稱
  readonly autoCreateQuest?: boolean; // 觸發集成時自動建立追蹤特急件
  readonly autoChronicle?: boolean; // 觸發集成時自動寫入主堡日誌留痕
}

export interface RuneQuickActionDef {
  readonly id: string;
  readonly glyph: string;
  readonly label: string;
}

export interface OtherworldRuneDef {
  readonly id: string;
  readonly appName: string;
  readonly runeName: string;
  readonly glyph: string;
  readonly category: string;
  readonly elementId: OmniElementId;
  readonly accentColor: string;
  readonly launchUrl: string;
  readonly integrationEffect: string;
  readonly actionLabel: string;
  readonly actionXp: number;
  readonly actionShards: number;
  readonly fullIntegrationPerks?: readonly string[];
  readonly defaultConfig?: RuneIntegrationConfig;
  readonly quickActions?: readonly RuneQuickActionDef[];
  readonly isCustom?: boolean;
}

export const RUNE_SLOT_COUNT = 6;

export const OTHERWORLD_RUNES: readonly OtherworldRuneDef[] = [
  {
    id: 'rune-gmail',
    appName: 'Gmail',
    runeName: 'Gmail 符文・信使火漆',
    glyph: '✉️',
    category: '跨界通訊',
    elementId: 'omni_comm',
    accentColor: '#dc2626',
    launchUrl: 'https://mail.google.com/',
    integrationEffect: '開啟 Gmail 完全集成：解鎖收件匣清零結算 (+35 XP)、未讀精準直連、戰報快信預填與自動轉特急件。',
    actionLabel: '收件匣清零結算',
    actionXp: 35,
    actionShards: 15,
    fullIntegrationPerks: [
      '精準未讀篩選直達（自訂 Gmail 搜尋語法如 is:unread label:inbox）',
      '一鍵預填今日戰報摘要開啟 Gmail 撰寫快信',
      '可開啟「清零自動建特急件」與「自動封存通訊日誌」',
    ],
    defaultConfig: {
      endpointOrUrl: 'https://mail.google.com/',
      accountOrRepo: 'dingjunhong1028@gmail.com',
      queryOrTag: 'is:unread label:inbox',
      autoCreateQuest: false,
      autoChronicle: true,
    },
    quickActions: [
      { id: 'gmail-unread', glyph: '📥', label: '未讀收件匣' },
      { id: 'gmail-compose', glyph: '✍️', label: '撰寫戰報快信' },
    ],
  },
  {
    id: 'rune-gcalendar',
    appName: 'Google Calendar',
    runeName: 'Calendar 符文・時空星盤',
    glyph: '📅',
    category: '時空調度',
    elementId: 'omni_coord',
    accentColor: '#2563eb',
    launchUrl: 'https://calendar.google.com/',
    integrationEffect: '開啟日曆完全集成：解鎖今日特急件 `.ics` 排程匯出與一鍵建立 Google Calendar 專注區塊事件。',
    actionLabel: '匯出 .ics 時空排程',
    actionXp: 25,
    actionShards: 12,
    fullIntegrationPerks: [
      '一鍵將前排待辦打包成標準 `.ics` 行事曆檔匯入排程',
      '自動帶入前排首件任務標題開啟 Google Calendar 新增專注時段',
      '自訂時區與排程日誌自動留痕',
    ],
    defaultConfig: {
      endpointOrUrl: 'https://calendar.google.com/',
      accountOrRepo: 'Asia/Taipei',
      queryOrTag: '30m 深度專注區塊',
      autoCreateQuest: false,
      autoChronicle: true,
    },
    quickActions: [
      { id: 'gcal-new-block', glyph: '🗓️', label: '建立專注事件' },
    ],
  },
  {
    id: 'rune-notion',
    appName: 'Notion',
    runeName: 'Notion 符文・星辰典籍',
    glyph: '📓',
    category: '知識典藏',
    elementId: 'omni_memory',
    accentColor: '#374151',
    launchUrl: 'https://www.notion.so/',
    integrationEffect: '開啟 Notion 完全集成：一鍵複製或下載 `.md` 萬能筆記與知識卡典籍直匯第二大腦。',
    actionLabel: '複製 Notion 典籍 MD',
    actionXp: 30,
    actionShards: 15,
    fullIntegrationPerks: [
      '一鍵複製含 OmniNote、知識卡與日誌的標準 Notion Markdown',
      '直接下載 `.md` 典籍檔拖入 Notion Import 零格式流失',
      '可綁定專屬 Notion 知識庫頁面網址與同步標籤前綴',
    ],
    defaultConfig: {
      endpointOrUrl: 'https://www.notion.so/',
      accountOrRepo: 'OmniCitadel 第二大腦',
      queryOrTag: '#OmniCitadel',
      autoCreateQuest: false,
      autoChronicle: true,
    },
    quickActions: [
      { id: 'notion-download-md', glyph: '📄', label: '下載 .md 典籍檔' },
    ],
  },
  {
    id: 'rune-github',
    appName: 'GitHub',
    runeName: 'GitHub 符文・原碼鍛造',
    glyph: '🐙',
    category: '創造鍛造',
    elementId: 'omni_create',
    accentColor: '#7c3aed',
    launchUrl: 'https://github.com/DingJun1028/JunAiKey-Dashboard',
    integrationEffect: '開啟 GitHub 完全集成：直連倉庫 Actions 部署監控、帶入任務快速開立 Issue 與原碼推進 (+40 XP)。',
    actionLabel: '記錄原碼推進',
    actionXp: 40,
    actionShards: 18,
    fullIntegrationPerks: [
      '一鍵直達綁定倉庫的 GitHub Actions CI/CD 與部署狀態',
      '將前排特急件標題自動帶入 GitHub New Issue 建立追蹤',
      '記錄原碼推進並自動成長主角經驗與主堡鍛造日誌',
    ],
    defaultConfig: {
      endpointOrUrl: 'https://github.com/DingJun1028/JunAiKey-Dashboard',
      accountOrRepo: 'DingJun1028/JunAiKey-Dashboard',
      queryOrTag: 'main',
      autoCreateQuest: false,
      autoChronicle: true,
    },
    quickActions: [
      { id: 'github-actions', glyph: '⚙️', label: '檢視 Actions' },
      { id: 'github-issue', glyph: '🐛', label: '帶任務開 Issue' },
    ],
  },
  {
    id: 'rune-gdrive',
    appName: 'Google Drive',
    runeName: 'Drive 符文・雲端聖庫',
    glyph: '☁️',
    category: '檔案聖庫',
    elementId: 'omni_perception',
    accentColor: '#059669',
    launchUrl: 'https://drive.google.com/',
    integrationEffect: '開啟雲端硬碟完全集成：一鍵打包全量 JSON 聖庫快照歸檔至專屬 Drive 資料夾 (+25 XP)。',
    actionLabel: '雲端聖庫歸檔',
    actionXp: 25,
    actionShards: 12,
    fullIntegrationPerks: [
      '一鍵打包 RPG、星盤、OmniNote 與符文設定為完整 JSON 聖庫檔',
      '綁定個人 Google Drive 專屬聖庫資料夾網址直達上傳',
      '支援自訂歸檔檔名前綴與自動日誌留痕',
    ],
    defaultConfig: {
      endpointOrUrl: 'https://drive.google.com/',
      accountOrRepo: 'dingjunhong1028@gmail.com',
      queryOrTag: 'omnikey-vault',
      autoCreateQuest: false,
      autoChronicle: true,
    },
    quickActions: [
      { id: 'gdrive-pack', glyph: '📦', label: '打包全量聖庫 JSON' },
    ],
  },
  {
    id: 'rune-edge',
    appName: 'Supabase × CF',
    runeName: '邊緣共振符文・萬能基座',
    glyph: '⚡',
    category: '核心基座',
    elementId: 'omni_govern',
    accentColor: '#00a8c6',
    launchUrl: 'https://omniesggo-sync-worker.dingjunhong1028.workers.dev/health',
    integrationEffect: '開啟邊緣雲端完全集成：即時探測 Cloudflare Worker × Supabase 健康延遲並驅動 Workers AI 同步。',
    actionLabel: '邊緣健康探測巡檢',
    actionXp: 30,
    actionShards: 15,
    fullIntegrationPerks: [
      '即時發起 `/health` 延遲探測，回報 HTTP 狀態與回應毫秒 (ms)',
      '連動 Supabase 雲端同步與 Cloudflare Workers AI 邊緣大腦',
      '可自訂 Worker 端點網址並自動記錄巡檢結果',
    ],
    defaultConfig: {
      endpointOrUrl: 'https://omniesggo-sync-worker.dingjunhong1028.workers.dev',
      accountOrRepo: 'achguefnmctyfprajdsl (Supabase)',
      queryOrTag: 'ap-east-1',
      autoCreateQuest: false,
      autoChronicle: true,
    },
    quickActions: [
      { id: 'edge-health-ping', glyph: '📡', label: '即時 /health 探測' },
    ],
  },
];

export interface OmniTagPreset {
  readonly tag: string;
  readonly elementId: OmniElementId;
  readonly keywords: readonly string[];
}

export const OMNI_TAG_PRESETS: readonly OmniTagPreset[] = [
  { tag: '#AI與架構', elementId: 'omni_cognition', keywords: ['ai', 'llm', 'agent', '架構', '系統', '演算法', '模型', '程式', 'api', 'worker', 'supabase'] },
  { tag: '#高效生產力', elementId: 'omni_action', keywords: ['生產力', '任務', '效率', '番茄', '時間', '執行', '行動', '專注', '清單', '目標', 'rpg'] },
  { tag: '#第二大腦', elementId: 'omni_memory', keywords: ['筆記', '記憶', '知識', '卡片', '復盤', '標籤', '智庫', 'notion', 'obsidian', '整理'] },
  { tag: '#思維與策略', elementId: 'omni_govern', keywords: ['策略', '思維', '決策', '原則', '框架', '商業', '設計', '規劃', '管理', '模型'] },
  { tag: '#身心與心流', elementId: 'omni_emotion', keywords: ['心流', '情緒', '精力', '睡眠', '運動', '冥想', '休息', '習慣', '健康', '專注力'] },
  { tag: '#溝通與協作', elementId: 'omni_comm', keywords: ['溝通', '會議', '簡報', '寫作', '表達', '郵件', 'gmail', '團隊', '社群', '分享'] },
  { tag: '#創造與靈感', elementId: 'omni_create', keywords: ['創意', '靈感', '設計', '產品', '故事', '世界觀', '藝術', '構想', '原創'] },
  { tag: '#自我進化', elementId: 'omni_evolve', keywords: ['成長', '進化', '學習', '突破', '體悟', '迭代', '複利', '長期', '反脆弱'] },
];

export interface FormDefinition {
  readonly id: FormThemeId;
  readonly name: string;
  readonly label: string;
  readonly mode: string;
  readonly glyph: string;
  readonly accentHex: string;
}

export interface VirtueDefinition {
  readonly glyph: string;
  readonly label: string;
  readonly statKey: 'aegis' | 'balance' | 'stance' | 'wisdom';
}

export interface WorldviewDefinition {
  readonly id: WorldviewId;
  readonly name: string;
  readonly subtitle: string;
  readonly themeStyle: string;
  readonly baseName: string;
  readonly artifactCore: string;
  readonly resourceName: string;
  readonly debuffName: string;
  readonly companionName: string;
  readonly companionMotto: string;
  readonly companionGlyph: string;
  readonly companionTags: readonly string[];
  readonly dialogues: {
    readonly checkIn: string;
    readonly taskDone: string;
    readonly sealedComfort: string;
    readonly journalPrompt: string;
  };
  readonly forms: readonly FormDefinition[];
  readonly virtues: readonly VirtueDefinition[];
  readonly vocab: {
    readonly hub: string;
    readonly quests: string;
    readonly habits: string;
    readonly oaths: string;
    readonly chronicle: string;
    readonly seals: string;
    readonly checkin: string;
    readonly xp: string;
    readonly shards: string;
    readonly styx: string;
  };
  readonly rankTitles: readonly string[];
}

export interface SealItem {
  readonly short: string;
  readonly name: string;
  readonly glyph: string;
}

export interface SealCategory {
  readonly cat: string;
  readonly items: readonly SealItem[];
}

export interface CatalogItem {
  readonly id: string;
  readonly category: 'card' | 'artifact' | 'weapon' | 'achievement';
  readonly name: string;
  readonly rarity: Rarity;
  readonly cardType?: string;
  readonly faction?: string;
  readonly manaCost?: number;
  readonly attack?: number;
  readonly health?: number;
  readonly keywords?: readonly string[];
  readonly rulesText?: string;
  readonly productivityBuff?: string;
  readonly flavorText: string;
}

export interface BuildingDef {
  readonly code: string;
  readonly name: string;
  readonly glyph: string;
  readonly desc: string;
  readonly bonusLabel: string;
  readonly baseCost: number;
}

export interface SkillDef {
  readonly code: string;
  readonly name: string;
  readonly glyph: string;
  readonly element: string;
  readonly desc: string;
}

export interface AchievementDef {
  readonly code: string;
  readonly name: string;
  readonly glyph: string;
  readonly rarity: Rarity;
  readonly conditionText: string;
  readonly rewardTitle?: string;
  readonly rewardShards: number;
}

export interface QuestTemplate {
  readonly id: string;
  readonly label: string;
  readonly title: string;
  readonly description: string;
  readonly xp: number;
  readonly steps: readonly string[];
}

export const CHRONICLE_ENVIRONMENTS = [
  { id: 'solar', label: '☀ 日冕', full: '☀ 日冕高能' },
  { id: 'flow', label: '≈ 心流', full: '≈ 心流航道' },
  { id: 'stealth', label: '☾ 潛行', full: '☾ 零度潛行' },
  { id: 'sanctuary', label: '🍃 休憩', full: '🍃 聖域休憩' },
] as const;

export const QUEST_TEMPLATES: readonly QuestTemplate[] = [
  {
    id: 'plan',
    label: '完成企劃書定版與歸檔校對',
    title: '完成企劃書定版與歸檔校對',
    description: '核對所有章節編號與日期標籤，確認原檔備份。',
    xp: 75,
    steps: ['核對目錄與頁碼', '檢查關鍵數據與圖表', '匯出最終版並雲端歸檔'],
  },
  {
    id: 'journal',
    label: '撰寫今日主堡日誌與復盤洞察',
    title: '撰寫今日主堡日誌與復盤洞察',
    description: '記錄今日最重要的 1 項突破與 1 個待改善訊號。',
    xp: 50,
    steps: ['回顧今日關鍵送達', '記錄 1 條洞察並封存記憶琥珀'],
  },
  {
    id: 'train',
    label: '核心體能遠征 30 分鐘（姿態強化）',
    title: '核心體能遠征 30 分鐘',
    description: '完成熱身、主訓練與收操拉筋。',
    xp: 50,
    steps: ['5 分鐘動態暖身', '20 分鐘核心循環', '5 分鐘伸展收操'],
  },
  {
    id: 'clear',
    label: '清理冥河登記處（逾期任務封緘解除）',
    title: '清理冥河登記處（逾期任務封緘解除）',
    description: '挑選 1 件拖延最久的任務，立即執行 15 分鐘。',
    xp: 100,
    steps: ['打開冥河名冊挑選 1 項', '啟動 15 分鐘專注衝刺', '記錄最小推進成果'],
  },
];

export const WORLDVIEWS: Record<WorldviewId, WorldviewDefinition> = {
  'omnikey-origin': {
    id: 'omnikey-origin',
    name: '萬能元鑰・始源',
    subtitle: 'OMNI-KEY · CITADEL HUB',
    themeStyle: '新藝術羊皮紙 × 奧林匹斯神使網絡',
    baseName: '主堡中樞',
    artifactCore: '萬能元鑰核心 (OMNI-CORE-01)',
    resourceName: '原初數據碎片',
    debuffName: '封緘',
    companionName: '荷米斯 · 維度信使',
    companionMotto: '「SEAL & DELIVER｜送達者方可開啟」',
    companionGlyph: '⚿',
    companionTags: ['#萬能精靈', '#俐落策略', '#溫柔守護', '#零延遲送達'],
    dialogues: {
      checkIn: '早安，維度信使。主堡燈塔已校準，今天的第一封加密特急件準備好了嗎？',
      taskDone: '簽收完畢！這份真相已準時送達主堡，元鑰共鳴值正在上升。',
      sealedComfort: '別擔心，封緘只會暫緩腳步，不會抹消努力。連續兩次封緘後，第三回合會自動免疫解除！',
      journalPrompt: '今日遠征進入結算，要把關鍵突破與洞察封存成記憶琥珀嗎？',
    },
    forms: [
      { id: 'platinum', name: '標準特派', label: '形態：白金碧藍・標準特派', mode: '日常執行與清單清理', glyph: '⚿', accentHex: '#00a8c6' },
      { id: 'silver', name: '零度潛行', label: '形態：純白銀階・零度潛行', mode: '深度專注 / 番茄鐘勿擾', glyph: '🗡️', accentHex: '#6b7280' },
      { id: 'auric', name: '神官律法', label: '形態：純白耀金・神官律法', mode: '公開發表 / 會議與決策', glyph: '☀', accentHex: '#d97706' },
      { id: 'urban', name: '便服調查', label: '形態：墨綠深褐・便服調查', mode: '學習探索 / 復盤與休憩', glyph: '🧭', accentHex: '#1e3a2f' },
    ],
    virtues: [
      { glyph: '🛡️', label: '埃癸斯', statKey: 'aegis' },
      { glyph: '⚖', label: '天秤', statKey: 'balance' },
      { glyph: '💧', label: '姿態', statKey: 'stance' },
      { glyph: '🦉', label: '智庫', statKey: 'wisdom' },
    ],
    vocab: {
      hub: '主堡中樞',
      quests: '特急件',
      habits: '姿態連鎖',
      oaths: '奉獻契約',
      chronicle: '主堡日誌',
      seals: '聖典寶庫',
      checkin: '每日燈塔校準',
      xp: 'XP',
      shards: '碎片',
      styx: '冥河登記',
    },
    rankTitles: ['見習信使', '標準特派', '銀翼密使', '耀金神官', '奧林匹斯仲裁者', '萬能元鑰主宰'],
  },
  cultivation_default: {
    id: 'cultivation_default',
    name: '太虛修仙錄：逆天成道',
    subtitle: 'TAIXU · CAVE ABODE',
    themeStyle: '水墨山水 × 仙俠玄幻',
    baseName: '洞府中樞',
    artifactCore: '太虛道種 (TAIXU-SEED-01)',
    resourceName: '先天道韻碎片',
    debuffName: '心魔',
    companionName: '青鸞 · 靈鶴精靈',
    companionMotto: '「順天修身，逆天成道」',
    companionGlyph: '🪶',
    companionTags: ['#溫柔鼓勵', '#仙風道骨', '#耐心引導', '#平靜陪伴'],
    dialogues: {
      checkIn: '道友早安，洞府靈氣已校準，今日的第一道功課準備開始了嗎？',
      taskDone: '功成！此番修行已圓滿達成，道行精進不少。',
      sealedComfort: '莫急，心魔只會拖慢修行，不會斷絕道途。休息片刻，第三回合自會消散。',
      journalPrompt: '今日修行進入結算，要將體悟封存進洞府日誌嗎？',
    },
    forms: [
      { id: 'platinum', name: '日常修行', label: '形態：青翠道袍・日常修行', mode: '日常執行與清單清理', glyph: '☯', accentHex: '#00a8c6' },
      { id: 'silver', name: '閉關潛修', label: '形態：玄霜靜室・閉關潛修', mode: '深度專注 / 番茄鐘勿擾', glyph: '🗡️', accentHex: '#6b7280' },
      { id: 'auric', name: '論道講法', label: '形態：紫金丹鼎・論道講法', mode: '公開發表 / 會議與決策', glyph: '☀', accentHex: '#d97706' },
      { id: 'urban', name: '雲遊探索', label: '形態：山林行腳・雲遊探索', mode: '學習探索 / 復盤與休憩', glyph: '🧭', accentHex: '#1e3a2f' },
    ],
    virtues: [
      { glyph: '🛡️', label: '護道', statKey: 'aegis' },
      { glyph: '⚖', label: '心境', statKey: 'balance' },
      { glyph: '💧', label: '氣脈', statKey: 'stance' },
      { glyph: '🦉', label: '悟性', statKey: 'wisdom' },
    ],
    vocab: {
      hub: '洞府中樞',
      quests: '修行任務',
      habits: '功法連鎖',
      oaths: '大道誓約',
      chronicle: '洞府日誌',
      seals: '道藏寶庫',
      checkin: '每日洞府校準',
      xp: '道行',
      shards: '道韻',
      styx: '輪迴暫存',
    },
    rankTitles: ['初窺門徑', '築基成功', '金丹大成', '元嬰出竅', '化神通天', '太虛道尊'],
  },
  magic_academy_default: {
    id: 'magic_academy_default',
    name: '星輝魔法學院：秘法紀元',
    subtitle: 'STAR TOWER · ARCANE HUB',
    themeStyle: '哥德式城堡 × 星光魔法',
    baseName: '星塔中樞',
    artifactCore: '星核法典 (STAR-CODEX-01)',
    resourceName: '星輝碎片',
    debuffName: '咒縛',
    companionName: '露娜 · 星靈精靈',
    companionMotto: '「以秩序編織星辰，以知識驅散混沌」',
    companionGlyph: '✦',
    companionTags: ['#理性數據派', '#嚴謹', '#冷靜分析', '#策略陪伴'],
    dialogues: {
      checkIn: '早安，學員。星塔魔力已校準，今日的第一道咒文準備好了嗎？',
      taskDone: '咒文完成！此項秘法已成功釋放，魔力共振穩定提升。',
      sealedComfort: '別擔心，咒縛只會拖慢施法，不會取消成功。休息一下，第三回合自動免疫。',
      journalPrompt: '今日的魔法研究進入結算，要將體悟封存進星塔日誌嗎？',
    },
    forms: [
      { id: 'platinum', name: '一般施法', label: '形態：星藍法袍・一般施法', mode: '日常執行與清單清理', glyph: '✦', accentHex: '#00a8c6' },
      { id: 'silver', name: '深度冥想', label: '形態：銀月靜默・深度冥想', mode: '深度專注 / 番茄鐘勿擾', glyph: '☾', accentHex: '#6b7280' },
      { id: 'auric', name: '公開演示', label: '形態：輝金法典・公開演示', mode: '公開發表 / 會議與決策', glyph: '☀', accentHex: '#d97706' },
      { id: 'urban', name: '探索研究', label: '形態：秘林行者・探索研究', mode: '學習探索 / 復盤與休憩', glyph: '🧭', accentHex: '#1e3a2f' },
    ],
    virtues: [
      { glyph: '🛡️', label: '結界', statKey: 'aegis' },
      { glyph: '⚖', label: '秩序', statKey: 'balance' },
      { glyph: '💧', label: '魔力', statKey: 'stance' },
      { glyph: '🦉', label: '秘知', statKey: 'wisdom' },
    ],
    vocab: {
      hub: '星塔中樞',
      quests: '秘法任務',
      habits: '咒文連鎖',
      oaths: '星辰誓約',
      chronicle: '星塔日誌',
      seals: '秘法寶庫',
      checkin: '每日星塔校準',
      xp: '魔力',
      shards: '星輝',
      styx: '星淵暫存',
    },
    rankTitles: ['初級學徒', '中級法師', '高級巫師', '大魔導師', '星輝賢者', '秘法紀元主宰'],
  },
};

export const WORLDVIEW_LIST: readonly WorldviewDefinition[] = [
  WORLDVIEWS['omnikey-origin'],
  WORLDVIEWS.cultivation_default,
  WORLDVIEWS.magic_academy_default,
];

// 48 枚雙環聖典印記（完整繼承自 omnikey_citadel_v3.html）
export const SEAL_GROUPS: readonly SealCategory[] = [
  {
    cat: '聖典權限・核心法則',
    items: [
      { short: '盾', name: '埃癸斯防線', glyph: '🛡️' },
      { short: '星', name: '北極星標', glyph: '✦' },
      { short: '冠', name: '神王裁決', glyph: '♛' },
      { short: '桂冠', name: '榮譽簽收', glyph: '🌿' },
      { short: '天秤', name: '天秤協議', glyph: '⚖' },
      { short: '印', name: '封緘解除', glyph: '◈' },
      { short: '迴圈', name: '永續迴圈', glyph: '∞' },
      { short: '特等', name: '聖典印記・特等', glyph: '✪' },
    ],
  },
  {
    cat: '姿態連鎖・能量核心',
    items: [
      { short: '心', name: '主堡脈動', glyph: '♥' },
      { short: '火', name: '過載衝刺', glyph: '🔥' },
      { short: '水', name: '深海校準', glyph: '💧' },
      { short: '突進', name: '極速突進', glyph: '⚡' },
      { short: '巡航', name: '巡航步調', glyph: '👣' },
      { short: '強化', name: '裝甲強化', glyph: '▲' },
      { short: '修復', name: '聖火修復', glyph: '✚' },
      { short: '歸零', name: '姿態歸零', glyph: '☯' },
    ],
  },
  {
    cat: '星辰智庫・數據解析',
    items: [
      { short: '典籍', name: '奧林匹斯典籍', glyph: '📖' },
      { short: '卷宗', name: '加密卷宗', glyph: '📜' },
      { short: '掃描', name: '戰術掃描', glyph: '◎' },
      { short: '銘刻', name: '日誌銘刻', glyph: '✒' },
      { short: '導航', name: '維度導航', glyph: '🧭' },
      { short: '運算', name: '全息運算', glyph: '⌘' },
      { short: '共鳴', name: '靈感共鳴', glyph: '✧' },
      { short: '調查', name: '密探調查', glyph: '⌕' },
    ],
  },
  {
    cat: '戰場環境・維度象限',
    items: [
      { short: '日', name: '日冕高能', glyph: '☀' },
      { short: '月', name: '零度潛行', glyph: '☾' },
      { short: '葉', name: '聖域休憩', glyph: '🍃' },
      { short: '山', name: '絕對壁壘', glyph: '⛰' },
      { short: '河', name: '心流航道', glyph: '≈' },
      { short: '風', name: '水星順風', glyph: '〰' },
      { short: '雷', name: '高壓裁決', glyph: '⟱' },
      { short: '冰', name: '靜默冷凍', glyph: '❄' },
    ],
  },
  {
    cat: '加密特急件・時空調度',
    items: [
      { short: '鍛造', name: '核心鍛造', glyph: '⚒' },
      { short: '元鑰', name: '萬能元鑰', glyph: '⚿' },
      { short: '鎖定', name: '封緘鎖定', glyph: '🔒' },
      { short: '沙漏', name: '番茄遠征', glyph: '⧗' },
      { short: '排程', name: '燈塔排程', glyph: '◷' },
      { short: '鍊金', name: '視覺鍊金', glyph: '✎' },
      { short: '藍圖', name: '遠征藍圖', glyph: '⊞' },
      { short: '整備', name: '裝備整備', glyph: '⚙' },
    ],
  },
  {
    cat: '精神與情誼・奉獻契約',
    items: [
      { short: '契約', name: '奉獻契約', glyph: '❖' },
      { short: '星輝', name: '原初星輝', glyph: '✶' },
      { short: '同盟', name: '神域同盟', glyph: '⚯' },
      { short: '錨點', name: '時空錨點', glyph: '⚓' },
      { short: '調諧', name: '頻率調諧', glyph: '♪' },
      { short: '形態', name: '形態切換', glyph: '◈' },
      { short: '琥珀', name: '回憶琥珀', glyph: '✺' },
      { short: '慶典', name: '戰後慶典', glyph: '🏆' },
    ],
  },
];

// 維度檔案庫完整目錄（整合 schemas/collections_catalog.seed.json 與 omni_origin_rpg_demo.html）
export const COLLECTION_CATALOG: readonly CatalogItem[] = [
  {
    id: 'omni:OMNI-CORE-01',
    category: 'card',
    name: '萬能元鑰核心',
    rarity: 'SEC',
    cardType: '母牌 / JunAiKey',
    faction: '創世中樞',
    manaCost: 4,
    keywords: ['奉獻', '神器喚醒'],
    rulesText: '鑰匙形象母牌。透過現實生活中的【奉獻契約 (Devotion)】換取稀有神器與覺醒權限。',
    flavorText: '萬法歸一，送達者方可開啟。',
  },
  {
    id: 'courier:DC01-001',
    category: 'card',
    name: '標準特派·荷米斯',
    rarity: 'SSR',
    cardType: '隨從·神使',
    faction: '光輝陣營',
    manaCost: 3,
    attack: 3,
    health: 3,
    keywords: ['速攻', '先攻'],
    rulesText: '進場時，使對手手牌中費用最高的 1 張牌獲得【封緘 1】（下回合費用 +2）。',
    flavorText: '只要這座城市還有人等待真相，特快專遞就永遠不會打烊。',
  },
  {
    id: 'courier:DC01-002',
    category: 'card',
    name: '零度潛行·白銀荷米斯',
    rarity: 'SEC',
    cardType: '隨從·刺客',
    faction: '光輝陣營',
    manaCost: 5,
    attack: 5,
    health: 3,
    keywords: ['隱匿', '穿透'],
    rulesText: '攻擊時無視護甲與反擊。此卡在場時，敵方無法觸發【陷阱卡】。',
    flavorText: '在信號歸零的真空地帶，連影子都無法追上銀色刺針的軌跡。',
  },
  {
    id: 'courier:DC01-003',
    category: 'card',
    name: '耀金神官·使徒荷米斯',
    rarity: 'UR',
    cardType: '隨從·仲裁',
    faction: '光輝陣營',
    manaCost: 6,
    attack: 3,
    health: 7,
    keywords: ['律法仲裁'],
    rulesText: '進場：將敵方所有費用 ≤ 2 的隨從洗回牌庫，我方手牌法術費用 -1。回合結束：抽 2 張牌。',
    flavorText: '金線編織的不是裝飾，而是整座奧林匹斯網絡的底層律法。',
  },
  {
    id: 'courier:DC01-004',
    category: 'card',
    name: '便服巡行·調查員荷米斯',
    rarity: 'SR',
    cardType: '隨從·密探',
    faction: '光輝陣營',
    manaCost: 4,
    attack: 4,
    health: 4,
    keywords: ['情報複製'],
    rulesText: '進場：檢視對手手牌，複製其中 1 張法術加入手牌。每回合首次受到非致命傷時免疫並橫移 1 格。',
    flavorText: '第七裝甲連封鎖了運河大橋，但他們永遠查不到早班電車的乘客名單。',
  },
  {
    id: 'courier:DC01-011',
    category: 'card',
    name: '智略神盾·雅典娜',
    rarity: 'SSR',
    cardType: '隨從·指揮官',
    faction: '秩序陣營',
    manaCost: 5,
    attack: 2,
    health: 8,
    keywords: ['嘲諷', '光學偏折'],
    rulesText: '友方同排隨從受到的所有傷害 -2。每當敵方攻擊此卡後，對攻擊者造成等同於此卡當前護甲值的反傷。',
    flavorText: '戰術的最高境界，是在敵人扣下扳機前就已經算盡所有彈道。',
  },
  {
    id: 'courier:DC01-017',
    category: 'card',
    name: '輝耀狙擊·阿波羅',
    rarity: 'SSR',
    cardType: '隨從·射手',
    faction: '日光陣營',
    manaCost: 4,
    attack: 6,
    health: 2,
    keywords: ['遠程', '無傷反擊'],
    rulesText: '攻擊時不受反擊傷害，並對目標相鄰格位造成 2 點灼燒傷害。',
    flavorText: '只要信標亮起，三公里外的鐘樓頂端就是我的最佳狙擊點。',
  },
  {
    id: 'courier:DC01-008',
    category: 'card',
    name: '協議覆寫·四維同調',
    rarity: 'SR',
    cardType: '法術·調度',
    faction: '創世中樞',
    manaCost: 2,
    keywords: ['同調'],
    rulesText: '立即切換當前信使形態，並使本回合下一項特急件 XP 獎勵 +20%。',
    flavorText: '四重光譜在一瞬收束，所有雜訊歸於寂靜。',
  },
  {
    id: 'courier:DC01-009',
    category: 'card',
    name: '時空通關令：特急件',
    rarity: 'R',
    cardType: '法術·加速',
    faction: '光輝陣營',
    manaCost: 1,
    keywords: ['特急'],
    rulesText: '解除 1 項任務的【封緘】狀態，並額外獲得 5 枚原初數據碎片。',
    flavorText: '蓋上紅蠟印的那一刻，所有關卡自動讓道。',
  },
  {
    id: 'courier:DC01-014',
    category: 'card',
    name: '機械貓頭鷹：戰術掃描',
    rarity: 'R',
    cardType: '隨從·偵查',
    faction: '秩序陣營',
    manaCost: 2,
    attack: 1,
    health: 3,
    keywords: ['掃描'],
    rulesText: '檢視待辦清單中最容易完成的 1 個子步驟，協助快速啟動心流。',
    flavorText: '齒輪轉動的微響，是星辰智庫在黑暗中校準座標的訊號。',
  },
  {
    id: 'courier:DC01-023',
    category: 'card',
    name: '水星引航員',
    rarity: 'C',
    cardType: '隨從·引航',
    faction: '光輝陣營',
    manaCost: 1,
    attack: 2,
    health: 1,
    keywords: ['順風'],
    rulesText: '保持日常步調，每次完成小習慣時穩定累積基礎數據碎片。',
    flavorText: '每一條大航道，都始於第一個準點出發的早班信號。',
  },
  {
    id: 'item:DC01-006',
    category: 'artifact',
    name: '機密公事包：原初協議',
    rarity: 'SSR',
    cardType: '專屬寶具',
    productivityBuff: '每日完成 3 項加密特急件時，額外獲得 +10% XP 與 10 原初數據碎片。',
    flavorText: '箱蓋彈開的瞬間，整座城市的警報屏由赤紅轉為純青。',
  },
  {
    id: 'item:DC01-007',
    category: 'weapon',
    name: '純銀羽翼刺針手杖',
    rarity: 'SEC',
    cardType: '專屬武器',
    productivityBuff: '立即解除單一拖延任務的【封緘】狀態並維持完整 XP 獎勵。',
    flavorText: '沒有破空聲，也沒有火花；等警報響起時，切口早已凍結。',
  },
  {
    id: 'item:DC05-003',
    category: 'artifact',
    name: '永恆聖火提燈',
    rarity: 'SSR',
    cardType: '專屬聖物',
    productivityBuff: '中斷保護：當習慣連擊中斷 1 天時，自動維持【姿態連鎖】不歸零。',
    flavorText: '溫暖的光芒驅散了深海的寒意與暗網的陰霾，指引著迷途者的歸途。',
  },
  {
    id: 'item:DC01-013',
    category: 'weapon',
    name: '埃癸斯全息神盾',
    rarity: 'SSR',
    cardType: '專屬防具',
    productivityBuff: '解鎖防打斷護盾：專注期間阻擋雜訊提醒並將突發靈感轉存後場收件匣。',
    flavorText: '六角形力場折射的不只是光線，還有敵人徒勞無功的攻勢。',
  },
  {
    id: 'item:DC01-032',
    category: 'artifact',
    name: '光芒刻印金屬板',
    rarity: 'UR',
    cardType: '專屬聖物',
    productivityBuff: '解鎖智慧降費演算法：斷捨離 1 件瑣事時為最重任務減壓並額外 +15 碎片。',
    flavorText: '刻滿黃金律法代碼的懸浮聖典，每一道波紋都在改寫戰場的能量分配。',
  },
  {
    id: 'item:DC01-033',
    category: 'artifact',
    name: '萬用加密導航終端',
    rarity: 'SR',
    cardType: '專屬寶具',
    productivityBuff: '解鎖晨間預覽雷達：自動標出今日最難與最簡單各 1 件任務。',
    flavorText: '只要衛星地圖還在更新，第七裝甲連就永遠攔不住早班電車的路線。',
  },
  {
    id: 'item:EG01-015',
    category: 'artifact',
    name: '星軌校準羅盤：三重協議',
    rarity: 'UR',
    cardType: '專屬寶具',
    productivityBuff: '解鎖全神域跨界計分：完成任務加速觸發【維度同調 4】額外共鳴。',
    flavorText: '融合三大神域演算法的黃金羅盤，無論身處哪個維度都能指明正北航向。',
  },
  {
    id: 'item:OM01-002',
    category: 'weapon',
    name: '時間沙漏：熵增逆轉儀',
    rarity: 'UR',
    cardType: '專屬聖物',
    productivityBuff: '解鎖拖延時間回滾：將逾期封緘任務一鍵重置為「0 費 5 分鐘微任務」。',
    flavorText: '沙粒向上飄浮的瞬間，連光速信使的步伐也陷入了凝固的時空琥珀。',
  },
];

export const CITADEL_BUILDINGS: readonly BuildingDef[] = [
  {
    code: 'beacon-tower',
    name: '主堡燈塔',
    glyph: '🗼',
    desc: '提升每日校準獎勵與專注共鳴效率',
    bonusLabel: '每級簽到額外 +5 碎片',
    baseCost: 60,
  },
  {
    code: 'alchemy-forge',
    name: '熵減煉金爐',
    glyph: '⚗️',
    desc: '將日常碎片轉化為更高價值的元鑰共鳴',
    bonusLabel: '每級特急件額外 +5 XP',
    baseCost: 80,
  },
  {
    code: 'star-archive',
    name: '星辰智庫',
    glyph: '🏛️',
    desc: '封存記憶琥珀與萬能精靈體悟的神聖殿堂',
    bonusLabel: '每級日誌額外 +5 XP',
    baseCost: 70,
  },
  {
    code: 'aegis-wall',
    name: '埃癸斯防線',
    glyph: '🛡️',
    desc: '守護奉獻契約與姿態連鎖不輕易中斷',
    bonusLabel: '每級契約額外 +15 碎片',
    baseCost: 90,
  },
];

export const KEY_SKILLS: readonly SkillDef[] = [
  { code: 'deep-focus', name: '零度心流', glyph: '🗡️', element: '銀月', desc: '提升深度專注與番茄遠征的推進效率' },
  { code: 'swift-dispatch', name: '特急派送', glyph: '⚡', element: '碧藍', desc: '快速拆解任務子步驟並果斷簽收送達' },
  { code: 'devotion-seal', name: '奉獻誓言', glyph: '⚿', element: '耀金', desc: '強化長期承諾的意志力與兌現節奏' },
  { code: 'amber-insight', name: '琥珀復盤', glyph: '✒', element: '翠林', desc: '從每日日誌中萃取可複用的長期智慧' },
];

export const ACHIEVEMENT_DEFS: readonly AchievementDef[] = [
  {
    code: 'FIRST-DELIVERY',
    name: '初次送達',
    glyph: '📜',
    rarity: 'R',
    conditionText: '完成第 1 項加密特急件並簽收送達。',
    rewardTitle: '見習特快員',
    rewardShards: 30,
  },
  {
    code: 'AMBER-KEEPER',
    name: '琥珀守望者',
    glyph: '✒',
    rarity: 'SR',
    conditionText: '累計封存 3 篇主堡日誌記憶琥珀。',
    rewardTitle: '記憶編纂官',
    rewardShards: 50,
  },
  {
    code: 'OATH-FULFILLED',
    name: '契約兌現者',
    glyph: '⚿',
    rarity: 'SR',
    conditionText: '兌現至少 1 項奉獻契約。',
    rewardTitle: '誓約守護者',
    rewardShards: 60,
  },
  {
    code: 'SEAL-BREAKER-01',
    name: '破緘先驅',
    glyph: '◈',
    rarity: 'SR',
    conditionText: '從冥河登記處重新啟動契約或觸發封緘免疫保護並送達。',
    rewardTitle: '無聲簽收者',
    rewardShards: 150,
  },
  {
    code: 'ARCHIVE-COLLECTOR',
    name: '維度收藏家',
    glyph: '✪',
    rarity: 'SSR',
    conditionText: '在維度檔案庫中收集 5 種以上不同卡牌或寶具。',
    rewardTitle: '檔案庫典藏師',
    rewardShards: 100,
  },
  {
    code: 'OMNI-BRAIN-01',
    name: '萬能智庫建構者',
    glyph: '🧠',
    rarity: 'SSR',
    conditionText: '在萬能筆記 OmniNote 編撰至少 2 篇知識筆記並標記萬能標籤。',
    rewardTitle: '第二大腦領航員',
    rewardShards: 120,
  },
  {
    code: 'CENTURY-COURIER-01',
    name: '百封特急件',
    glyph: '🏆',
    rarity: 'UR',
    conditionText: '累計送達 100 項現實生產力特急件。',
    rewardTitle: '耀金神官・滿印傳說',
    rewardShards: 300,
  },
];
