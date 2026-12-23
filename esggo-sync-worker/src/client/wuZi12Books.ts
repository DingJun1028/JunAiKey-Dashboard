import { OMNI_12_ELEMENTS, RUNE_SLOT_COUNT } from './rpgCatalog';
import type { RpgAppState } from './rpgStore';
import type { ExNihiloKernelReport } from './omniCoreKernel';

export type WuZiLayer = '本質層' | '運行層' | '通達層';

export interface WuZiBookDef {
  readonly id: string;
  readonly index: number;
  readonly name: string;
  readonly layer: WuZiLayer;
  readonly glyph: string;
  readonly elementId: (typeof OMNI_12_ELEMENTS)[number]['id'];
  readonly kernelModule: string;
  readonly essence: string;
  readonly practice: string;
}

export interface WuZiBookStatus {
  readonly book: WuZiBookDef;
  readonly manifested: boolean;
  readonly telemetry: string;
}

export const WU_ZI_12_BOOKS: readonly WuZiBookDef[] = [
  // 本質層（Essence Layer）
  {
    id: 'wuzi-01',
    index: 1,
    name: '無有定義',
    layer: '本質層',
    glyph: '👁️',
    elementId: 'omni_perception',
    kernelModule: 'registry.ts · Type.Unknown / 最小契約',
    essence: '不預設冗餘框架，以最小強契約感知萬象輸入。',
    practice: '投入 1 筆靈感至熵減煉金爐或進行感知捕捉',
  },
  {
    id: 'wuzi-02',
    index: 2,
    name: '無相可執',
    layer: '本質層',
    glyph: '✨',
    elementId: 'omni_create',
    kernelModule: 'registry.ts · createEnvelopeSchema 單表多實體',
    essence: '捨棄僵化多表，以單表 8 實體泛型 Envelope 化生萬物。',
    practice: '由內核投影生成 omniesggo_master 標準實體',
  },
  {
    id: 'wuzi-03',
    index: 3,
    name: '無住生心',
    layer: '本質層',
    glyph: '🔄',
    elementId: 'omni_adapt',
    kernelModule: 'rpgStore.ts · 純函式轉換 × 四重形態',
    essence: '無狀態純淨轉換，隨當下精力效價自在切換四重形態。',
    practice: '調整精力效價滑桿或切換荷米斯四重形態',
  },
  {
    id: 'wuzi-04',
    index: 4,
    name: '無智無得',
    layer: '本質層',
    glyph: '🧠',
    elementId: 'omni_cognition',
    kernelModule: 'merkle.ts · canonicalStringify 冪等正規化',
    essence: '鍵值排序正規化，萬法歸一，相同本質恆得相同雜湊。',
    practice: '執行一次真相鎖或 Merkle 正規化計算',
  },
  // 運行層（Runtime Layer）
  {
    id: 'wuzi-05',
    index: 5,
    name: '無作妙德',
    layer: '運行層',
    glyph: '⚖️',
    elementId: 'omni_govern',
    kernelModule: 'registry.ts · TypeBox AOT 宣告式編譯',
    essence: '啟動一次性 AOT 編譯驗證，零猜測高速守護資料邊界。',
    practice: '全實體通過 TypeBox AOT 強契約驗證（0 拒絕）',
  },
  {
    id: 'wuzi-06',
    index: 6,
    name: '無染清淨',
    layer: '運行層',
    glyph: '💛',
    elementId: 'omni_emotion',
    kernelModule: 'registry.ts · Immutable<T> / Object.freeze',
    essence: '寫入前強制凍結不可變，日誌封緘留白不染煩憂。',
    practice: '寫下主堡日誌或保持不可變凍結狀態',
  },
  {
    id: 'wuzi-07',
    index: 7,
    name: '無漏真智',
    layer: '運行層',
    glyph: '💾',
    elementId: 'omni_memory',
    kernelModule: 'merkle.ts & syncClient.ts · 零洩漏與 Merkle 校驗',
    essence: '明確資源生命週期與 SHA-256 完整性校驗，滴水不漏。',
    practice: '留下至少 1 筆 SHA-256 真相鎖封印紀錄',
  },
  {
    id: 'wuzi-08',
    index: 8,
    name: '無生法忍',
    layer: '運行層',
    glyph: '📚',
    elementId: 'omni_learning',
    kernelModule: 'registry.ts & queueTransport.ts · neverthrow Result',
    essence: '以顯式 Result 承接一切錯誤，連續封緘後第三回合自動免疫。',
    practice: '透過容錯驗證與封緘遞減保護持續穩步前行',
  },
  // 通達層（Pervasion Layer）
  {
    id: 'wuzi-09',
    index: 9,
    name: '無礙圓通',
    layer: '通達層',
    glyph: '💬',
    elementId: 'omni_comm',
    kernelModule: 'OtherworldRunes · 多型 Transport 異界符文插槽',
    essence: '插入異界符文即通達外部 APP，萬物皆可無礙串接集成。',
    practice: '插入至少 1 枚異界符文（如 Gmail 符文）開啟完全集成',
  },
  {
    id: 'wuzi-10',
    index: 10,
    name: '無邊法界',
    layer: '通達層',
    glyph: '⚡',
    elementId: 'omni_action',
    kernelModule: 'worker.ts & codec.ts · Edge Workers AI & MsgPack',
    essence: '邊緣無界推理與 MessagePack 零冗餘壓縮，瞬息送達。',
    practice: '完成特急件送達或啟動邊緣精靈推理',
  },
  {
    id: 'wuzi-11',
    index: 11,
    name: '無盡藏海',
    layer: '通達層',
    glyph: '🔗',
    elementId: 'omni_coord',
    kernelModule: 'OmniNote × OmniTag · 第二大腦萬能智庫',
    essence: '文章經 AI 編撰拆解為知識片段與萬能標籤，匯成無盡智庫。',
    practice: '在萬能筆記 OmniNote 收入知識片段並標記 #OmniTag',
  },
  {
    id: 'wuzi-12',
    index: 12,
    name: '無始無終',
    layer: '通達層',
    glyph: '🦋',
    elementId: 'omni_evolve',
    kernelModule: 'hlcClock.ts & IndexedDB · HLC 因果永續進化迴圈',
    essence: '以 HLC 邏輯時鐘與跨分頁橋接驅動自我成長與無限進化。',
    practice: '持續累積每日校準、體悟與每週自我進化週報',
  },
];

export function evaluateWuZi12Books(
  state: RpgAppState,
  kernelReport: ExNihiloKernelReport | null
): readonly WuZiBookStatus[] {
  const validated = kernelReport?.validatedCount ?? 0;
  const rejected = kernelReport?.rejectedCount ?? 0;
  const socketedRunes = state.runeSlots.filter(Boolean).length;
  const deliveredQuests = state.quests.filter((q) => q.status === 'done').length;

  return WU_ZI_12_BOOKS.map((book) => {
    switch (book.id) {
      case 'wuzi-01':
        return {
          book,
          manifested: state.inbox.length > 0 || (state.elements.omni_perception ?? 0) >= 1,
          telemetry: `感知收件匣 ${state.inbox.length} 筆`,
        };
      case 'wuzi-02':
        return {
          book,
          manifested: validated > 0,
          telemetry: `單表已化生 ${validated} 筆實體`,
        };
      case 'wuzi-03':
        return {
          book,
          manifested: true,
          telemetry: `精力效價 ${state.valence.toFixed(1)} · 形態 #${state.formIdx + 1}`,
        };
      case 'wuzi-04':
        return {
          book,
          manifested: Boolean(kernelReport?.snapshot.rootHash),
          telemetry: kernelReport ? `Root ${kernelReport.snapshot.rootHash.slice(0, 8)}…` : '待計算',
        };
      case 'wuzi-05':
        return {
          book,
          manifested: validated > 0 && rejected === 0,
          telemetry: `AOT 通過 ${validated} / 拒絕 ${rejected}`,
        };
      case 'wuzi-06':
        return {
          book,
          manifested: validated > 0,
          telemetry: `Object.freeze 不可變保護 · 日誌 ${state.chronicles.length}`,
        };
      case 'wuzi-07':
        return {
          book,
          manifested: state.truthLocks.length > 0 || Boolean(kernelReport?.persistedToIndexedDb),
          telemetry: `真相鎖 ${state.truthLocks.length} 筆 · IDB ${kernelReport?.persistedToIndexedDb ? '✓' : '待寫入'}`,
        };
      case 'wuzi-08':
        return {
          book,
          manifested: rejected === 0,
          telemetry: `Result 顯式容錯 · 破緘 ${state.styxRestartsCompleted} 次`,
        };
      case 'wuzi-09':
        return {
          book,
          manifested: socketedRunes > 0,
          telemetry: `異界符文 ${socketedRunes}/${RUNE_SLOT_COUNT} 插槽集成`,
        };
      case 'wuzi-10':
        return {
          book,
          manifested: deliveredQuests > 0 || (kernelReport?.compressionPct ?? 0) > 0,
          telemetry: `MsgPack 壓縮省 ${kernelReport?.compressionPct ?? 0}% · 送達 ${deliveredQuests}`,
        };
      case 'wuzi-11':
        return {
          book,
          manifested: state.omniNotes.length > 0,
          telemetry: `萬能筆記 ${state.omniNotes.length} 篇 · 知識卡 ${state.knowledgeCards.length} 張`,
        };
      default:
        return {
          book,
          manifested: Boolean(kernelReport?.hlc),
          telemetry: kernelReport ? `HLC ${kernelReport.hlc.slice(-12)}` : '迴圈就緒',
        };
    }
  });
}
