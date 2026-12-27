import { describe, it, expect, vi } from 'vitest';
import {
  ACHIEVEMENT_DEFS,
  COLLECTION_CATALOG,
  SEAL_GROUPS,
  WORLDVIEW_LIST,
} from '../rpgCatalog';
import {
  addChronicle,
  addHabit,
  addOath,
  addQuest,
  askKnowledgeCloneCloudOrLocal,
  checkinHabit,
  completePomodoro,
  computeLevelInfo,
  createInitialRpgState,
  deliverQuest,
  evaluateGennieCompanion,
  generateLocalGennieReply,
  migrateLegacyV3State,
  performDailyCheckin,
  pullGachaPack,
  recordRealization,
  sealDelayQuest,
  syncAllSecondBrainNotesToCloud,
  syncSecondBrainNoteToCloud,
  shareOathToCommunity,
  toggleQuestStep,
  trainSkill,
  transitionOath,
  upgradeBuilding,
} from '../rpgStore';

describe('OmniGennie RPG Productivity Engine', () => {
  it('contains all 48 canon seals across 6 categories and 3 worldviews', () => {
    const totalSeals = SEAL_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
    expect(SEAL_GROUPS).toHaveLength(6);
    expect(totalSeals).toBe(48);
    expect(WORLDVIEW_LIST).toHaveLength(3);
    expect(COLLECTION_CATALOG.length).toBeGreaterThanOrEqual(12);
    expect(ACHIEVEMENT_DEFS.length).toBeGreaterThanOrEqual(5);
  });

  it('handles daily check-in idempotency and increments streak, xp, and shards', () => {
    const initial = createInitialRpgState();
    const first = performDailyCheckin(initial, '2026-12-22');
    expect(first.alreadyCheckedIn).toBe(false);
    expect(first.state.streak).toBe(1);
    expect(first.xpGain).toBe(25);
    expect(first.shardGain).toBe(20); // base 15 + beacon Lv.1 * 5

    const second = performDailyCheckin(first.state, '2026-12-22');
    expect(second.alreadyCheckedIn).toBe(true);
    expect(second.state.streak).toBe(1);
  });

  it('supports quest creation, sub-step toggling, seal immunity protection, and delivery achievement unlock', () => {
    let state = createInitialRpgState();
    const created = addQuest(state, {
      title: '完成系統設計書',
      xp: 50,
      steps: ['草擬架構', '審核交付'],
      deliverNow: false,
    });
    state = created.state;
    const questId = created.quest.id;
    expect(created.quest.status).toBe('active');
    expect(created.quest.steps).toHaveLength(2);

    // Toggle first step
    state = toggleQuestStep(state, questId, created.quest.steps[0]!.id);
    expect(state.quests[0]!.steps[0]!.done).toBe(true);

    // Seal delay: 1 -> 2 -> 3rd triggers immunity reset
    const s1 = sealDelayQuest(state, questId);
    expect(s1.newSealCount).toBe(1);
    expect(s1.triggeredImmunity).toBe(false);

    const s2 = sealDelayQuest(s1.state, questId);
    expect(s2.newSealCount).toBe(2);
    expect(s2.triggeredImmunity).toBe(false);

    const s3 = sealDelayQuest(s2.state, questId);
    expect(s3.newSealCount).toBe(0);
    expect(s3.triggeredImmunity).toBe(true);
    expect(s3.state.quests[0]!.sealImmune).toBe(true);

    // Deliver quest -> awards XP/shards and unlocks FIRST-DELIVERY & SEAL-BREAKER-01
    const delivered = deliverQuest(s3.state, questId);
    expect(delivered.quest?.status).toBe('done');
    expect(delivered.state.xp).toBeGreaterThanOrEqual(50);
    expect(delivered.newlyUnlocked).toContain('FIRST-DELIVERY');
    expect(delivered.newlyUnlocked).toContain('SEAL-BREAKER-01');
  });

  it('manages habits, oaths, styx restarts, and community sharing', () => {
    let state = createInitialRpgState();
    state = addHabit(state, '冥想 10 分鐘');
    const habId = state.habits[0]!.id;
    const check = checkinHabit(state, habId, '2026-12-22');
    expect(check.alreadyDoneToday).toBe(false);
    expect(check.state.habits[0]!.streak).toBe(1);

    const oathRes = addOath(check.state, { text: '每週讀完一本書', type: 'public', witnessName: '雅典娜' });
    expect(oathRes.oath).not.toBeNull();
    const oathId = oathRes.oath!.id;

    let next = shareOathToCommunity(oathRes.state, oathId);
    expect(next.communityPosts).toHaveLength(1);

    const toStyx = transitionOath(next, oathId, 'styx');
    const restarted = transitionOath(toStyx.state, oathId, 'active');
    const done = transitionOath(restarted.state, oathId, 'done');
    expect(done.xpGain).toBe(100);
    expect(done.newlyUnlocked).toContain('OATH-FULFILLED');
  });

  it('records chronicles and unlocks AMBER-KEEPER after 3 entries', () => {
    let state = createInitialRpgState();
    for (let i = 1; i <= 3; i++) {
      const res = addChronicle(state, {
        env: '☀ 日冕高能',
        highlight: `推進 #${i}`,
        lesson: `洞察 #${i}`,
        release: '',
      });
      state = res.state;
      if (i === 3) {
        expect(res.newlyUnlocked).toContain('AMBER-KEEPER');
      }
    }
    expect(state.chronicles).toHaveLength(3);
  });

  it('pulls 3-card gacha packs when shards >= 100 and rejects when insufficient', () => {
    const state = createInitialRpgState(); // starts with 120 shards
    const pull = pullGachaPack(state, () => 0.01); // forces UR/SEC tier
    expect(pull.error).toBeUndefined();
    expect(pull.pulled).toHaveLength(3);
    expect(pull.state.shards).toBe(20);
    expect(pull.pulled.every((c) => c.rarity === 'UR' || c.rarity === 'SEC')).toBe(true);

    const fail = pullGachaPack(pull.state);
    expect(fail.error).toBeDefined();
    expect(fail.pulled).toHaveLength(0);
  });

  it('upgrades buildings, trains skills, records realizations, and completes pomodoros', () => {
    let state = { ...createInitialRpgState(), shards: 300 };
    const bld = upgradeBuilding(state, 'alchemy-forge');
    expect(bld.error).toBeUndefined();
    expect(bld.newLevel).toBe(1);

    const sk = trainSkill(bld.state, 'deep-focus');
    expect(sk.error).toBeUndefined();
    expect(sk.state.skills['deep-focus']?.xp).toBe(25);

    const real = recordRealization(sk.state, '先完成最小推進，再追求完美');
    expect(real.realizations).toHaveLength(1);

    const pomo = completePomodoro(real, 25);
    expect(pomo.xpGain).toBe(50);
    expect(pomo.state.pomodoroCount).toBe(1);
  });

  it('evaluates OmniGennie companion advice and computes levels across worldviews', () => {
    const lowEnergy = { ...createInitialRpgState(), valence: -0.6 };
    expect(evaluateGennieCompanion(lowEnergy).modeTone).toBe('recover');
    expect(generateLocalGennieReply('我好累', lowEnergy)).toContain('低耗');

    const lv = computeLevelInfo(250, 'cultivation_default');
    expect(lv.level).toBe(3);
    expect(lv.xpRemain).toBe(50);
    expect(lv.rankTitle).toBe('築基成功');
  });

  it('migrates legacy omnikey_all_in_one_v3 state cleanly', () => {
    const migrated = migrateLegacyV3State({
      xp: 180,
      formIdx: 2,
      seal: { short: '火', name: '過載衝刺', glyph: '🔥' },
      quests: [{ title: '舊版特急件', xp: 75, glyph: '🔥', seal: '過載衝刺', steps: 2 }],
      oaths: [{ id: 101, text: '維持早起', status: 'active' }],
      chronicles: [{ date: '12/22 08:00', env: '☀ 日冕高能', seal: '✒ 日誌銘刻', highlight: '完成原型', lesson: '節奏很重要', release: '' }],
    });
    expect(migrated).not.toBeNull();
    expect(migrated!.xp).toBe(180);
    expect(migrated!.formIdx).toBe(2);
    expect(migrated!.seal.name).toBe('過載衝刺');
    expect(migrated!.chronicles).toHaveLength(1);
    expect(migrated!.quests.some((q) => q.title === '舊版特急件' && q.status === 'done')).toBe(true);
  });
});

import { OMNI_12_ELEMENTS, OTHERWORLD_RUNES } from '../rpgCatalog';
import {
  alchemizeSparkToCard,
  buildIcsFromQuests,
  buildNotionMarkdown,
  buildWeeklyEvolutionReport,
  canUseSilverCane,
  captureSpark,
  computeRpgTruthHash,
  computeRuneResonance,
  computeGennieEvolution,
  createCustomWorldview,
  forgeCustomRune,
  invokeRuneIntegration,
  pickTemporalEcho,
  promoteSparkToQuest,
  recordTruthLock,
  resolveWorldview,
  runGennieAutoOrganize,
  socketRune,
  synthesizeElementCard,
  unsocketRune,
  useSilverCaneUnseal,
} from '../rpgStore';

describe('Infinite Evolution, JunAiKey Unique Elements & Otherworld Runes', () => {
  it('computes gennie evolution stages, weekly reports, and custom forged worldviews', () => {
    expect(computeGennieEvolution(0).stageName).toBe('初生微光');
    expect(computeGennieEvolution(450).stageName).toBe('維度使徒');
    expect(computeGennieEvolution(1200).stageName).toBe('創世元鑰');

    const base = createInitialRpgState();
    const forged = createCustomWorldview(base, {
      name: '星際拓荒紀元',
      companionName: '奧利安・星圖官',
      motto: '探索未知邊界',
      questLabel: '星際任務',
      xpLabel: '星能',
    });
    expect(forged.worldview).not.toBeNull();
    const resolved = resolveWorldview(forged.state);
    expect(resolved.name).toBe('星際拓荒紀元');
    expect(resolved.vocab.quests).toBe('星際任務');

    const weekly = buildWeeklyEvolutionReport(forged.state);
    expect(weekly.markdown).toContain('自我進化週報');
    expect(weekly.markdown).toContain('星際拓荒紀元');
  });

  it('activates real artifact skills: Silver Cane unseal, Briefcase 3-quest overdrive, and Flame Lantern boost', () => {
    let state: ReturnType<typeof createInitialRpgState> = {
      ...createInitialRpgState(),
      collection: {
        'item:DC01-006': 1,
        'item:DC01-007': 1,
        'item:DC05-003': 1,
      },
    };
    const qId = state.quests[0]!.id;
    state = sealDelayQuest(state, qId).state;
    expect(canUseSilverCane(state, '2026-12-22')).toBe(true);

    const cane = useSilverCaneUnseal(state, qId, '2026-12-22');
    expect(cane.ok).toBe(true);
    expect(cane.state.quests[0]!.sealImmune).toBe(true);
    expect(canUseSilverCane(cane.state, '2026-12-23')).toBe(false);

    const hab = checkinHabit(cane.state, cane.state.habits[0]!.id, '2026-12-22');
    expect(hab.lanternBoosted).toBe(true);
    expect(hab.xpGain).toBe(20); // base 15 + lantern 5
  });

  it('runs JunAiKey unique mechanics: Entropy Alchemy, 12 Elements synthesis, SHA-256 Truth Lock, Temporal Echo & Auto-Organize', async () => {
    expect(OMNI_12_ELEMENTS).toHaveLength(12);
    let state = createInitialRpgState();
    const cap = captureSpark(state, '測試熵減煉金靈感');
    expect(cap.spark).not.toBeNull();
    state = cap.state;

    const alch = alchemizeSparkToCard(state, cap.spark!.id, 'PEAK', 'omni_cognition');
    expect(alch.card?.tier).toBe('PEAK');
    state = alch.state;

    const cap2 = captureSpark(state, '轉成行動特急件');
    state = promoteSparkToQuest(cap2.state, cap2.spark!.id).state;
    expect(state.quests[0]!.title).toBe('轉成行動特急件');

    // Charge element to >=3 and synthesize
    state = { ...state, elements: { ...state.elements, omni_action: 4 } };
    const synth = synthesizeElementCard(state, 'omni_action');
    expect(synth.error).toBeUndefined();
    expect(synth.card?.elementId).toBe('omni_action');
    expect(synth.state.elements.omni_action).toBe(1);

    const hash = await computeRpgTruthHash(synth.state);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    const locked = recordTruthLock(synth.state, hash);
    expect(locked.truthLocks).toHaveLength(1);

    const echo = pickTemporalEcho(locked, 0);
    expect(echo.text.length).toBeGreaterThan(0);

    const organized = runGennieAutoOrganize(locked, hash);
    expect(organized.state.truthLocks.length).toBe(2);
  });

  it('enforces Otherworld Rune socket gating (Gmail Rune), resonance set bonuses, custom rune forging, and exports', () => {
    expect(OTHERWORLD_RUNES.some((r) => r.id === 'rune-gmail')).toBe(true);
    let state = createInitialRpgState();

    // Before socketing Gmail Rune, invoking Gmail integration must be blocked
    const blocked = invokeRuneIntegration(state, 'rune-gmail');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toContain('插入');

    // Socket Gmail Rune into slot 0 -> unlocks full integration
    const sock = socketRune(state, 'rune-gmail', 0);
    expect(sock.error).toBeUndefined();
    expect(sock.slotIdx).toBe(0);
    state = sock.state;

    const invoked = invokeRuneIntegration(state, 'rune-gmail', '2026-12-22');
    expect(invoked.ok).toBe(true);
    expect(invoked.xpGain).toBeGreaterThanOrEqual(35);
    expect(invoked.state.runeUsageCount['rune-gmail']).toBe(1);
    state = invoked.state;

    // Socket remaining 5 built-in runes -> triggers full 6/6 awakening
    for (const r of OTHERWORLD_RUNES.slice(1)) {
      state = socketRune(state, r.id).state;
    }
    const res6 = computeRuneResonance(state);
    expect(res6.socketedCount).toBe(6);
    expect(res6.all12Awakened).toBe(true);
    expect(res6.xpBonusPct).toBe(20);

    // Unsocket slot 5 and forge a custom LINE Rune -> auto-sockets into freed slot
    state = unsocketRune(state, 5).state;
    const custom = forgeCustomRune(state, { appName: 'LINE', glyph: '💚', launchUrl: 'https://line.me' });
    expect(custom.rune?.runeName).toContain('LINE 符文');
    expect(custom.autoSocketed).toBe(true);

    // Calendar ICS & Notion Markdown helpers
    expect(buildIcsFromQuests(custom.state)).toContain('BEGIN:VCALENDAR');
    expect(buildNotionMarkdown(custom.state)).toContain('Notion 星辰典籍同步');
  });
});

import {
  addTagToOmniNote,
  compileArticleToOmniNoteDraft,
  findRelatedOmniNotes,
  getOmniTagStats,
  queryKnowledgeClone,
  removeTagFromOmniNote,
  saveOmniNote,
} from '../rpgStore';
import {
  evaluateWuZi12Books,
  projectStateToCoreEnvelopes,
  runExNihiloKernelAudit,
  WU_ZI_12_BOOKS,
} from '../omniCoreKernel';
import { isRecordInUserScope } from '../userScope';

describe('OmniNote AI Compiler, OmniTag, Knowledge Clone & Ex Nihilo 12 Wu-Zi Kernel', () => {
  it('compiles pasted article into title, knowledge snippets, and OmniTags, builds cross-links, and answers via Knowledge Clone', () => {
    const rawArticle = `# 邊緣運算與第二大腦設計原則\n\n使用 Cloudflare Workers 與 TypeBox 可以在邊緣實現極速強契約驗證。\n1. 先抓取核心標題再拆解知識片段，才能長期複用。\n2. 善用 #第二大腦 與 #AI與架構 標籤讓知識自動關聯。`;
    const draft = compileArticleToOmniNoteDraft(rawArticle);
    expect(draft.title).toBe('邊緣運算與第二大腦設計原則');
    expect(draft.snippets.length).toBeGreaterThanOrEqual(2);
    expect(draft.tags).toContain('#第二大腦');
    expect(draft.tags).toContain('#AI與架構');

    let state = createInitialRpgState(); // already has 1 seeded OmniNote with #第二大腦
    const saved = saveOmniNote(state, draft, '2026-12-22');
    expect(saved.note).not.toBeNull();
    expect(saved.newlyUnlocked).toContain('OMNI-BRAIN-01');
    state = saved.state;

    // Cross-linking via shared #第二大腦 OmniTag
    const related = findRelatedOmniNotes(state, saved.note!.id);
    expect(related.length).toBeGreaterThanOrEqual(1);
    expect(related[0]!.sharedTags).toContain('#第二大腦');

    // Add & remove custom OmniTag
    state = addTagToOmniNote(state, saved.note!.id, '無字天書');
    expect(getOmniTagStats(state).some((t) => t.tag === '#無字天書')).toBe(true);
    state = removeTagFromOmniNote(state, saved.note!.id, '#無字天書');
    expect(getOmniTagStats(state).some((t) => t.tag === '#無字天書')).toBe(false);

    // Knowledge Clone RAG query retrieves and cites the compiled OmniNote
    const clone = queryKnowledgeClone('邊緣運算與第二大腦怎麼設計？', state);
    expect(clone.citations.length).toBeGreaterThanOrEqual(1);
    expect(clone.citations[0]!.title).toContain('邊緣運算與第二大腦');
    expect(clone.answer).toContain('知識分身');
  });

  it('unifies all 12 Wu-Zi Heavenly Books with real TypeBox AOT, HLC, Merkle Snapshot/Diff, and MsgPack codec', async () => {
    expect(WU_ZI_12_BOOKS).toHaveLength(12);
    expect(WU_ZI_12_BOOKS.filter((b) => b.layer === '本質層')).toHaveLength(4);
    expect(WU_ZI_12_BOOKS.filter((b) => b.layer === '運行層')).toHaveLength(4);
    expect(WU_ZI_12_BOOKS.filter((b) => b.layer === '通達層')).toHaveLength(4);

    let state = createInitialRpgState();
    state = socketRune(state, 'rune-gmail', 0).state;

    const projected = projectStateToCoreEnvelopes(state);
    expect(projected.rejectedCount).toBe(0);
    expect(projected.validatedCount).toBeGreaterThanOrEqual(8);
    expect(projected.countsByType.quest_dispatch).toBeGreaterThanOrEqual(1);
    expect(projected.countsByType.second_brain).toBeGreaterThanOrEqual(2);
    expect(projected.countsByType.rune_gennie_signal).toBeGreaterThanOrEqual(1);
    expect(projected.countsByType.omnicard_tcg).toBeGreaterThanOrEqual(1);
    expect(projected.countsByType.entropy_evolution).toBe(1);

    const report1 = await runExNihiloKernelAudit(state, { persistToIndexedDb: false });
    expect(report1.snapshot.rootHash).toMatch(/^[0-9a-f]{64}$/);
    expect(report1.msgpackBytes).toBeLessThanOrEqual(report1.jsonBytes);

    const bookStatuses = evaluateWuZi12Books(state, report1);
    expect(bookStatuses).toHaveLength(12);
    // Socketed Gmail Rune manifests 《無礙圓通》
    expect(bookStatuses.find((b) => b.book.name === '無礙圓通')?.manifested).toBe(true);
    // Seeded OmniNote manifests 《無盡藏海》
    expect(bookStatuses.find((b) => b.book.name === '無盡藏海')?.manifested).toBe(true);
    // Zero rejected envelopes manifests 《無作妙德》
    expect(bookStatuses.find((b) => b.book.name === '無作妙德')?.manifested).toBe(true);
  });

  it('scopes all projected envelope IDs by userId to prevent cross-user PK overwrites while keeping legacy unscoped default', () => {
    const state = createInitialRpgState();
    const legacy = projectStateToCoreEnvelopes(state);
    expect(legacy.envelopes.some((e) => e.id === 'rpg-economy-xp')).toBe(true);
    expect(legacy.envelopes.some((e) => e.id === 'rpg-layout-citadel')).toBe(true);

    const alice = projectStateToCoreEnvelopes(state, false, undefined, 'alice-01');
    const bob = projectStateToCoreEnvelopes(state, false, undefined, 'bob-02');
    expect(alice.rejectedCount).toBe(0);
    expect(bob.rejectedCount).toBe(0);
    const aliceIds = new Set(alice.envelopes.map((e) => e.id));
    expect(aliceIds.has('u-alice-01-rpg-economy-xp')).toBe(true);
    expect(aliceIds.has('u-alice-01-rpg-layout-citadel')).toBe(true);
    for (const env of bob.envelopes) {
      expect(aliceIds.has(env.id)).toBe(false);
    }
  });

  it('filters offline fallback records by the active user scope', () => {
    // Signed-in: only own scoped records; legacy and other users excluded.
    expect(isRecordInUserScope('u-alice-01-rpg-economy-xp', 'alice-01')).toBe(true);
    expect(isRecordInUserScope('u-bob-02-rpg-economy-xp', 'alice-01')).toBe(false);
    expect(isRecordInUserScope('rpg-economy-xp', 'alice-01')).toBe(false);
    // Guest: legacy retained, scoped records excluded.
    expect(isRecordInUserScope('rpg-economy-xp')).toBe(true);
    expect(isRecordInUserScope('u-alice-01-rpg-economy-xp')).toBe(false);
    expect(isRecordInUserScope('u-alice-01-rpg-economy-xp', null)).toBe(false);
    // Sanitizer parity with projection IDs.
    expect(isRecordInUserScope('u-alice_01-rpg-economy-xp', 'alice.01')).toBe(true);
  });
});

import { tc } from '../citadelI18n';
import { getSoundEnabled, setSoundEnabled } from '../rpgStore';
import { OMNI_ICON_GROUPS, OMNI_ICON_REGISTRY, getIconLabel } from '../citadel/omniIconRegistry';

describe('Citadel i18n, Sound Preference & SVG Icon Design Spec Registry', () => {
  it('supports bilingual zh-TW and en translations and persists sound mute preference', () => {
    expect(tc('appBadge', 'zh-TW')).toContain('萬能精靈');
    expect(tc('appBadge', 'en')).toBe('OmniGennie RPG');
    expect(tc('iconGuideTitle', 'zh-TW')).toContain('Icon');
    expect(tc('iconGuideTitle', 'en')).toContain('Icon Guide');

    setSoundEnabled(false);
    expect(getSoundEnabled()).toBe(false);
    setSoundEnabled(true);
    expect(getSoundEnabled()).toBe(true);
  });

  it('enforces kebab-case icon-* naming, 5 groups, bilingual labels, and danger flag for delete', () => {
    expect(OMNI_ICON_GROUPS).toHaveLength(5);
    expect(OMNI_ICON_REGISTRY.length).toBeGreaterThanOrEqual(30);

    const seen = new Set<string>();
    for (const item of OMNI_ICON_REGISTRY) {
      expect(item.id).toMatch(/^icon-[a-z0-9-]+$/);
      expect(seen.has(item.id)).toBe(false);
      seen.add(item.id);
      expect(getIconLabel(item.id, 'zh-TW').length).toBeGreaterThan(0);
      expect(getIconLabel(item.id, 'en').length).toBeGreaterThan(0);
      expect(item.descZh.length).toBeGreaterThan(0);
      expect(item.descEn.length).toBeGreaterThan(0);
    }

    const del = OMNI_ICON_REGISTRY.find((i) => i.id === 'icon-delete');
    expect(del?.danger).toBe(true);
  });
});

import { TCG_MASTER_124 } from '../tcgMaster124';
import {
  BATTLEFIELD_ENV_CARDS,
  ENEMY_OBSTACLE_CARDS,
  EQUIPPABLE_ARTIFACTS,
  STRATEGY_HAND_CARDS,
} from '../tcgRealityCatalog';
import {
  canCompleteEncounter,
  castPatronSkillInEncounter,
  checkinDualFusionTrack,
  claimQuickDrawBlade,
  completeActiveEncounter,
  completeEnvMicroRitual,
  computeDomainSync,
  computeMaatBalance,
  computeMorningRadar,
  CRYSTAL_MAX_CAP,
  drawDailyBattlefield,
  DUAL_FUSION_PRESETS,
  engageQuestEncounter,
  getCrystalActionCost,
  getEncounterDifficulty,
  getEncounterProgress,
  getFrontlineCap,
  getRowCap,
  MANA_MAX_CAP,
  playStrategyCardInEncounter,
  recoverDualEnergies,
  rollbackProcrastinatedQuest,
  selectDualFusionPreset,
  selectPatronDeity,
  setRuneOverload,
  shiftQuestSlot,
  summonOmniCardWithCrystals,
  TACTICAL_BOARD_COLS,
  TACTICAL_BOARD_ROWS,
  toggleSideboardMode,
  unlockAndEquipArtifact,
  unlockPatronStarSkill,
  useNeedleBreakAllStyxOaths,
} from '../tcgRealityEngine';
import { CANON_SUMMON_ALLIES, PATRON_DEITIES } from '../tcgRealityCatalog';

describe('v8.0 TCG Reality Engine & 124-Card Dimension Courier Master Codex', () => {
  it('loads all 124 official canon cards across 5 seasons and complete v8.0 reality tables', () => {
    expect(TCG_MASTER_124).toHaveLength(124);
    expect(TCG_MASTER_124.some((c) => c.id === 'DC01-001')).toBe(true);
    expect(TCG_MASTER_124.some((c) => c.id === 'NS01-007')).toBe(true);
    expect(TCG_MASTER_124.some((c) => c.id === 'EG01-015')).toBe(true);
    expect(TCG_MASTER_124.some((c) => c.id === 'TK01-009')).toBe(true);
    expect(TCG_MASTER_124.some((c) => c.id === 'OM01-012')).toBe(true);

    expect(BATTLEFIELD_ENV_CARDS).toHaveLength(6);
    expect(EQUIPPABLE_ARTIFACTS).toHaveLength(15);
    expect(ENEMY_OBSTACLE_CARDS).toHaveLength(4);
    expect(STRATEGY_HAND_CARDS).toHaveLength(7);
    expect(TACTICAL_BOARD_ROWS).toHaveLength(3);
    expect(TACTICAL_BOARD_COLS).toBe(5);
    expect(DUAL_FUSION_PRESETS).toHaveLength(3);
    expect(PATRON_DEITIES).toHaveLength(4);
    expect(CANON_SUMMON_ALLIES).toHaveLength(16);
  });

  it('executes daily battlefield draw, TK01-009 micro-ritual, dynamic encounter duel, Quick-Draw blade, and strategy card counters', () => {
    let state = createInitialRpgState();
    const drawn = drawDailyBattlefield(state, '2026-12-23', { forceReroll: true, rng: () => 0.1 });
    expect(drawn.handCount).toBe(3);
    state = drawn.state;

    // Micro-ritual draws +1 bonus hand card
    const ritual = completeEnvMicroRitual(state, () => 0.5);
    expect(ritual.alreadyDone).toBe(false);
    expect(ritual.state.daily_draw.hand_card_ids.length).toBe(4);
    state = ritual.state;

    // Create a high-XP quest -> system draws Giant Info Overload (3 armor layers) + 4 epic cards
    const heavy = addQuest(state, { title: '撰寫架構白皮書', xp: 100, slotRow: 'front', domain: 'valhalla' });
    state = {
      ...heavy.state,
      daily_draw: {
        ...heavy.state.daily_draw,
        hand_card_ids: ['DC01-002', 'DC01-009', 'TK01-007', 'OM01-011'],
        used_cards: [],
      },
    };

    const encRes = engageQuestEncounter(state, heavy.quest.id, 'front_0');
    expect(encRes.encounter?.enemy_obstacle_card.id).toBe('obs-overload');
    expect(encRes.encounter?.enemy_obstacle_card.armor_layers).toBe(3);
    expect(encRes.encounter?.enemy_obstacle_cards).toHaveLength(4);
    state = encRes.state;

    // Play TK01-007 Quick-Draw blade (costs 5 crystals) -> breaks countered card & activates Quick-Draw
    const blade = playStrategyCardInEncounter(state, 'TK01-007');
    expect(blade.error).toBeUndefined();
    expect(blade.state.active_encounter?.quick_draw_active).toBe(true);
    expect(getEncounterProgress(blade.state.active_encounter!).broken).toBe(1);
    // Play DC01-002 Zero Stealth -> shatters obs-overload 3 armor layers
    const stealth = playStrategyCardInEncounter(blade.state, 'DC01-002');
    expect(stealth.state.active_encounter?.enemy_obstacle_card.armor_layers).toBe(0);
    const claimed = claimQuickDrawBlade(stealth.state);
    expect(claimed.claimed).toBe(true);
    state = claimed.state;

    // Play OM01-011 Temporal Anchor for 2x Starlight & XP, then complete encounter
    const anchored = playStrategyCardInEncounter(state, 'OM01-011');
    expect(anchored.state.active_encounter?.anchored_double_reward).toBe(true);
    const completed = completeActiveEncounter(anchored.state, '2026-12-23', () => 0.2);
    expect(completed.starlightGain).toBeGreaterThanOrEqual(2);
    expect(completed.xpGain).toBeGreaterThanOrEqual(200);
    expect(completed.state.active_encounter).toBeNull();
  });

  it('unlocks real app capabilities via artifacts: DC01-007 Styx break, DC01-033 Morning Radar, OM01-002 Hourglass rollback, and DC02-009 frontline cap', () => {
    let state: ReturnType<typeof createInitialRpgState> = {
      ...createInitialRpgState(),
      shards: 500,
      oaths: [
        { id: 'o-styx-1', text: '重啟拖延誓約', type: 'personal', status: 'styx', createdAt: '12/22' },
      ],
    };

    // DC01-007 equipped by default -> one-click revives all Styx oaths
    const breakRes = useNeedleBreakAllStyxOaths(state);
    expect(breakRes.revivedCount).toBe(1);
    expect(breakRes.state.oaths[0]!.status).toBe('active');
    expect(breakRes.state.soulEnergy).toBe(1);
    state = breakRes.state;

    // Unlock & equip DC01-033 Navigation Terminal -> enables Morning Preview Radar
    const nav = unlockAndEquipArtifact(state, 'DC01-033');
    expect(nav.error).toBeUndefined();
    const radar = computeMorningRadar(nav.state);
    expect(radar.enabled).toBe(true);
    expect(radar.hardest).not.toBeNull();
    state = nav.state;

    // Unlock & equip OM01-002 Hourglass -> enables 0-cost 5-min rollback
    const hg = unlockAndEquipArtifact(state, 'OM01-002');
    expect(hg.error).toBeUndefined();
    const qId = hg.state.quests[0]!.id;
    const rb = rollbackProcrastinatedQuest(hg.state, qId);
    expect(rb.ok).toBe(true);
    expect(rb.state.quests[0]!.title).toContain('[0費5分]');
    expect(rb.state.quests[0]!.sealImmune).toBe(true);

    // DC02-009 Quiet Domain enforces 2-slot frontline cap & zero delay penalty
    const quietState: ReturnType<typeof createInitialRpgState> = {
      ...rb.state,
      daily_draw: { ...rb.state.daily_draw, environment_card_id: 'DC02-009' },
    };
    expect(getFrontlineCap(quietState)).toBe(2);
    const shifted = shiftQuestSlot(quietState, qId, 'back');
    expect(shifted.state.quests[0]!.slotRow).toBe('back');

    // Domain sync helper tracks all 4 realms
    const sync = computeDomainSync({
      ...shifted.state,
      domainCompletions: { olympus: 1, valhalla: 1, heliopolis: 1, takamagahara: 1 },
    });
    expect(sync.isSynchronized4).toBe(true);
  });

  it('supports 3x5 Tactical Matrix (3 rows x 5 cols = 15 slots), Dual-Deity Fusion awakening, and Workday/Holiday Sideboard mode', () => {
    let state = createInitialRpgState();
    expect(getRowCap(state, 'front')).toBe(5);
    expect(getRowCap(state, 'back')).toBe(5);
    expect(getRowCap(state, 'slipstream')).toBe(5);

    // Seed already has 1 quest in front; add 4 more to fill all 5 front slots, plus 1 in back
    const f2 = addQuest(state, { title: '前排二號', xp: 100, slotRow: 'front' });
    const f3 = addQuest(f2.state, { title: '前排三號', xp: 100, slotRow: 'front' });
    const f4 = addQuest(f3.state, { title: '前排四號', xp: 100, slotRow: 'front' });
    const f5 = addQuest(f4.state, { title: '前排五號', xp: 50, slotRow: 'front' });
    const b1 = addQuest(f5.state, { title: '後排協同', xp: 50, slotRow: 'back' });
    state = b1.state;

    // Attempting to add a 6th active quest to R1 front auto-queues to R2 backline
    const autoBack = addQuest(state, { title: '第六任務排隊', xp: 25, slotRow: 'front' });
    expect(autoBack.queuedToBackline).toBe(true);
    expect(autoBack.quest.slotRow).toBe('back');

    // 6th shift into front should be rejected (cap 5)
    const overflow = shiftQuestSlot(state, b1.quest.id, 'front');
    expect(overflow.error).toContain('上限 5 格');

    // Shifting front -> back with DC01-032 Metal Plate grants +15 declutter shards
    const withPlate = {
      ...state,
      shards: 200,
      collection: { ...state.collection, 'item:DC01-032': 1 },
      equipped_artifacts: { ...state.equipped_artifacts, relic_id: 'DC01-032' },
    };
    const declutter = shiftQuestSlot(withPlate, f2.quest.id, 'back');
    expect(declutter.metalPlateBonus).toBe(true);
    expect(declutter.state.shards).toBe(215);

    // Sideboard Holiday mode resets Rune Overload and suppresses Maat overload warning
    const overloaded = setRuneOverload(state, 2);
    expect(computeMaatBalance(overloaded).overloaded).toBe(true);
    const holiday = toggleSideboardMode(overloaded);
    expect(holiday.mode).toBe('holiday');
    expect(holiday.state.overloadLevel).toBe(0);
    expect(computeMaatBalance(holiday.state).overloaded).toBe(false);

    // Dual-Deity Fusion: 5-day pair check-in awakens fusion bonus
    let fusionState = selectDualFusionPreset(holiday.state, 'fusion-ra-amaterasu');
    expect(fusionState.dualFusion.presetId).toBe('fusion-ra-amaterasu');
    for (let day = 1; day <= 5; day++) {
      const dateStr = `2026-12-2${day}`;
      const rA = checkinDualFusionTrack(fusionState, 'a', dateStr);
      expect(rA.alreadyDone).toBe(false);
      const rB = checkinDualFusionTrack(rA.state, 'b', dateStr);
      expect(rB.pairCompletedToday).toBe(true);
      if (day === 5) {
        expect(rB.fusionAwakened).toBe(true);
        expect(rB.state.dualFusion.awakenedCount).toBe(1);
        expect(rB.state.dualFusion.daysCompleted).toBe(0);
      }
      fusionState = rB.state;
    }
  });

  it('recovers crystals/mana at 1/min offline & 2x online, scales enemy cards 1-4 by difficulty, summons canon cards with crystals, and casts Patron Star Chart skills with mana', () => {
    const t0 = 1_700_000_000_000;
    const base: ReturnType<typeof createInitialRpgState> = {
      ...createInitialRpgState(),
      elementalCrystals: 30,
      gennieMana: 40,
      shards: 200,
      lastEnergyTickMs: t0,
    };

    // Offline 10 minutes -> +10 crystals & +10 mana
    const off = recoverDualEnergies(base, t0 + 10 * 60_000, false);
    expect(off.crystalGain).toBe(10);
    expect(off.manaGain).toBe(10);
    expect(off.state.elementalCrystals).toBe(40);
    expect(off.state.gennieMana).toBe(50);

    // Online 10 minutes (2x speed) -> +20 crystals & +20 mana
    const on = recoverDualEnergies(off.state, t0 + 20 * 60_000, true);
    expect(on.crystalGain).toBe(20);
    expect(on.manaGain).toBe(20);
    expect(on.state.elementalCrystals).toBe(60);
    expect(on.state.gennieMana).toBe(70);

    // Overflow beyond 100 cap converts to shards (20 overflow = +1 shard)
    const full = recoverDualEnergies(on.state, t0 + 120 * 60_000, false);
    expect(full.state.elementalCrystals).toBe(CRYSTAL_MAX_CAP);
    expect(full.state.gennieMana).toBe(MANA_MAX_CAP);
    expect(full.overflowShards).toBeGreaterThanOrEqual(3);

    // Difficulty curve: 25 XP -> 1 card, 50 XP -> 2 cards, 75 XP -> 3 cards, 100 XP -> 4 cards (incl. boss)
    const qLight = addQuest(full.state, { title: '微任務', xp: 25, slotRow: 'back' });
    const qEpic = addQuest(qLight.state, { title: '史詩戰', xp: 100, slotRow: 'front', domain: 'valhalla' });
    expect(getEncounterDifficulty(qLight.quest).cardCount).toBe(1);
    expect(getEncounterDifficulty(qEpic.quest).cardCount).toBe(4);

    // Engage Epic 4-card encounter -> cannot complete before breaking at least 1 card
    let st = engageQuestEncounter(qEpic.state, qEpic.quest.id, 'front_1').state;
    expect(st.active_encounter?.enemy_obstacle_cards).toHaveLength(4);
    expect(st.active_encounter?.enemy_obstacle_cards.some((c) => c.is_boss)).toBe(true);
    expect(canCompleteEncounter(st)).toBe(false);

    // Switch Patron Deity to Valhalla (Odin), unlock Tier 2 skill on Star Chart, and cast with Mana (25)
    st = selectPatronDeity(st, 'valhalla').state;
    const unlocked = unlockPatronStarSkill(st, 'odin-warcry');
    expect(unlocked.error).toBeUndefined();
    expect(unlocked.state.unlockedStarSkills).toContain('odin-warcry');
    const cast = castPatronSkillInEncounter(unlocked.state, 'odin-warcry');
    expect(cast.error).toBeUndefined();
    expect(cast.manaCost).toBe(25);
    expect(cast.state.gennieMana).toBe(75);
    expect(getEncounterProgress(cast.state.active_encounter!).broken).toBe(1);
    expect(canCompleteEncounter(cast.state)).toBe(true);

    // Summon canon_124 ally (12 crystals) -> breaks 2 more cards (total 3/4)
    const allyCost = getCrystalActionCost(cast.state, 'canon_124');
    const ally = summonOmniCardWithCrystals(cast.state, 'canon_124', { rng: () => 0.1 });
    expect(ally.error).toBeUndefined();
    expect(ally.crystalCost).toBe(allyCost);
    expect(getEncounterProgress(ally.state.active_encounter!).broken).toBe(3);

    // Summon supreme_fusion (25 crystals) -> clears remaining Boss card -> Perfect Clear!
    const sup = summonOmniCardWithCrystals(ally.state, 'supreme_fusion', { rng: () => 0.1 });
    expect(sup.error).toBeUndefined();
    expect(getEncounterProgress(sup.state.active_encounter!).isPerfectClear).toBe(true);

    // Complete encounter -> awards Perfect Clear bonus + crystal/mana refund
    const win = completeActiveEncounter(sup.state, '2026-12-23', () => 0.2);
    expect(win.perfectClear).toBe(true);
    expect(win.crystalRefund).toBe(25);
    expect(win.manaRefund).toBe(15);
    expect(win.xpGain).toBeGreaterThanOrEqual(200);
  });
});

import {
  GREAT_REALMS,
  HERO_FACTIONS,
  STORY_EPISODES,
} from '../heroStarChartCatalog';
import {
  castHeroStarActiveSkillInEncounter,
  collectIdleBuffer,
  computeActiveStarChartBonuses,
  computeStoryEpisodesStatus,
  DIFFICULTY_MODES,
  forgeOrRaiseAllyBanner,
  getActiveEncounterHeroSkills,
  getIdleDomainRates,
  offerElementShardsToDeity,
  simulateIdleOffline,
  unlockHeroStarNode,
  upgradeIdleDomain,
} from '../heroStarChartEngine';
import { detectQuestStarAttr } from '../rpgStore';

describe('v8.3 / v9.0 / v11.3 — 5-Faction 60-Skill Star Charts, STR/VIT/INT/WIS/LUK Seals, Blood Oath Avatar & Idle Domains', () => {
  it('defines 4 Great Realms, 5 Official Heroes (HERO-01/02/14/09/15), each with 3 branches x 20 skills = 60 skills (300 total)', () => {
    expect(GREAT_REALMS).toHaveLength(4);
    expect(HERO_FACTIONS).toHaveLength(5);
    expect(HERO_FACTIONS.map((f) => f.heroCode)).toEqual([
      'HERO-01',
      'HERO-02',
      'HERO-14',
      'HERO-09',
      'HERO-15',
    ]);
    expect(STORY_EPISODES).toHaveLength(6);
    expect(DIFFICULTY_MODES).toHaveLength(4);

    let totalNodes = 0;
    for (const f of HERO_FACTIONS) {
      expect(f.branches).toHaveLength(3);
      expect(f.allNodes).toHaveLength(60);
      for (const b of f.branches) {
        expect(b.nodes).toHaveLength(20);
        const actives = b.nodes.filter((n) => n.kind === 'active');
        const passives = b.nodes.filter((n) => n.kind === 'passive');
        expect(actives).toHaveLength(5);
        expect(passives).toHaveLength(15);
      }
      totalNodes += f.allNodes.length;
    }
    expect(totalNodes).toBe(300);
  });

  it('auto-detects Quest Star Seals (STR/VIT/INT/WIS/LUK) from description, grows exact Hero Stat + Star Shards, and gates Star Chart unlocks', () => {
    expect(detectQuestStarAttr('晨跑 30 分鐘運動', '維持體能與健康')).toBe('vit');
    expect(detectQuestStarAttr('閱讀論文整理筆記', '撰寫萬能筆記')).toBe('int');
    expect(detectQuestStarAttr('晚間冥想與復盤日誌', '專注覺察心流')).toBe('wis');
    expect(detectQuestStarAttr('跨界探索靈感抽卡', '嘗試新創意社交')).toBe('luk');
    expect(detectQuestStarAttr('部署系統專案報告', '核心攻堅交付')).toBe('str');

    let st = createInitialRpgState();
    // Node 2 (STR req 10) unlocks immediately with starChartShards
    const n2 = unlockHeroStarNode(st, 'radiant-b1-n2');
    expect(n2.error).toBeUndefined();
    st = n2.state;
    expect(computeActiveStarChartBonuses(st).xpBonusPct).toBeGreaterThan(0);

    // Node 3 requires STR 11 (currently 10) -> blocked until completing a STR quest!
    const blockedN3 = unlockHeroStarNode(st, 'radiant-b1-n3');
    expect(blockedN3.error).toContain('力量');

    // Add & deliver a STR quest -> auto-detected STR seal, grants EXP + STR + Star Chart Shards
    const q = addQuest(st, { title: '部署核心 API 攻堅', description: '高強度開發交付', xp: 50 });
    expect(q.quest.questAttr).toBe('str');
    const del = deliverQuest(q.state, q.quest.id, '2026-12-23');
    expect(del.statKey).toBe('str');
    expect(del.state.heroStats.str).toBeGreaterThanOrEqual(12);
    expect(del.state.starChartShards).toBeGreaterThan(q.state.starChartShards);

    // Now Node 3 unlocks cleanly!
    const okN3 = unlockHeroStarNode(del.state, 'radiant-b1-n3');
    expect(okN3.error).toBeUndefined();
    expect(okN3.state.unlockedHeroStarNodes).toContain('radiant-b1-n3');
  });

  it('supports Deity Offering, Blood Oath Ally Avatar dual Star Chart stacking, encounter active casting, and 6-act story unlock', () => {
    let st: ReturnType<typeof createInitialRpgState> = {
      ...createInitialRpgState(),
      omniElementShards: 120,
      starChartShards: 80,
      gennieMana: 80,
    };

    // Offer element shards to Hermes -> Tier 2 unlocks deeper Star Chart & awards star shards
    const off = offerElementShardsToDeity(st, 'radiant');
    expect(off.error).toBeUndefined();
    expect(off.newTier).toBe(2);
    expect(off.state.deityDevotion.radiant).toBe(2);
    st = off.state;

    // Forge Blood Oath with Athena (order) -> gennie incarnates as Athena & unlocks order-b1-n1
    const oathAthena = forgeOrRaiseAllyBanner(st, 'order');
    expect(oathAthena.error).toBeUndefined();
    expect(oathAthena.isNewOath).toBe(true);
    expect(oathAthena.state.alliedBannerFactionId).toBe('order');
    st = oathAthena.state;

    // Unlock an Athena passive node (order-b1-n2) -> stacks WITH Hermes passives!
    const athenaN2 = unlockHeroStarNode(st, 'order-b1-n2');
    expect(athenaN2.error).toBeUndefined();
    st = athenaN2.state;
    const combined = computeActiveStarChartBonuses(st);
    expect(combined.activeFactionIds).toEqual(['radiant', 'order']);
    expect(combined.focusXpPct).toBeGreaterThan(0);

    // Both Hermes and Athena active skills are castable in encounter combat!
    const activeSkills = getActiveEncounterHeroSkills(st);
    expect(activeSkills.some((s) => s.node.id === 'radiant-b1-n1')).toBe(true);
    expect(activeSkills.some((s) => s.node.id === 'order-b1-n1')).toBe(true);

    const enc = engageQuestEncounter(st, st.quests[0]!.id, 'front_0').state;
    const cast = castHeroStarActiveSkillInEncounter(enc, 'order-b1-n1');
    expect(cast.error).toBeUndefined();
    expect(cast.state.active_encounter?.focus_shield_active).toBe(true);
    expect(getEncounterProgress(cast.state.active_encounter!).broken).toBe(1);

    // Forge remaining 3 allies (Thor, Quantum Ra, Amaterasu) -> unlocks Finale story act!
    let storyState = forgeOrRaiseAllyBanner(st, 'valhalla').state;
    storyState = forgeOrRaiseAllyBanner(storyState, 'star_kingdom').state;
    storyState = forgeOrRaiseAllyBanner(storyState, 'takamagahara').state;
    const eps = computeStoryEpisodesStatus(storyState);
    expect(eps.every((e) => e.unlocked)).toBe(true);
  });

  it('runs v9.0 Idle Domains & Offline Cruise WITHOUT granting free Hero XP, while applying Thor/Ra ally specialization & v11.3 Difficulty Modes', () => {
    const base = createInitialRpgState();
    const xpBefore = base.xp;

    // Simulate 10 minutes (600s) offline cruise -> buffers element shards & domain energy, Hero XP stays 0!
    const sim = simulateIdleOffline(base, 600);
    expect(sim.report.elementShardsGained).toBeGreaterThan(0);
    expect(sim.report.energyGained).toBeGreaterThan(0);
    expect(sim.state.xp).toBe(xpBefore);

    // Collect buffer -> adds omniElementShards & domain energy, still NEVER adds free Hero XP!
    const col = collectIdleBuffer(sim.state);
    expect(col.elementShardsGain).toBeGreaterThan(0);
    expect(col.energyGain).toBeGreaterThan(0);
    expect(col.state.xp).toBe(xpBefore);

    // Upgrade Olympus Beacon -> increases level & awards +2 star shards, Hero XP unchanged
    const up = upgradeIdleDomain(col.state, 'olympus');
    expect(up.error).toBeUndefined();
    expect(up.newLevel).toBe(2);
    expect(up.state.xp).toBe(xpBefore);

    // Raising Mecha Thor banner boosts Valhalla Reactor energyRate by +25%
    const rateBefore = getIdleDomainRates(up.state).energyRate;
    const withThor = forgeOrRaiseAllyBanner(up.state, 'valhalla').state;
    expect(getIdleDomainRates(withThor).energyRate).toBeGreaterThan(rateBefore);

    // v11.3 Sanctuary mode makes strategy hand card play cost 0 crystals
    const sanctuaryState = { ...withThor, difficultyMode: 'sanctuary' as const };
    expect(getCrystalActionCost(sanctuaryState, 'play_hand')).toBe(0);
  });
});

describe('OmniGennie 360° AI Brain, Canon Hero Faction Frames & 48 SVG Icon Registry', () => {
  it('verifies 5 official heroes match OmniCard_TCG 2026-12-23 canon seals, shapes, hex colors, and shortNames', async () => {
    const { HERO_FACTIONS } = await import('../heroStarChartCatalog');
    expect(HERO_FACTIONS).toHaveLength(5);

    const expected = [
      { id: 'radiant', code: 'HERO-01', shortName: '荷米斯', sealChar: '光', sealShape: 'arch', hex: '#c9a227' },
      { id: 'order', code: 'HERO-02', shortName: '雅典娜', sealChar: '序', sealShape: 'square', hex: '#1e3a8a' },
      { id: 'valhalla', code: 'HERO-14', shortName: '機甲索爾', sealChar: '雷', sealShape: 'diamond', hex: '#2563eb' },
      { id: 'star_kingdom', code: 'HERO-09', shortName: '量子拉', sealChar: '陽', sealShape: 'diamond', hex: '#b45309' },
      { id: 'takamagahara', code: 'HERO-15', shortName: '天照大御神', sealChar: '輪', sealShape: 'circle', hex: '#dc2626' },
    ] as const;

    for (const exp of expected) {
      const f = HERO_FACTIONS.find((x) => x.id === exp.id)!;
      expect(f).toBeDefined();
      expect(f.heroCode).toBe(exp.code);
      expect(f.shortName).toBe(exp.shortName);
      expect(f.sealChar).toBe(exp.sealChar);
      expect(f.sealShape).toBe(exp.sealShape);
      expect(f.framePrimaryHex).toBe(exp.hex);
      expect(f.sealBg).toBe('#F7F0DC');
      expect(f.allNodes).toHaveLength(60);
    }
  });

  it('delivers 100% awareness diagnosis, best strategy, next steps, settlement report, and card analysis', async () => {
    const {
      analyzeOmniCard,
      buildEncounterTacticalAdvice,
      buildOmniSettlementReport,
      computeOmniGennieDiagnosis,
      generateOmniscientGennieReply,
    } = await import('../omniGennieBrain');
    const { engageQuestEncounter } = await import('../tcgRealityEngine');

    let state = createInitialRpgState();
    const q = addQuest(state, {
      title: '完成架構設計與深度重構',
      description: '寫程式設計並實作核心模組',
      xp: 90,
      deliverNow: false,
    });
    state = q.state;

    const diag = computeOmniGennieDiagnosis(state);
    expect(diag.awarenessPct).toBe(100);
    expect(diag.bestStrategy.length).toBeGreaterThan(10);
    expect(diag.nextSteps.length).toBeGreaterThanOrEqual(2);

    const report = buildOmniSettlementReport(state);
    expect(report).toContain('萬能精靈全盤戰況結算');
    expect(report).toContain('STR');
    expect(report).toContain('INT');

    const athenaAnalysis = analyzeOmniCard('解析 雅典娜', state);
    expect(athenaAnalysis).toContain('HERO-02');
    expect(athenaAnalysis).toContain('DC01-011');

    const hourglassAnalysis = analyzeOmniCard('OM01-002', state);
    expect(hourglassAnalysis).toContain('時間沙漏');

    const overviewAnalysis = analyzeOmniCard('', state);
    expect(overviewAnalysis).toContain('今日全盤牌組深度解析');

    const enc = engageQuestEncounter(state, q.quest.id, 'front_0');
    const advice = buildEncounterTacticalAdvice(enc.state);
    expect(advice).not.toBeNull();
    expect(advice!.length).toBeGreaterThan(5);

    expect(generateOmniscientGennieReply('給我最佳策略', state)).toContain('最佳策略');
    expect(generateOmniscientGennieReply('提示下一步', state)).toContain('下一步');
    expect(generateOmniscientGennieReply('戰況結算', state)).toContain('萬能精靈全盤戰況結算');
  });

  it('registers all 50 unified SVG icons with unique IDs and complete bilingual metadata', async () => {
    const { OMNI_ICON_REGISTRY } = await import('../citadel/omniIconRegistry');
    expect(OMNI_ICON_REGISTRY.length).toBe(50);
    const ids = new Set(OMNI_ICON_REGISTRY.map((i) => i.id));
    expect(ids.size).toBe(50);

    const newIds = [
      'icon-star-chart',
      'icon-idle-domains',
      'icon-difficulty',
      'icon-ai-strategy',
      'icon-ai-next',
      'icon-ai-settlement',
      'icon-ai-card',
    ] as const;
    for (const id of newIds) {
      const meta = OMNI_ICON_REGISTRY.find((m) => m.id === id);
      expect(meta).toBeDefined();
      expect(meta!.labelZh.length).toBeGreaterThan(0);
      expect(meta!.labelEn.length).toBeGreaterThan(0);
      expect(meta!.descZh.length).toBeGreaterThan(5);
    }
  });

  it('supports Otherworld Runes Full Integration config updates, 6-slot full awakening, and auto-quest/chronicle triggers', async () => {
    const {
      computeRuneResonance,
      getRuneConfig,
      invokeRuneIntegration,
      socketAllCanonicalRunes,
      updateRuneConfig,
    } = await import('../rpgStore');

    let state = createInitialRpgState();
    // 1. Default Gmail config exists
    const defaultGmail = getRuneConfig(state, 'rune-gmail');
    expect(defaultGmail.accountOrRepo).toContain('@gmail.com');
    expect(defaultGmail.queryOrTag).toContain('is:unread');

    // 2. 1-click 6-slot full awakening sockets all 6 canonical runes
    const awakened = socketAllCanonicalRunes(state);
    expect(awakened.socketedCount).toBe(6);
    state = awakened.state;
    const resonance = computeRuneResonance(state);
    expect(resonance.all12Awakened).toBe(true);

    // 3. Customizing config with autoCreateQuest + autoChronicle triggers real quest & chronicle on invoke
    state = updateRuneConfig(state, 'rune-gmail', {
      queryOrTag: 'is:unread is:starred',
      autoCreateQuest: true,
      autoChronicle: true,
    });
    expect(getRuneConfig(state, 'rune-gmail').queryOrTag).toBe('is:unread is:starred');

    const prevQuests = state.quests.length;
    const prevChronicles = state.chronicles.length;
    const prevLuk = state.heroStats.luk;

    const inv = invokeRuneIntegration(state, 'rune-gmail', '2026-12-23');
    expect(inv.ok).toBe(true);
    expect(inv.state.quests.length).toBe(prevQuests + 1);
    expect(inv.state.chronicles.length).toBe(prevChronicles + 1);
    expect(inv.state.heroStats.luk).toBe(prevLuk + 1);
  });

  it('enforces 2x2 Eisenhower Quadrant rules (Q1 1.2x XP + star shards, Q2 +15 elem shards, Q3 1-mana fast compress & hard noise pressure, Q4 declutter +10 elem, Sanctuary no delay)', async () => {
    const {
      EISENHOWER_QUADRANTS,
      eliminateQ4Quest,
      engageQuestEncounter,
      getQuadrantSuggestedCap,
      playStrategyCardInEncounter,
    } = await import('../tcgRealityEngine');
    const { deliverQuest, sealDelayQuest } = await import('../rpgStore');

    expect(EISENHOWER_QUADRANTS).toHaveLength(4);

    const state = createInitialRpgState();
    const q1 = addQuest(state, { title: '緊急提案', xp: 50, slotRow: 'q1' });
    const prevXp1 = q1.state.xp;
    const prevStar1 = q1.state.starChartShards;
    const d1 = deliverQuest(q1.state, q1.quest.id, '2026-12-23');
    expect(d1.state.xp - prevXp1).toBeGreaterThanOrEqual(60);
    expect(d1.state.starChartShards - prevStar1).toBeGreaterThanOrEqual(3);

    const q2 = addQuest(d1.state, { title: '深度架構學習', xp: 50, slotRow: 'q2' });
    const prevElem2 = q2.state.omniElementShards;
    const d2 = deliverQuest(q2.state, q2.quest.id, '2026-12-23');
    expect(d2.state.omniElementShards - prevElem2).toBeGreaterThanOrEqual(15);

    const st3: typeof state = { ...d2.state, difficultyMode: 'expedition', gennieMana: 20, elementalCrystals: 30 };
    const q3a = addQuest(st3, { title: '突發雜事 A', xp: 25, slotRow: 'q3' });
    const q3b = addQuest(q3a.state, { title: '突發雜事 B', xp: 25, slotRow: 'q3' });
    const enc3 = engageQuestEncounter(q3b.state, q3b.quest.id, 'q3_0');
    expect(enc3.encounter?.quadrant).toBe('q3');
    expect(enc3.encounter?.q3_noise_pressure).toBe(true);
    expect(enc3.encounter?.enemy_obstacle_card.id).toBe('obs-noise');
    const handId = enc3.state.daily_draw.hand_card_ids[0]!;
    const play3 = playStrategyCardInEncounter(enc3.state, handId);
    expect(play3.crystalCost).toBe(0);
    expect(play3.manaCost).toBe(1);
    expect(play3.state.gennieMana).toBe(19);

    const q4 = addQuest(play3.state, { title: '無意義瑣事', xp: 25, slotRow: 'q4' });
    const prevElem4 = q4.state.omniElementShards;
    const elim = eliminateQ4Quest(q4.state, q4.quest.id);
    expect(elim.elementShardsGain).toBe(10);
    expect(elim.state.omniElementShards).toBe(prevElem4 + 10);
    expect(elim.state.quests.some((q) => q.id === q4.quest.id)).toBe(false);

    const sanc: typeof state = { ...elim.state, difficultyMode: 'sanctuary' };
    expect(getQuadrantSuggestedCap(sanc, 'q1')).toBe(1);
    expect(getQuadrantSuggestedCap(sanc, 'q2')).toBe(1);
    const qs = addQuest(sanc, { title: '聖域核心', xp: 50, slotRow: 'q1' });
    const sealed = sealDelayQuest(qs.state, qs.quest.id);
    expect(sealed.newSealCount).toBe(0);
  });

  it('progressively unlocks 6 comic onboarding stages and grants completion rewards', async () => {
    const { advanceOnboardingStage, completeAllOnboarding } = await import('../rpgStore');
    const state = createInitialRpgState();
    expect(state.onboardingStage).toBe(1);
    expect(state.onboardingCompleted).toBe(false);

    const step2 = advanceOnboardingStage(state, 2);
    expect(step2.newlyAdvanced).toBe(true);
    expect(step2.state.onboardingStage).toBe(2);
    expect(step2.state.omniElementShards).toBe(state.omniElementShards + 10);

    const done = advanceOnboardingStage(step2.state, 6);
    expect(done.completedAll).toBe(true);
    expect(done.state.onboardingCompleted).toBe(true);
    expect(done.state.omniElementShards).toBe(step2.state.omniElementShards + 50);

    const skipped = completeAllOnboarding(createInitialRpgState());
    expect(skipped.onboardingStage).toBe(6);
    expect(skipped.onboardingCompleted).toBe(true);
  });

  it('starts fresh users cleanly, awards identical deterministic starter deck across 6 acts, and toggles artifact-powered system modules live', async () => {
    const { createFreshStarterState, advanceOnboardingStage } = await import('../rpgStore');
    const { isSystemModuleActive, toggleSystemModuleArtifact } = await import('../tcgRealityEngine');

    const fresh = createFreshStarterState();
    expect(fresh.xp).toBe(0);
    expect(fresh.quests).toHaveLength(0);
    expect(fresh.omniNotes).toHaveLength(0);
    expect(fresh.equipped_artifacts.weapon_id).toBeNull();
    expect(fresh.equipped_artifacts.relic_id).toBeNull();
    expect(fresh.collection['omni:OMNI-CORE-01']).toBe(1);
    expect(isSystemModuleActive(fresh, 'card_zoom')).toBe(true);
    expect(isSystemModuleActive(fresh, 'ai_writer')).toBe(false);
    expect(isSystemModuleActive(fresh, 'daily_calendar')).toBe(false);
    expect(isSystemModuleActive(fresh, 'smart_reminder')).toBe(false);

    // 依序完成第 1→6 話：每話固定送卡，學完擁有完整起手牌組＋雙神器＋四大系統神具
    let cur = fresh;
    for (let next = 2; next <= 6; next++) {
      cur = advanceOnboardingStage(cur, next).state;
    }
    expect(cur.onboardingCompleted).toBe(true);
    expect(cur.equipped_artifacts.weapon_id).toBe('DC01-007');
    expect(cur.equipped_artifacts.relic_id).toBe('DC01-006');
    for (const cid of ['DC01-001', 'DC01-008', 'TK01-007', 'DC01-002', 'DC01-009', 'DC01-010', 'OM01-011']) {
      expect(cur.daily_draw.hand_card_ids).toContain(cid);
    }
    expect(isSystemModuleActive(cur, 'ai_writer')).toBe(true);
    expect(isSystemModuleActive(cur, 'daily_calendar')).toBe(true);
    expect(isSystemModuleActive(cur, 'smart_reminder')).toBe(true);
    expect(isSystemModuleActive(cur, 'card_zoom')).toBe(true);
    expect(isSystemModuleActive(cur, 'order_pomodoro_lamp')).toBe(true);

    // 拔掉【OM01-012 創世鵝毛筆】與【OM01-016 秩序蕃茄燈】→ 功能立即消失；重新插回 → 立即恢復
    const unplugged = toggleSystemModuleArtifact(cur, 'OM01-012');
    expect(unplugged.equipped).toBe(false);
    expect(isSystemModuleActive(unplugged.state, 'ai_writer')).toBe(false);
    const replugged = toggleSystemModuleArtifact(unplugged.state, 'OM01-012');
    expect(replugged.equipped).toBe(true);
    expect(isSystemModuleActive(replugged.state, 'ai_writer')).toBe(true);

    const lampOff = toggleSystemModuleArtifact(replugged.state, 'OM01-016');
    expect(lampOff.equipped).toBe(false);
    expect(isSystemModuleActive(lampOff.state, 'order_pomodoro_lamp')).toBe(false);
    const lampOn = toggleSystemModuleArtifact(lampOff.state, 'OM01-016');
    expect(lampOn.equipped).toBe(true);
    expect(isSystemModuleActive(lampOn.state, 'order_pomodoro_lamp')).toBe(true);
  });

  it('supports Daily Notes, Calendar Events/Todos, 2x2 Quadrant sync, Smart Reminders, and OmniWriter auto-formatting', async () => {
    const {
      createFreshStarterState,
      upsertDailyNote,
      addCalendarItem,
      toggleCalendarItem,
      promoteCalendarItemToQuest,
      addReminder,
      toggleReminderDone,
      snoozeReminder,
    } = await import('../rpgStore');
    const {
      analyzeAndFormatPastedText,
      aiExpandWriting,
      aiSummarizeWriting,
      extractActionablesFromNote,
    } = await import('../omniWriterEngine');

    let st = createFreshStarterState();
    const dn = upsertDailyNote(st, {
      dateKey: '2026-12-23',
      title: '週三深度規劃',
      content: '今天需要完成萬能筆記大畫布，並記得安排晚間運動。',
      tags: ['#每日筆記'],
    });
    expect(dn.isFirstSaveForDay).toBe(true);
    expect(dn.xpGain).toBe(25);
    st = dn.state;
    expect(st.dailyNotes['2026-12-23']?.title).toBe('週三深度規劃');

    const calAdd = addCalendarItem(st, {
      dateKey: '2026-12-23',
      kind: 'event',
      title: '架構評審會議',
      time: '14:30',
      quadrant: 'q1',
    });
    expect(calAdd.item?.title).toBe('架構評審會議');
    st = calAdd.state;

    const promoted = promoteCalendarItemToQuest(st, calAdd.item!.id);
    expect(promoted.state.quests.length).toBe(1);
    expect(promoted.state.quests[0]?.title).toContain('架構評審會議');
    st = promoted.state;

    const toggled = toggleCalendarItem(st, calAdd.item!.id);
    expect(toggled.completedNow).toBe(true);
    st = toggled.state;

    const remAdd = addReminder(st, {
      title: '睡前復盤',
      dateKey: '2026-12-23',
      time: '22:00',
      repeat: 'daily',
    });
    expect(remAdd.reminder?.repeat).toBe('daily');
    st = snoozeReminder(remAdd.state, remAdd.reminder!.id, 15);
    const remDone = toggleReminderDone(st, remAdd.reminder!.id);
    expect(remDone.completedNow).toBe(true);
    expect(remDone.rolledToNextDate).toBeTruthy();

    // OmniWriter 貼上分析、列點優化、抓標題、擴寫與濃縮
    const sample =
      '高效率知識管理的核心原則\n閱讀長文章後應該立刻整理成結構化列點，並需要安排本週實作驗證。記得每天晚上回顧並更新萬能標籤。';
    const analyzed = analyzeAndFormatPastedText(sample, { includeOriginalAppendix: true });
    expect(analyzed.title).toContain('高效率知識管理');
    expect(analyzed.bullets.length).toBeGreaterThanOrEqual(2);
    expect(analyzed.formattedMarkdown).toContain('📌 核心摘要');
    expect(analyzed.formattedMarkdown).toContain('📄 保留原文備份');
    expect(extractActionablesFromNote(sample).length).toBeGreaterThanOrEqual(1);

    const expanded = await aiExpandWriting(sample, 'note');
    expect(expanded.text.length).toBeGreaterThan(sample.length);
    const summarized = await aiSummarizeWriting(sample);
    expect(summarized.text).toContain('摘要濃縮');
  });

  it('supports Life Tracker (OM01-017), Memo Vault (OM01-018), safe ledger calculator, goal progress, and global search', async () => {
    const {
      addAnniversaryItem,
      addIdeaItem,
      addLedgerEntry,
      addLifeGoal,
      addMemoFolder,
      addQuickMemo,
      addWishItem,
      computeDaysDiffFromToday,
      cycleIdeaStatus,
      evaluateLedgerExpression,
      runGlobalLifeSearch,
      setLifeAccentColor,
      toggleLifeSubModule,
      toggleWishFulfilled,
      updateLifeGoalProgress,
      upsertBodyMetric,
      upsertDietLog,
      upsertMoodLog,
    } = await import('../lifeOsEngine');
    const { completeAllOnboarding, createFreshStarterState } = await import('../rpgStore');
    const { isSystemModuleActive, toggleSystemModuleArtifact } = await import('../tcgRealityEngine');

    let st = completeAllOnboarding(createFreshStarterState());

    // OM01-017 & OM01-018 hot-swap plug/unplug verification
    expect(isSystemModuleActive(st, 'life_tracker')).toBe(true);
    expect(isSystemModuleActive(st, 'memo_vault')).toBe(true);
    const offTracker = toggleSystemModuleArtifact(st, 'OM01-017');
    expect(offTracker.equipped).toBe(false);
    expect(isSystemModuleActive(offTracker.state, 'life_tracker')).toBe(false);
    const onTracker = toggleSystemModuleArtifact(offTracker.state, 'OM01-017');
    expect(onTracker.equipped).toBe(true);
    expect(isSystemModuleActive(onTracker.state, 'life_tracker')).toBe(true);
    const offMemo = toggleSystemModuleArtifact(onTracker.state, 'OM01-018');
    expect(isSystemModuleActive(offMemo.state, 'memo_vault')).toBe(false);
    st = toggleSystemModuleArtifact(offMemo.state, 'OM01-018').state;

    // Safe calculator expression evaluator (no eval)
    expect(evaluateLedgerExpression('120+45-15')).toBe(150);
    expect(evaluateLedgerExpression('99.5+0.5')).toBe(100);
    expect(evaluateLedgerExpression('10-50')).toBe(0);

    // Mood + Diet + Ledger + Body Metrics
    const moodRes = upsertMoodLog(st, {
      dateKey: '2026-12-23',
      level: 5,
      text: '今天寫完生命星盤儀超開心！',
    });
    expect(moodRes.isNew).toBe(true);
    st = moodRes.state;

    const dietRes = upsertDietLog(st, {
      dateKey: '2026-12-23',
      rating: 'good',
      ateBreakfast: true,
      breakfast: '酪梨蛋吐司',
      lunch: '嫩煎雞胸沙拉',
      dinner: '味噌鮭魚湯',
      other: '無糖綠茶',
    });
    expect(dietRes.isNew).toBe(true);
    st = dietRes.state;

    const ledRes = addLedgerEntry(st, {
      dateKey: '2026-12-23',
      type: 'expense',
      amount: evaluateLedgerExpression('120+30'),
      category: '餐飲',
      account: '預設帳戶',
      note: '午餐與咖啡',
    });
    expect(ledRes.entry?.amount).toBe(150);
    st = ledRes.state;

    st = upsertBodyMetric(st, {
      dateKey: '2026-12-23',
      weightKg: 66.5,
      sleepHours: 7.5,
      stayedUpLate: false,
      periodFlow: 'none',
    });
    expect(st.lifeOs.bodyMetrics['2026-12-23']?.weightKg).toBe(66.5);

    // Goal progress (+5, +focusMinutes, reach target -> +60 XP & +1 Starlight)
    const goalAdd = addLifeGoal(st, { title: '閱讀 10 本深度書', target: 10, unit: '本' });
    expect(goalAdd.goal).not.toBeNull();
    st = goalAdd.state;
    const gId = goalAdd.goal!.id;
    const step1 = updateLifeGoalProgress(st, gId, { delta: 5, addFocusMinutes: 25 });
    expect(step1.reachedTarget).toBe(false);
    expect(step1.state.lifeOs.goals[0]?.current).toBe(5);
    expect(step1.state.lifeOs.goals[0]?.focusMinutes).toBe(25);
    const step2 = updateLifeGoalProgress(step1.state, gId, { delta: 5 });
    expect(step2.reachedTarget).toBe(true);
    expect(step2.state.xp).toBeGreaterThanOrEqual(step1.state.xp + 60);
    st = step2.state;

    // Wishes + Anniversaries + Wild Ideas + Folders + Quick Memos
    st = addWishItem(st, '去冰島看極光', '2026-12-01');
    const wishId = st.lifeOs.wishes[0]!.id;
    const wishDone = toggleWishFulfilled(st, wishId, '2026-12-23');
    expect(wishDone.fulfilledNow).toBe(true);
    expect(wishDone.state.xp).toBe(st.xp + 50);
    st = wishDone.state;

    st = addAnniversaryItem(st, {
      title: '萬能元鑰上線週年',
      targetDate: '2026-12-31',
      kind: 'countdown',
      emoji: '🎉',
    });
    expect(computeDaysDiffFromToday('2026-12-31', '2026-12-23')).toBe(8);

    st = addIdeaItem(st, '打造 AI 語音冥想鬧鐘', '搭配 432Hz 秩序音叉', '2026-12-23');
    const ideaId = st.lifeOs.ideas[0]!.id;
    expect(st.lifeOs.ideas[0]?.status).toBe('spark');
    st = cycleIdeaStatus(st, ideaId);
    expect(st.lifeOs.ideas[0]?.status).toBe('building');

    st = addMemoFolder(st, '靈感手札', '#38bdf8');
    const folderId = st.lifeOs.memoFolders[st.lifeOs.memoFolders.length - 1]!.id;
    st = addQuickMemo(st, { folderId, title: '產品靈感', content: '極光與秩序燈光結合' });

    // Module toggle (period defaults to false -> opt-in true -> false) + accent color + global cross-module search
    expect(st.lifeOs.moduleToggles.period).toBe(false);
    st = toggleLifeSubModule(st, 'period');
    expect(st.lifeOs.moduleToggles.period).toBe(true);
    st = toggleLifeSubModule(st, 'period');
    expect(st.lifeOs.moduleToggles.period).toBe(false);
    st = setLifeAccentColor(st, '#2563eb');
    expect(st.lifeOs.accentColor).toBe('#2563eb');

    const hits = runGlobalLifeSearch(st, '極光');
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits.some((h) => h.kind === 'wish')).toBe(true);
    expect(hits.some((h) => h.kind === 'memo')).toBe(true);
  });

  it('supports Habit Formation & Check-in Log, Unified Schedule rules (Habits/Quests/Events/Milestones), Community Oath Promo, and Alliance Referral & Reward Claims', async () => {
    const {
      addCalendarItem,
      addHabit,
      addOath,
      addQuest,
      adoptCommunityOath,
      cheerCommunityPost,
      computeBestHabitStreak,
      createInitialRpgState,
      deliverQuest,
      getHabitCheckinDates,
      shareOathToCommunity,
      toggleHabitDateCheckin,
      updateHabitCheckinNote,
    } = await import('../rpgStore');
    const { formatScheduleBadge } = await import('../scheduleSpec');
    const {
      bindInboundReferrerCode,
      buildOathPromotionCopy,
      buildReferralUrl,
      claimAllianceMilestone,
      claimPendingAllianceCredit,
      computeAllianceConversionRate,
      customizeReferralCode,
      recordAllianceReferralEvent,
      resolveAllianceTier,
    } = await import('../allianceEngine');

    let st = createInitialRpgState();
    const initialReminders = st.reminders.length;

    // 1. Habit Formation + Unified Schedule + Auto-Reminder + Multi-day Check-in Log + Notes
    st = addHabit(st, '每日喝水 2000ml', {
      icon: '💧',
      color: '#0284c7',
      category: 'health',
      targetPerWeek: 7,
      schedule: {
        mode: 'repeat',
        repeatRule: 'daily',
        triggerTime: '09:30',
        reminderEnabled: true,
      },
    });
    expect(st.reminders.length).toBe(initialReminders + 1);
    const hab = st.habits[0]!;
    expect(formatScheduleBadge(hab.schedule)).toContain('每日');
    expect(formatScheduleBadge(hab.schedule)).toContain('09:30');
    expect(formatScheduleBadge(hab.schedule)).toContain('🔔提醒');

    const c1 = toggleHabitDateCheckin(st, hab.id, '2026-12-21', '第一天喝滿 2000ml');
    expect(c1.checked).toBe(true);
    const c2 = toggleHabitDateCheckin(c1.state, hab.id, '2026-12-22');
    const c3 = toggleHabitDateCheckin(c2.state, hab.id, '2026-12-23');
    st = updateHabitCheckinNote(c3.state, hab.id, '2026-12-23', '精神變超好！');
    const updatedHab = st.habits.find((h) => h.id === hab.id)!;
    const dates = getHabitCheckinDates(updatedHab);
    expect(dates).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
    expect(computeBestHabitStreak(dates)).toBe(3);
    expect(updatedHab.checkinNotes?.['2026-12-23']).toBe('精神變超好！');

    // Unchecking a day removes it cleanly
    const uncheck = toggleHabitDateCheckin(st, hab.id, '2026-12-22');
    expect(uncheck.checked).toBe(false);
    expect(getHabitCheckinDates(uncheck.state.habits.find((h) => h.id === hab.id)!)).toEqual([
      '2026-12-21',
      '2026-12-23',
    ]);
    st = uncheck.state;

    // 2. Cyclic Quest (cycles: 2) stays active after 1st delivery and finishes on 2nd
    const cycQ = addQuest(st, {
      title: '完成系統重構衝刺',
      xp: 50,
      schedule: {
        mode: 'cycles',
        repeatRule: 'daily',
        totalCycles: 2,
        completedCycles: 0,
        triggerTime: '14:00',
        reminderEnabled: true,
      },
    });
    st = cycQ.state;
    const d1 = deliverQuest(st, cycQ.quest.id);
    expect(d1.quest?.status).toBe('active');
    expect(d1.quest?.schedule?.completedCycles).toBe(1);
    const d2 = deliverQuest(d1.state, cycQ.quest.id);
    expect(d2.quest?.status).toBe('done');
    expect(d2.quest?.schedule?.completedCycles).toBe(2);
    st = d2.state;

    // Calendar Event with schedule auto-creates reminder
    const remBeforeCal = st.reminders.length;
    const calRes = addCalendarItem(st, {
      dateKey: '2026-12-24',
      kind: 'event',
      title: '週會對齊',
      schedule: {
        mode: 'repeat',
        repeatRule: 'weekly',
        triggerTime: '10:00',
        reminderEnabled: true,
      },
    });
    expect(calRes.state.reminders.length).toBe(remBeforeCal + 1);
    st = calRes.state;

    // 3. Community Oath Publishing + Promotion Copy + Cheering + Adopting
    const oathAdd = addOath(st, { text: '連續 30 天早上 7 點起床', type: 'public', witnessName: '荷米斯' });
    st = shareOathToCommunity(oathAdd.state, oathAdd.oath!.id, '#早起盟約');
    expect(st.communityPosts.length).toBe(1);
    expect(st.communityPosts[0]?.tag).toBe('#早起盟約');
    expect(st.alliance.stats.oathShares).toBe(1);
    st = cheerCommunityPost(st, st.communityPosts[0]!.id);
    expect(st.communityPosts[0]?.cheers).toBe(2);
    const adopted = adoptCommunityOath(st, st.communityPosts[0]!.id);
    expect(adopted.oath?.text).toBe('連續 30 天早上 7 點起床');
    st = adopted.state;

    const promoText = buildOathPromotionCopy({
      oathText: '連續 30 天早起',
      referralCode: st.alliance.referralCode,
      tag: '#早起盟約',
    });
    expect(promoText).toContain(buildReferralUrl(st.alliance.referralCode, { oath: 'public' }));

    // 4. Alliance Referral System: Custom Code, Inbound Bind, Stats, Tier, Milestones & Claim History
    const cust = customizeReferralCode(st.alliance, 'OMNI-VIP88');
    expect(cust.error).toBeUndefined();
    expect(cust.alliance.referralCode).toBe('OMNI-VIP88');
    expect(buildReferralUrl(cust.alliance.referralCode)).toContain('?ref=OMNI-VIP88');

    // Self-referral blocked; valid inbound code succeeds & writes welcome claim record
    expect(bindInboundReferrerCode(cust.alliance, 'OMNI-VIP88').boundNow).toBe(false);
    const bound = bindInboundReferrerCode(cust.alliance, 'OMNI-MENTOR');
    expect(bound.boundNow).toBe(true);
    expect(bound.alliance.rewardClaims.length).toBe(1);

    let al = recordAllianceReferralEvent(bound.alliance, { type: 'click', count: 5 });
    al = recordAllianceReferralEvent(al, { type: 'signup', nickname: '阿波羅盟友', source: 'link', active: true });
    al = recordAllianceReferralEvent(al, { type: 'signup', nickname: '雅典娜盟友', source: 'oath_card', active: true });
    al = recordAllianceReferralEvent(al, { type: 'signup', nickname: '索爾盟友', source: 'code', active: true });
    expect(al.stats.signups).toBe(3);
    expect(resolveAllianceTier(al.stats.signups).current.id).toBe('silver_wing');
    expect(computeAllianceConversionRate(al.stats)).toBeGreaterThan(0);

    const msClaim = claimAllianceMilestone(al, 'ms-first-ally');
    expect(msClaim.error).toBeUndefined();
    expect(msClaim.claim?.shards).toBe(120);
    const creditClaim = claimPendingAllianceCredit(msClaim.alliance);
    expect(creditClaim.error).toBeUndefined();
    expect(creditClaim.alliance.stats.pendingCredit).toBe(0);
    expect(creditClaim.alliance.rewardClaims.length).toBe(3);
  });

  it('merges /api/search/semantic citations into askKnowledgeCloneCloudOrLocal when authenticated', async () => {
    const state = createInitialRpgState();
    const prevStorage = globalThis.localStorage;
    const prevFetch = globalThis.fetch;
    const store = new Map<string, string>([['esggo_auth_token', 'test-jwt']]);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          results: [
            {
              id: 'vec-note-1',
              meta: {
                title: '荷米斯雙星盤實戰筆記',
                summary: '以雅典娜護盾搭配 Q3 閃電戰快速破局',
                tags: ['#pgvector', '#雙星盤'],
              },
              similarity: 0.92,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          reply: '根據語意記憶庫，建議先開啟雅典娜護盾再執行 Q3 閃電戰。',
        }),
      });
    Object.defineProperty(globalThis, 'fetch', { configurable: true, value: fetchMock });

    try {
      const ans = await askKnowledgeCloneCloudOrLocal('雙星盤破局建議', state, 'test-jwt', [
        { query: '上次問的策略', answer: '先鞏固核心筆記' },
      ]);
      expect(ans.source).toBe('workers-ai-rag');
      const matchedCitation = ans.citations.find((c) => c.title === '荷米斯雙星盤實戰筆記');
      expect(matchedCitation).toBeDefined();
      expect(matchedCitation?.similarity).toBe(0.92);
      expect(ans.answer).toContain('雅典娜護盾');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/search/semantic');
      expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/gennie/think');
      const thinkBody = JSON.parse(String((fetchMock.mock.calls[1]?.[1] as { body?: string })?.body ?? '{}')) as {
        prompt?: string;
      };
      expect(thinkBody.prompt).toContain('上次問的策略');
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: prevStorage });
      Object.defineProperty(globalThis, 'fetch', { configurable: true, value: prevFetch });
    }
  });

  it('syncSecondBrainNoteToCloud posts second_brain envelope to /api/sync when authenticated', async () => {
    const prevFetch = globalThis.fetch;
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    Object.defineProperty(globalThis, 'fetch', { configurable: true, value: fetchMock });

    try {
      const okRes = await syncSecondBrainNoteToCloud(
        {
          id: 'note-sync-1',
          title: '知識分身同步筆記',
          summary: '自動觸發向量化',
          snippets: ['片段一', '片段二'],
          rawText: '原文',
          tags: ['#第二大腦'],
          elementId: 'omni_memory',
          createdAt: '2026-12-25',
        },
        'test-jwt'
      );
      expect(okRes).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/sync');
      const payload = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as { body?: string })?.body ?? '{}')) as {
        entityType?: string;
        meta?: { kind?: string; content?: string };
      };
      expect(payload.entityType).toBe('second_brain');
      expect(payload.meta?.kind).toBe('semantic');
      expect(payload.meta?.content).toContain('知識分身同步筆記');
    } finally {
      Object.defineProperty(globalThis, 'fetch', { configurable: true, value: prevFetch });
    }
  });

  it('syncAllSecondBrainNotesToCloud batch-syncs notes when authenticated and returns zero offline', async () => {
    const prevFetch = globalThis.fetch;
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    Object.defineProperty(globalThis, 'fetch', { configurable: true, value: fetchMock });

    try {
      const sampleNotes = [
        {
          id: 'b-1',
          title: '筆記一',
          summary: '摘要一',
          snippets: ['p1'],
          rawText: 'raw1',
          tags: ['#a'],
          elementId: 'omni_memory' as const,
          createdAt: '2026-12-25',
        },
        {
          id: 'b-2',
          title: '筆記二',
          summary: '摘要二',
          snippets: ['p2'],
          rawText: 'raw2',
          tags: ['#b'],
          elementId: 'omni_memory' as const,
          createdAt: '2026-12-25',
        },
      ];
      const online = await syncAllSecondBrainNotesToCloud(sampleNotes, 'test-jwt');
      expect(online).toEqual({ total: 2, synced: 2, failed: 0 });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      const offline = await syncAllSecondBrainNotesToCloud(sampleNotes, '');
      expect(offline).toEqual({ total: 2, synced: 0, failed: 0 });
    } finally {
      Object.defineProperty(globalThis, 'fetch', { configurable: true, value: prevFetch });
    }
  });

  it('queryKnowledgeClone applies multi-facet avatar persona and secondary review (OAAK)', () => {
    const state = createInitialRpgState();
    const arch = queryKnowledgeClone('系統架構怎麼設計', state, 'architect', 'auditor');
    expect(arch.avatarId).toBe('architect');
    expect(arch.avatarName).toBe('架構總師');
    expect(arch.reviewAvatarId).toBe('auditor');
    expect(arch.reviewAvatarName).toBe('5T 審計官');
    expect(arch.reviewNote).toContain('副化身複核【5T 審計官】');
    expect(arch.answer).toContain('【架構總師】');

    const audit = queryKnowledgeClone('系統架構怎麼設計', state, 'auditor');
    expect(audit.avatarId).toBe('auditor');
    expect(audit.avatarName).toBe('5T 審計官');
    expect(audit.answer).toContain('【5T 審計官】');
  });
});






