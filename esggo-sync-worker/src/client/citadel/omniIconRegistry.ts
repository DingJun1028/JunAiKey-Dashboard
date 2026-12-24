import type { CitadelLocale } from '../citadelI18n';

export type OmniIconGroup = 'nav' | 'quest' | 'brain' | 'rune' | 'system';

export type OmniIconName =
  // 1. 導覽與主控 (nav)
  | 'icon-nav-hub'
  | 'icon-nav-quests'
  | 'icon-nav-oaths'
  | 'icon-nav-brain'
  | 'icon-nav-vault'
  | 'icon-cmd-palette'
  | 'icon-deck-toggle'
  // 2. 任務與專注 (quest)
  | 'icon-quest-deliver'
  | 'icon-quest-seal'
  | 'icon-quest-unseal'
  | 'icon-habit-checkin'
  | 'icon-focus-play'
  | 'icon-focus-pause'
  | 'icon-focus-complete'
  | 'icon-oath-share'
  | 'icon-tcg-draw'
  | 'icon-tcg-engage'
  | 'icon-tcg-artifact'
  | 'icon-tcg-rollback'
  | 'icon-star-chart'
  | 'icon-idle-domains'
  // 3. 智庫與煉金 (brain)
  | 'icon-note-compile'
  | 'icon-spark-capture'
  | 'icon-spark-promote'
  | 'icon-spark-alchemize'
  | 'icon-spark-archive'
  | 'icon-gennie-ask'
  | 'icon-echo-refresh'
  | 'icon-ai-strategy'
  | 'icon-ai-next'
  | 'icon-ai-settlement'
  | 'icon-ai-card'
  // 4. 符文與內核 (rune)
  | 'icon-rune-sockets'
  | 'icon-rune-invoke'
  | 'icon-rune-launch'
  | 'icon-kernel-organize'
  | 'icon-kernel-lock'
  | 'icon-layout-lock'
  | 'icon-wuzi-books'
  // 5. 系統與設定 (system)
  | 'icon-backup-export'
  | 'icon-backup-import'
  | 'icon-sound-on'
  | 'icon-sound-off'
  | 'icon-lang-switch'
  | 'icon-workbench'
  | 'icon-playmat-view'
  | 'icon-battle-card'
  | 'icon-difficulty'
  | 'icon-icon-help'
  | 'icon-delete';

export interface OmniIconMeta {
  readonly id: OmniIconName;
  readonly group: OmniIconGroup;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly descZh: string;
  readonly descEn: string;
  readonly locationZh: string;
  readonly locationEn: string;
  readonly statesZh: string;
  readonly statesEn: string;
  readonly aliases: string;
  readonly danger?: boolean;
}

export const OMNI_ICON_GROUPS: readonly {
  readonly id: OmniIconGroup;
  readonly labelZh: string;
  readonly labelEn: string;
}[] = [
  { id: 'nav', labelZh: '導覽與主控', labelEn: 'Navigation' },
  { id: 'quest', labelZh: '任務與專注', labelEn: 'Quests & Focus' },
  { id: 'brain', labelZh: '智庫與煉金', labelEn: 'Brain & Alchemy' },
  { id: 'rune', labelZh: '符文與內核', labelEn: 'Runes & Kernel' },
  { id: 'system', labelZh: '系統與設定', labelEn: 'System' },
];

export const OMNI_ICON_REGISTRY: readonly OmniIconMeta[] = [
  // ---- 1. nav (7) ----
  {
    id: 'icon-nav-hub',
    group: 'nav',
    labelZh: '主堡中樞',
    labelEn: 'Citadel Hub',
    descZh: '檢視精靈形態、美德環、每日校準與核心捷徑',
    descEn: 'View Gennie form, virtues, daily check-in, and quick entries',
    locationZh: '底部導覽列左一',
    locationEn: 'Bottom Nav #1',
    statesZh: '常態 / 選定填滿',
    statesEn: 'Normal / Active',
    aliases: 'hub citadel home 主堡 首頁',
  },
  {
    id: 'icon-nav-quests',
    group: 'nav',
    labelZh: '特急件',
    labelEn: 'Quests',
    descZh: '管理待送達任務、多步驟進度與每日習慣連鎖',
    descEn: 'Manage quests, checklists, and daily habit streaks',
    locationZh: '底部導覽列左二',
    locationEn: 'Bottom Nav #2',
    statesZh: '常態 / 選定填滿',
    statesEn: 'Normal / Active',
    aliases: 'quest task habit 任務 習慣',
  },
  {
    id: 'icon-nav-oaths',
    group: 'nav',
    labelZh: '奉獻契約',
    labelEn: 'Oaths',
    descZh: '立約、兌現、冥河破緘與維度見證公開分享',
    descEn: 'Create, fulfill, revive, and share commitment oaths',
    locationZh: '底部導覽列中央',
    locationEn: 'Bottom Nav #3',
    statesZh: '常態 / 選定填滿',
    statesEn: 'Normal / Active',
    aliases: 'oath commitment vow 誓約 承諾',
  },
  {
    id: 'icon-nav-brain',
    group: 'nav',
    labelZh: '萬能智庫',
    labelEn: 'OmniNote Brain',
    descZh: '開啟萬能筆記 AI 編撰器、#OmniTag 與知識分身',
    descEn: 'Open OmniNote AI compiler, #OmniTag, and knowledge clone',
    locationZh: '底部導覽列右二',
    locationEn: 'Bottom Nav #4',
    statesZh: '常態 / 選定填滿',
    statesEn: 'Normal / Active',
    aliases: 'note brain chronicle 筆記 第二大腦 日誌',
  },
  {
    id: 'icon-nav-vault',
    group: 'nav',
    labelZh: '聖典寶庫',
    labelEn: 'Vault & Runes',
    descZh: '配置異界符文插槽、48 印記、抽卡圖鑑與建設成就',
    descEn: 'Configure Otherworld Runes, 48 seals, gacha, and citadel buildings',
    locationZh: '底部導覽列右一',
    locationEn: 'Bottom Nav #5',
    statesZh: '常態 / 選定填滿',
    statesEn: 'Normal / Active',
    aliases: 'vault rune seal gacha 寶庫 符文 印記',
  },
  {
    id: 'icon-cmd-palette',
    group: 'nav',
    labelZh: '快速指令面板',
    labelEn: 'Command Palette',
    descZh: '開啟 ⌘K / Ctrl+K 鍵盤指令搜尋與全站快速動作',
    descEn: 'Open ⌘K / Ctrl+K command search and quick actions',
    locationZh: '頂部工具列',
    locationEn: 'Top Toolbar',
    statesZh: '常態 / 展開態',
    statesEn: 'Normal / Expanded',
    aliases: 'command search palette cmd k 指令 搜尋',
  },
  {
    id: 'icon-deck-toggle',
    group: 'nav',
    labelZh: '精靈指揮儀',
    labelEn: 'Command Deck',
    descZh: '在行動裝置展開或收合萬能精靈三透鏡指揮儀',
    descEn: 'Expand or collapse the 3-lens OmniGennie command deck on mobile',
    locationZh: '行動版中樞面板',
    locationEn: 'Mobile Hub',
    statesZh: '收合 / 展開態',
    statesEn: 'Collapsed / Expanded',
    aliases: 'deck drawer panel mobile 指揮儀 面板',
  },

  // ---- 2. quest (8) ----
  {
    id: 'icon-quest-deliver',
    group: 'quest',
    labelZh: '簽收送達',
    labelEn: 'Deliver Quest',
    descZh: '完成特急件或兌現契約並領取經驗、碎片與共鳴獎勵',
    descEn: 'Complete quest or fulfill oath to claim XP and shard rewards',
    locationZh: '任務卡 / 契約卡列',
    locationEn: 'Quest / Oath Row',
    statesZh: '主行動 / 完成回饋',
    statesEn: 'Primary / Done',
    aliases: 'complete done check fulfill 完成 兌現',
  },
  {
    id: 'icon-quest-seal',
    group: 'quest',
    labelZh: '暫緩封印',
    labelEn: 'Seal / Defer',
    descZh: '暫緩任務或將契約移入冥河待日後破緘重啟',
    descEn: 'Defer quest or move oath to Styx for later revival',
    locationZh: '任務卡 / 契約卡列',
    locationEn: 'Quest / Oath Row',
    statesZh: '常態 / 封印態',
    statesEn: 'Normal / Sealed',
    aliases: 'delay pause styx defer 延後 冥河',
  },
  {
    id: 'icon-quest-unseal',
    group: 'quest',
    labelZh: '純銀破緘',
    labelEn: 'Silver Cane Unseal',
    descZh: '發動純銀羽翼刺針手杖每週破緘並額外獲得碎片',
    descEn: 'Trigger Silver Cane weekly unseal skill with bonus shards',
    locationZh: '已封印任務列',
    locationEn: 'Sealed Quest Row',
    statesZh: '就緒 / 冷卻停用',
    statesEn: 'Ready / Cooldown',
    aliases: 'cane unseal revive skill 破緘 復活',
  },
  {
    id: 'icon-habit-checkin',
    group: 'quest',
    labelZh: '習慣打卡',
    labelEn: 'Habit Check-in',
    descZh: '完成今日姿態連鎖打卡，累積連續天數與聖火加成',
    descEn: 'Check in daily habit to extend streak and earn XP',
    locationZh: '姿態連鎖列表',
    locationEn: 'Habits List',
    statesZh: '未打卡 / 今日已打填滿',
    statesEn: 'Pending / Checked',
    aliases: 'habit streak checkin 打卡 連鎖',
  },
  {
    id: 'icon-focus-play',
    group: 'quest',
    labelZh: '開始番茄遠征',
    labelEn: 'Start Pomodoro',
    descZh: '啟動或繼續專注倒數計時器',
    descEn: 'Start or resume the focus expedition timer',
    locationZh: '指揮儀・精靈透鏡',
    locationEn: 'Deck · Gennie Lens',
    statesZh: '常態 / 進行中',
    statesEn: 'Idle / Running',
    aliases: 'play start timer pomodoro 播放 專注',
  },
  {
    id: 'icon-focus-pause',
    group: 'quest',
    labelZh: '暫停番茄遠征',
    labelEn: 'Pause Pomodoro',
    descZh: '暫停專注計時並保留剩餘進度',
    descEn: 'Pause focus timer while keeping remaining progress',
    locationZh: '指揮儀・精靈透鏡',
    locationEn: 'Deck · Gennie Lens',
    statesZh: '進行中顯示',
    statesEn: 'Running only',
    aliases: 'pause timer pomodoro 暫停 計時',
  },
  {
    id: 'icon-focus-complete',
    group: 'quest',
    labelZh: '結算專注獎勵',
    labelEn: 'Claim Focus Reward',
    descZh: '立即結算本輪專注遠征並發放經驗與精靈共鳴',
    descEn: 'Finish focus expedition and claim XP and gennie resonance',
    locationZh: '指揮儀・精靈透鏡',
    locationEn: 'Deck · Gennie Lens',
    statesZh: '常態 / 完成回饋',
    statesEn: 'Normal / Done',
    aliases: 'finish claim pomodoro 結算 獎勵',
  },
  {
    id: 'icon-oath-share',
    group: 'quest',
    labelZh: '維度見證分享',
    labelEn: 'Share Witness',
    descZh: '公開發佈契約至維度見證板接受見證加持',
    descEn: 'Publish oath to community witness board',
    locationZh: '奉獻契約列',
    locationEn: 'Oath Row',
    statesZh: '常態 / 已分享選定',
    statesEn: 'Normal / Shared',
    aliases: 'share witness community 分享 見證',
  },
  {
    id: 'icon-tcg-draw',
    group: 'quest',
    labelZh: '晨間戰場抽牌',
    labelEn: 'Draw Daily Battlefield',
    descZh: '抽取今日戰場環境卡與 3 張策略破局手牌，決定當日節奏',
    descEn: 'Draw daily Battlefield Environment card and 3 Strategy Hand cards',
    locationZh: '戰場環境橫幅',
    locationEn: 'Battlefield Banner',
    statesZh: '常態 / 重抽回饋',
    statesEn: 'Normal / Reroll',
    aliases: 'draw card tcg env hand 抽牌 環境 手牌',
  },
  {
    id: 'icon-tcg-engage',
    group: 'quest',
    labelZh: '出牌遭遇對決',
    labelEn: 'Engage Duel',
    descZh: '發起雙向出牌遭遇戰：以今日策略手牌反制系統阻礙牌',
    descEn: 'Start dynamic encounter duel to counter enemy obstacles with strategy cards',
    locationZh: '2×3 戰術格位 / 任務卡列',
    locationEn: '2x3 Battlefield / Quest Row',
    statesZh: '主行動 / 破局回饋',
    statesEn: 'Primary / Countered',
    aliases: 'engage duel battle card 迎戰 對決 出牌',
  },
  {
    id: 'icon-tcg-artifact',
    group: 'quest',
    labelZh: '裝備專屬神器',
    labelEn: 'Equip Artifact',
    descZh: '切換武器槽或寶具聖物槽神器，即時解鎖並改寫系統功能',
    descEn: 'Swap Weapon or Relic artifact to unlock real app UI capabilities',
    locationZh: '主堡神器槽 / 神器圖鑑庫',
    locationEn: 'Hub Artifact Slot / Vault',
    statesZh: '未裝 / 已裝備選定',
    statesEn: 'Empty / Equipped',
    aliases: 'artifact weapon relic equip 神器 武器 裝備',
  },
  {
    id: 'icon-tcg-rollback',
    group: 'quest',
    labelZh: '時間沙漏回滾',
    labelEn: 'Hourglass Rollback',
    descZh: '裝備【時間沙漏】解鎖：將逾期任務重置為 0 費 5 分鐘微任務',
    descEn: 'Unlocked by OM01-002 Hourglass: reset overdue quest to 0-cost 5-min micro-quest',
    locationZh: '逾期任務操作列',
    locationEn: 'Overdue Quest Row',
    statesZh: '裝備解鎖顯示',
    statesEn: 'Artifact Unlocked',
    aliases: 'hourglass rollback reset 5min 時間沙漏 回滾',
  },
  {
    id: 'icon-star-chart',
    group: 'quest',
    labelZh: '英雄星盤與血誓',
    labelEn: 'Hero Star Chart & Oath',
    descZh: '開啟四大神域五大陣營 60 技能三系星盤、主神供養與盟軍陣營旗血誓化身',
    descEn: 'Open 4-realm 5-faction 60-skill Star Charts, Deity Offering & Ally Blood Oath',
    locationZh: '頂部工具列 / 主堡中樞星盤膠囊',
    locationEn: 'Top Toolbar / Hub Astrolabe Pill',
    statesZh: '常態 / 展開態',
    statesEn: 'Normal / Open',
    aliases: 'star chart astrolabe hero oath banner 星盤 血誓 陣營旗 主神',
  },
  {
    id: 'icon-idle-domains',
    group: 'quest',
    labelZh: '四大神域被動建設',
    labelEn: '4 Idle Domains',
    descZh: '收割與升級奧林匹斯燈塔、瓦爾哈拉反應爐、星辰方尖碑與高天原鳥居離線產出',
    descEn: 'Collect and upgrade 4 Great Realm idle buildings & offline cruise rewards',
    locationZh: '主堡中樞神域建設卡',
    locationEn: 'Hub Idle Domains Card',
    statesZh: '巡航中 / 可升級',
    statesEn: 'Cruising / Upgradeable',
    aliases: 'idle domain afk beacon reactor obelisk torii 神域 建設 放置 離線',
  },

  // ---- 3. brain (11) ----
  {
    id: 'icon-note-compile',
    group: 'brain',
    labelZh: 'AI 編撰整理',
    labelEn: 'AI Compile Note',
    descZh: '自動擷取文章標題、濃縮知識片段並配對 #OmniTag',
    descEn: 'Auto-extract title, distill knowledge snippets, and match #OmniTag',
    locationZh: '萬能筆記編撰器',
    locationEn: 'OmniNote Compiler',
    statesZh: '常態 / 編撰進行中',
    statesEn: 'Normal / Compiling',
    aliases: 'compile ai note omninote 編撰 整理',
  },
  {
    id: 'icon-spark-capture',
    group: 'brain',
    labelZh: '投入靈感',
    labelEn: 'Capture Spark',
    descZh: '將一閃而過的想法快速投入熵減煉金爐',
    descEn: 'Capture fleeting idea into the Entropy Alchemy Furnace',
    locationZh: '指揮儀・內核煉金透鏡',
    locationEn: 'Deck · Kernel Lens',
    statesZh: '常態 / 空輸入停用',
    statesEn: 'Normal / Disabled',
    aliases: 'spark capture idea add 靈感 新增',
  },
  {
    id: 'icon-spark-promote',
    group: 'brain',
    labelZh: '轉為特急件',
    labelEn: 'Promote to Quest',
    descZh: '將靈感或知識片段一鍵升級為待送達任務',
    descEn: 'Convert spark or knowledge snippet into an actionable quest',
    locationZh: '煉金爐 / 萬能筆記片段',
    locationEn: 'Alchemy / OmniNote Snippet',
    statesZh: '常態',
    statesEn: 'Normal',
    aliases: 'promote quest task lightning 轉任務',
  },
  {
    id: 'icon-spark-alchemize',
    group: 'brain',
    labelZh: '煉成知識卡',
    labelEn: 'Alchemize Card',
    descZh: '將靈感或片段精煉為永久知識卡並獲得元素成長',
    descEn: 'Distill spark or snippet into a permanent knowledge card',
    locationZh: '煉金爐 / 萬能筆記片段',
    locationEn: 'Alchemy / OmniNote Snippet',
    statesZh: '常態',
    statesEn: 'Normal',
    aliases: 'card alchemy knowledge 知識卡 煉金',
  },
  {
    id: 'icon-spark-archive',
    group: 'brain',
    labelZh: '熵減歸檔',
    labelEn: 'Entropy Archive',
    descZh: '溫和封存不再急迫的靈感並回收少量碎片',
    descEn: 'Gently archive low-priority spark and reclaim shards',
    locationZh: '熵減煉金爐列',
    locationEn: 'Alchemy Furnace Row',
    statesZh: '常態',
    statesEn: 'Normal',
    aliases: 'archive clean entropy 歸檔 封存',
  },
  {
    id: 'icon-gennie-ask',
    group: 'brain',
    labelZh: '詢問萬能精靈',
    labelEn: 'Ask OmniGennie',
    descZh: '向萬能精靈或第二大腦知識分身發送提問',
    descEn: 'Send prompt to OmniGennie or Second Brain Knowledge Clone',
    locationZh: '指揮儀 AI 對話 / 分身問答',
    locationEn: 'Gennie Chat / Clone Q&A',
    statesZh: '常態 / 思考進行中',
    statesEn: 'Normal / Thinking',
    aliases: 'ask send chat ai 詢問 發送',
  },
  {
    id: 'icon-echo-refresh',
    group: 'brain',
    labelZh: '重抽時空迴聲',
    labelEn: 'Refresh Echo',
    descZh: '重新召喚一則過去封存的知識卡、體悟或記憶琥珀',
    descEn: 'Recall another past knowledge card, insight, or chronicle',
    locationZh: '指揮儀・精靈透鏡',
    locationEn: 'Deck · Gennie Lens',
    statesZh: '常態',
    statesEn: 'Normal',
    aliases: 'echo recall refresh memory 迴聲 重抽',
  },
  {
    id: 'icon-ai-strategy',
    group: 'brain',
    labelZh: '精靈最佳策略',
    labelEn: 'AI Best Strategy',
    descZh: '讓萬能精靈依全系統即時態勢診斷並輸出當下最佳戰術策略',
    descEn: 'Have OmniGennie compute the highest-ROI strategy across all subsystems',
    locationZh: '指揮儀・萬能精靈全盤戰術雷達',
    locationEn: 'Deck · OmniGennie Tactical Radar',
    statesZh: '常態 / 即時推演',
    statesEn: 'Normal / Instant',
    aliases: 'ai strategy radar tactic best 策略 最佳 雷達',
  },
  {
    id: 'icon-ai-next',
    group: 'brain',
    labelZh: '精靈提示下一步',
    labelEn: 'AI Next Step',
    descZh: '依優先順序條列當下最該立即執行的 Top 5 下一步行動清單',
    descEn: 'List prioritized Top 5 next actionable steps right now',
    locationZh: '指揮儀・萬能精靈全盤戰術雷達',
    locationEn: 'Deck · OmniGennie Tactical Radar',
    statesZh: '常態 / 即時推演',
    statesEn: 'Normal / Instant',
    aliases: 'ai next step action todo 下一步 建議 提示',
  },
  {
    id: 'icon-ai-settlement',
    group: 'brain',
    labelZh: '精靈全盤戰況結算',
    labelEn: 'AI Settlement Report',
    descZh: '彙整等級、五大素質、雙星盤、雙能量、四大神域與任務的完整戰況結算報告',
    descEn: 'Generate a complete structured settlement across stats, Star Charts, energy & domains',
    locationZh: '指揮儀・萬能精靈全盤戰術雷達',
    locationEn: 'Deck · OmniGennie Tactical Radar',
    statesZh: '常態 / 報告生成',
    statesEn: 'Normal / Report',
    aliases: 'ai settlement report summary stats 結算 戰報 統計',
  },
  {
    id: 'icon-ai-card',
    group: 'brain',
    labelZh: '萬能卡牌深度解析',
    labelEn: 'AI Card Analyzer',
    descZh: '解析輸入卡名或卡號（或自動解析當前環境＋手牌＋神器＋主神星盤）的實戰連攜',
    descEn: 'Analyze any Hero, Strategy, Artifact, Env, Obstacle or 124-pool card synergy',
    locationZh: '指揮儀・萬能精靈全盤戰術雷達',
    locationEn: 'Deck · OmniGennie Tactical Radar',
    statesZh: '常態 / 深度解析',
    statesEn: 'Normal / Analyze',
    aliases: 'ai card analyze tcg hero codex 卡牌 解析 圖鑑',
  },

  // ---- 4. rune (7) ----
  {
    id: 'icon-rune-sockets',
    group: 'rune',
    labelZh: '異界符文插槽',
    labelEn: 'Rune Sockets',
    descZh: '管理 6 個異界 APP 串接插槽，插上即開啟完全集成',
    descEn: 'Manage 6 external app rune sockets for full integration',
    locationZh: '中樞入口 / 指揮儀 / 聖典寶庫',
    locationEn: 'Hub / Deck / Vault',
    statesZh: '常態 / 共鳴選定',
    statesEn: 'Normal / Resonating',
    aliases: 'rune socket plugin app 符文 插槽',
  },
  {
    id: 'icon-rune-invoke',
    group: 'rune',
    labelZh: '啟動異界集成',
    labelEn: 'Invoke Integration',
    descZh: '觸發已插入符文的 APP 完全集成動作（如匯出 .ics / 同步）',
    descEn: 'Run integrated app action for a socketed Otherworld Rune',
    locationZh: '異界符文卡 / 快捷列',
    locationEn: 'Rune Card / Quick Bar',
    statesZh: '已插入就緒 / 未插停用',
    statesEn: 'Active / Locked',
    aliases: 'invoke trigger sync integration 啟動 觸發',
  },
  {
    id: 'icon-rune-launch',
    group: 'rune',
    labelZh: '開啟異界通道',
    labelEn: 'Open App Portal',
    descZh: '於新分頁開啟已整合的外部 APP（如 Gmail、Notion）',
    descEn: 'Open linked external web app in a new tab',
    locationZh: '異界符文卡',
    locationEn: 'Rune Card',
    statesZh: '已插入就緒 / 未插停用',
    statesEn: 'Ready / Locked',
    aliases: 'open external link portal 開啟 外部',
  },
  {
    id: 'icon-kernel-organize',
    group: 'rune',
    labelZh: '精靈自主巡檢',
    labelEn: 'Auto-Organize',
    descZh: '執行無中生有 AOT 校驗、自動歸檔與破緘整理',
    descEn: 'Run Ex Nihilo AOT validation, auto-archive, and unseal sweep',
    locationZh: '指揮儀・內核煉金透鏡',
    locationEn: 'Deck · Kernel Lens',
    statesZh: '常態 / 執行回饋',
    statesEn: 'Normal / Feedback',
    aliases: 'organize sweep audit auto 巡檢 整理',
  },
  {
    id: 'icon-kernel-lock',
    group: 'rune',
    labelZh: 'Merkle 真相鎖',
    labelEn: 'Merkle Truth Lock',
    descZh: '對全系統狀態計算 SHA-256 Merkle 指紋並留存不可竄改紀錄',
    descEn: 'Compute SHA-256 Merkle digest and seal an immutable checkpoint',
    locationZh: '指揮儀・內核煉金透鏡',
    locationEn: 'Deck · Kernel Lens',
    statesZh: '常態 / 封印回饋',
    statesEn: 'Normal / Sealed',
    aliases: 'merkle hash sha256 truth lock 真相鎖 雜湊',
  },
  {
    id: 'icon-layout-lock',
    group: 'rune',
    labelZh: '鎖定空間版面',
    labelEn: 'Lock Layout',
    descZh: '切換防誤觸保護鎖，鎖定時隱藏危險操作入口',
    descEn: 'Toggle layout guard to protect against accidental deletions',
    locationZh: '指揮儀・內核煉金透鏡',
    locationEn: 'Deck · Kernel Lens',
    statesZh: '解鎖常態 / 已鎖選定',
    statesEn: 'Unlocked / Locked',
    aliases: 'lock guard protect layout 鎖定 防誤觸',
  },
  {
    id: 'icon-wuzi-books',
    group: 'rune',
    labelZh: '十二部無字天書',
    labelEn: '12 Wu-Zi Books',
    descZh: '展開檢視無中生有底層核心三層四相 12 部天書運作監測',
    descEn: 'Inspect live runtime status of all 12 Ex Nihilo Wu-Zi Books',
    locationZh: '指揮儀・內核煉金透鏡',
    locationEn: 'Deck · Kernel Lens',
    statesZh: '收合 / 展開態',
    statesEn: 'Collapsed / Expanded',
    aliases: 'wuzi 12 books kernel core 無字天書 無中生有',
  },

  // ---- 5. system (11) ----
  {
    id: 'icon-backup-export',
    group: 'system',
    labelZh: '匯出存檔',
    labelEn: 'Export Backup',
    descZh: '下載完整萬能精靈 RPG、筆記與符文 JSON 備份檔',
    descEn: 'Download full RPG, OmniNote, and Runes JSON backup',
    locationZh: '頂部工具列',
    locationEn: 'Top Toolbar',
    statesZh: '常態 / 匯出回饋',
    statesEn: 'Normal / Done',
    aliases: 'export download json backup 匯出 備份',
  },
  {
    id: 'icon-backup-import',
    group: 'system',
    labelZh: '匯入還原',
    labelEn: 'Import Backup',
    descZh: '從 JSON 備份檔還原進度，成功／格式錯／過大皆有明示',
    descEn: 'Restore JSON backup with explicit success, format, and size feedback',
    locationZh: '頂部工具列',
    locationEn: 'Top Toolbar',
    statesZh: '常態 / 成功 / 錯誤明示',
    statesEn: 'Normal / Success / Error',
    aliases: 'import upload restore json 匯入 還原',
  },
  {
    id: 'icon-sound-on',
    group: 'system',
    labelZh: '和弦音效已開',
    labelEn: 'Sound On',
    descZh: '開啟操作共鳴和弦音效，點擊切換為靜音',
    descEn: 'Harmonic chimes enabled; click to mute',
    locationZh: '頂部工具列',
    locationEn: 'Top Toolbar',
    statesZh: '啟用選定態',
    statesEn: 'Active',
    aliases: 'sound audio volume chime 音效 聲音',
  },
  {
    id: 'icon-sound-off',
    group: 'system',
    labelZh: '靜音模式',
    labelEn: 'Muted',
    descZh: '目前已關閉操作音效，點擊恢復和弦音效',
    descEn: 'Audio muted; click to re-enable chimes',
    locationZh: '頂部工具列',
    locationEn: 'Top Toolbar',
    statesZh: '常態 / 停音態',
    statesEn: 'Muted',
    aliases: 'mute silent sound off 靜音',
  },
  {
    id: 'icon-lang-switch',
    group: 'system',
    labelZh: '切換語系',
    labelEn: 'Switch Language',
    descZh: '即時在繁體中文（zh-TW）與英文（EN）之間無縫切換',
    descEn: 'Toggle live interface language between Traditional Chinese and English',
    locationZh: '頂部工具列',
    locationEn: 'Top Toolbar',
    statesZh: '切換態',
    statesEn: 'Toggle',
    aliases: 'language i18n locale en zh 語言 英文 中文',
  },
  {
    id: 'icon-workbench',
    group: 'system',
    labelZh: '同步工作台',
    labelEn: 'Sync Workbench',
    descZh: '切換至底層統一資料與跨裝置同步儀表板',
    descEn: 'Switch to the unified Sync Workbench & telemetry console',
    locationZh: '頂部工具列右端',
    locationEn: 'Top Toolbar Right',
    statesZh: '常態',
    statesEn: 'Normal',
    aliases: 'workbench sync console settings 工作台 同步',
  },
  {
    id: 'icon-playmat-view',
    group: 'system',
    labelZh: '寬景戰場桌墊',
    labelEn: 'Wide Playmat View',
    descZh: '桌機版一鍵切換標準雙欄與全幅戰場桌墊寬景佈局',
    descEn: 'Toggle desktop layout between standard dual-arch and wide TCG playmat view',
    locationZh: '頂部工具列（桌機版）',
    locationEn: 'Top Toolbar (Desktop)',
    statesZh: '標準 / 寬景選定',
    statesEn: 'Standard / Wide Active',
    aliases: 'playmat wide layout desktop 桌墊 寬景 版面',
  },
  {
    id: 'icon-battle-card',
    group: 'system',
    labelZh: '新藝術戰報卡',
    labelEn: 'Weekly Battle Card',
    descZh: '生成 63×88 新藝術拱框每週成就戰報卡，支援下載 PNG 與 SVG',
    descEn: 'Generate a 63×88 Art Nouveau weekly achievement card with PNG/SVG export',
    locationZh: '頂部工具列 / 主堡中樞',
    locationEn: 'Top Toolbar / Hub',
    statesZh: '常態 / 預覽彈窗',
    statesEn: 'Normal / Preview Modal',
    aliases: 'battle card report export png svg 戰報卡 成就卡 分享',
  },
  {
    id: 'icon-difficulty',
    group: 'system',
    labelZh: '難易度切換',
    labelEn: 'Difficulty Mode',
    descZh: '循環切換聖域 0.8×、標準 1.0×、破局遠征 1.35×、創世試煉 1.75× 四大難度',
    descEn: 'Cycle Sanctuary 0.8x, Standard 1.0x, Expedition 1.35x, and Genesis 1.75x modes',
    locationZh: '頂部工具列 / 頁首難度膠囊',
    locationEn: 'Top Toolbar / Header Difficulty Pill',
    statesZh: '四階循環切換',
    statesEn: '4-Tier Cycle',
    aliases: 'difficulty mode sanctuary standard expedition genesis 難度 試煉 聖域',
  },
  {
    id: 'icon-icon-help',
    group: 'system',
    labelZh: '說明中心・冒險手冊與白皮書',
    labelEn: 'Help Center · Manual & Whitepaper',
    descZh: '開啟全程式 50 枚 SVG Icon 說明中心、完全冒險手冊 Onboarding 與遊戲攻略白皮書',
    descEn: 'Open 50-icon Help Center, Complete Adventure Manual Onboarding & Game Whitepaper',
    locationZh: '頂部工具列 / 長按任一圖示',
    locationEn: 'Top Toolbar / Long-Press Any Icon',
    statesZh: '常態 / 三頁籤彈窗',
    statesEn: 'Normal / 3-Tab Modal',
    aliases: 'help guide icon manual onboarding whitepaper 說明 圖示 冒險手冊 白皮書 指南',
  },
  {
    id: 'icon-delete',
    group: 'system',
    labelZh: '刪除',
    labelEn: 'Delete',
    descZh: '不可逆移除項目：強制保留文字並採二次確認防誤刪',
    descEn: 'Irreversible removal: always keeps text label with two-step confirm',
    locationZh: '各卡片操作區（防誤觸）',
    locationEn: 'Card Danger Zone',
    statesZh: '危險紅色＋文字＋二次確認',
    statesEn: 'Danger Red + Text + Confirm',
    aliases: 'delete remove trash danger 刪除 移除 危險',
    danger: true,
  },
];

const ICON_META_MAP = new Map<OmniIconName, OmniIconMeta>(
  OMNI_ICON_REGISTRY.map((item) => [item.id, item])
);

export function getIconMeta(name: OmniIconName): OmniIconMeta {
  return ICON_META_MAP.get(name) ?? OMNI_ICON_REGISTRY[0]!;
}

export function getIconLabel(name: OmniIconName, locale: CitadelLocale): string {
  const meta = getIconMeta(name);
  return locale === 'en' ? meta.labelEn : meta.labelZh;
}
