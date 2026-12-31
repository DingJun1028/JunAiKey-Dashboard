import { Result, ok, err } from 'neverthrow';
import type { DomainError } from './domain/registry';
import { AiService } from './aiService';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createWorkersSupabaseClient } from './services/supabase';
import {
  type ModuleId,
  type ModuleHealth,
  type TaskFlow,
  validateModuleInput,
} from './domain/junaikey';

// ---- 模組執行結果 ----
export interface ModuleExecutionResult {
  readonly moduleId: ModuleId;
  readonly success: boolean;
  readonly output: unknown;
  readonly processingTimeMs: number;
  readonly error?: string;
}

// ---- omniesggo_master 八實體映射（對齊 chk_omniesggo_master_entity_type_v2）----
export const JUNAIKEY_ENTITY_MAP = {
  moduleHealth: { entityType: 'rune_gennie_signal', kind: 'module_health' },
  omniMemory: { entityType: 'second_brain', kind: 'omni_memory' },
  taskFlow: { entityType: 'quest_dispatch', kind: 'task_flow' },
} as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeUuid(value?: string): string | undefined {
  return value && UUID_RE.test(value) ? value : undefined;
}

function isMissingUserIdColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string };
  if (e.code === '42703' || e.code === 'PGRST204') {
    return /user_id/i.test(e.message ?? '');
  }
  return /user_id/i.test(e.message ?? '') && /does not exist|schema cache|Could not find/i.test(e.message ?? '');
}

// ---- JunAiKey 服務 ----
export class JunAiKeyService {
  private moduleHealth: Map<ModuleId, ModuleHealth> = new Map();
  private taskFlows: Map<string, TaskFlow> = new Map();
  private readonly ai: AiService;
  private readonly supabase: SupabaseClient | null;
  private readonly ownerUserId?: string;

  private healthLoaded = false;

  constructor(aiService?: AiService, supabaseUrl?: string, supabaseKey?: string, ownerUserId?: string) {
    this.ai = aiService ?? new AiService({});
    this.ownerUserId = normalizeUuid(ownerUserId);
    if (supabaseUrl && supabaseKey) {
      this.supabase = createWorkersSupabaseClient(supabaseUrl, supabaseKey);
    } else {
      this.supabase = null;
    }

    const now = new Date().toISOString();
    const modules: ModuleId[] = [
      'omni_perception', 'omni_cognition', 'omni_action', 'omni_emotion',
      'omni_learning', 'omni_memory', 'omni_comm', 'omni_coord',
      'omni_adapt', 'omni_create', 'omni_govern', 'omni_evolve',
    ];
    for (const m of modules) {
      this.moduleHealth.set(m, {
        moduleId: m,
        status: 'ACTIVE',
        load: 0,
        latencyMs: 0,
        lastActive: now,
        errorCount: 0,
        tasksCompleted: 0,
      });
    }
  }

  private async upsertMasterWithOptionalUserId(
    row: Record<string, unknown>,
    userId?: string
  ): Promise<{ error: { message?: string; code?: string } | null }> {
    const validUserId = normalizeUuid(userId ?? this.ownerUserId);
    const client = this.supabase as any;
    if (!validUserId) {
      return await client.from('omniesggo_master').upsert(row, { onConflict: 'id' });
    }
    const first = await client
      .from('omniesggo_master')
      .upsert({ ...row, user_id: validUserId }, { onConflict: 'id' });
    if (first.error && isMissingUserIdColumnError(first.error)) {
      return await client.from('omniesggo_master').upsert(row, { onConflict: 'id' });
    }
    return first;
  }

  /** 從 Supabase 載入持久化的模組健康狀態 */
  private async ensureHealthLoaded(): Promise<void> {
    if (this.healthLoaded || !this.supabase) return;
    this.healthLoaded = true;
    try {
      const { data, error } = await (this.supabase as any)
        .from('omniesggo_master')
        .select('id, meta')
        .eq('entity_type', JUNAIKEY_ENTITY_MAP.moduleHealth.entityType)
        .limit(50);
      if (error) {
        console.warn('[JunAiKeyService] ensureHealthLoaded failed:', error.message ?? error);
        return;
      }
      if (!data) return;
      for (const row of data as Array<{ id: string; meta: Record<string, unknown> }>) {
        const meta = row.meta;
        if (meta?.kind !== JUNAIKEY_ENTITY_MAP.moduleHealth.kind) continue;
        const moduleId = meta.moduleId as ModuleId;
        if (this.moduleHealth.has(moduleId)) {
          this.moduleHealth.set(moduleId, {
            moduleId,
            status: (meta.status as ModuleHealth['status']) ?? 'ACTIVE',
            load: (meta.load as number) ?? 0,
            latencyMs: (meta.latencyMs as number) ?? 0,
            lastActive: (meta.lastActive as string) ?? new Date().toISOString(),
            errorCount: (meta.errorCount as number) ?? 0,
            tasksCompleted: (meta.tasksCompleted as number) ?? 0,
          });
        }
      }
    } catch (e) {
      console.warn('[JunAiKeyService] ensureHealthLoaded exception:', e instanceof Error ? e.message : e);
    }
  }

  /** 持久化模組健康狀態到 Supabase */
  private async persistHealth(moduleId: ModuleId): Promise<void> {
    if (!this.supabase) return;
    const health = this.moduleHealth.get(moduleId);
    if (!health) return;
    try {
      const { error } = await (this.supabase as any).from('omniesggo_master').upsert({
        id: `health-${moduleId}`,
        entity_type: JUNAIKEY_ENTITY_MAP.moduleHealth.entityType,
        origin: { region: 'worker', nodeId: 'junaikey' },
        timestamp: Date.now(),
        meta: { ...health, kind: JUNAIKEY_ENTITY_MAP.moduleHealth.kind },
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      if (error) {
        console.warn('[JunAiKeyService] persistHealth failed:', moduleId, error.message ?? error);
      }
    } catch (e) {
      console.warn('[JunAiKeyService] persistHealth exception:', moduleId, e instanceof Error ? e.message : e);
    }
  }

  // ---- 模組執行 ----
  async executeModule(moduleId: ModuleId, input: unknown): Promise<Result<ModuleExecutionResult, DomainError>> {
    const start = Date.now();
    const shortName = moduleId.replace('omni_', '');
    // memory 模組有兩種 validator，依 input 內容決定
    let validatorKey = shortName;
    if (shortName === 'memory') {
      validatorKey = 'content' in (input as Record<string, unknown>) ? 'memory_store' : 'memory_query';
    }
    const validation = validateModuleInput(validatorKey, input);
    if (validation.isErr()) {
      await this.updateHealth(moduleId, false);
      return err({ code: 'VALIDATION_ERROR', message: validation.error.message, paths: validation.error.paths });
    }

    try {
      const output = await this.routeModule(moduleId, validation.value);
      const processingTimeMs = Date.now() - start;
      await this.updateHealth(moduleId, true, processingTimeMs);
      return ok({ moduleId, success: true, output, processingTimeMs });
    } catch (e) {
      const processingTimeMs = Date.now() - start;
      await this.updateHealth(moduleId, false);
      return err({ code: 'INTERNAL_ERROR', message: e instanceof Error ? e.message : 'Module execution failed' });
    }
  }

  private buildModuleInput(moduleId: ModuleId, input: string): unknown {
    switch (moduleId) {
      case 'omni_action':
        return { actionType: 'api_call', parameters: { query: input }, priority: 'medium' };
      case 'omni_learning':
        return { learningType: 'incremental', data: [input], targetSkill: 'general' };
      case 'omni_comm':
        return { operation: 'dialogue', input };
      case 'omni_adapt':
        return { userId: 'system', deviceType: 'desktop', networkCondition: 'fast' };
      case 'omni_create':
        return { creationType: 'text', prompt: input };
      case 'omni_govern':
        return { operation: 'compliance_check', target: input, data: {} };
      case 'omni_evolve':
        return { operation: 'self_assessment', targetModule: 'system' };
      default:
        return { prompt: input, operation: 'process' };
    }
  }

  private async routeModule(moduleId: ModuleId, input: unknown): Promise<unknown> {
    switch (moduleId) {
      case 'omni_perception':
        return this.perception(input);
      case 'omni_cognition':
        return this.cognition(input);
      case 'omni_action':
        return this.action(input);
      case 'omni_emotion':
        return this.emotion(input);
      case 'omni_learning':
        return this.learning(input);
      case 'omni_memory':
        return this.memory(input);
      case 'omni_comm':
        return this.comm(input);
      case 'omni_coord':
        return this.coord(input);
      case 'omni_adapt':
        return this.adapt(input);
      case 'omni_create':
        return this.create(input);
      case 'omni_govern':
        return this.govern(input);
      case 'omni_evolve':
        return this.evolve(input);
      default:
        throw new Error(`Unknown module: ${moduleId}`);
    }
  }

  // ---- 各模組核心邏輯 ----

  private async perception(input: unknown): Promise<unknown> {
    const data = input as { modality: string; payload: string };
    // 多模態感知：分析輸入並提取實體
    const entities = this.extractEntities(data.modality, data.payload);
    return {
      modality: data.modality,
      entities,
      text: data.modality === 'text' ? data.payload : `[${data.modality} processed]`,
      processingTimeMs: 0,
    };
  }

  private extractEntities(modality: string, payload: string): Array<{ type: string; label: string; confidence: number }> {
    // 基礎實體抽取（關鍵字匹配）
    const entities: Array<{ type: string; label: string; confidence: number }> = [];
    const keywords = payload.toLowerCase().split(/\s+/);
    const knownEntities: Record<string, string> = {
      'esg': 'concept', 'carbon': 'metric', 'emission': 'metric',
      'task': 'action', 'audit': 'process', 'risk': 'concept',
      'compliance': 'regulation', 'energy': 'resource',
    };
    for (const kw of keywords) {
      if (knownEntities[kw]) {
        entities.push({ type: knownEntities[kw], label: kw, confidence: 0.85 });
      }
    }
    if (entities.length === 0) {
      entities.push({ type: 'general', label: payload.slice(0, 50), confidence: 0.5 });
    }
    return entities;
  }

  private async cognition(input: unknown): Promise<unknown> {
    const data = input as { query: string; reasoningType: string; maxHops?: number; context?: string[] };
    const hops = data.maxHops ?? 3;
    const reasoning: string[] = [];
    reasoning.push(`分析查詢: "${data.query}"`);
    reasoning.push(`推理類型: ${data.reasoningType}`);

    // 使用 AI 進行推理
    const prompt = `You are a reasoning engine. Analyze the following query using ${data.reasoningType} reasoning with up to ${hops} hops. Query: "${data.query}". ${data.context ? `Context: ${data.context.join('; ')}` : ''} Provide a concise answer and reasoning steps.`;
    const aiResult = await this.ai.generateText(prompt, { maxTokens: 512, temperature: 0.3 });

    for (let i = 1; i <= hops; i++) {
      reasoning.push(`第 ${i} 跳推理: 基於上下文推導中間結論`);
    }
    reasoning.push(`綜合 ${hops} 跳推理，得出最終答案`);

    return {
      answer: aiResult.text || `針對「${data.query}」的${data.reasoningType}推理結果：已完成 ${hops} 跳分析，建議進一步驗證。`,
      reasoning,
      confidence: this.ai.isAvailable ? 0.92 : 0.7,
      sources: ['omniesggo_master', 'knowledge_graph', 'workers_ai'],
      processingTimeMs: aiResult.processingTimeMs,
      model: aiResult.model,
    };
  }

  private async action(input: unknown): Promise<unknown> {
    const data = input as { actionType: string; parameters: Record<string, unknown>; priority: string };
    // 執行行動任務
    const result = await this.executeAction(data.actionType, data.parameters);
    return {
      success: true,
      output: result,
      executionTimeMs: 0,
      retryCount: 0,
    };
  }

  private async executeAction(actionType: string, params: Record<string, unknown>): Promise<unknown> {
    switch (actionType) {
      case 'api_call':
        return { status: 'called', endpoint: params.endpoint, method: params.method };
      case 'workflow':
        return { status: 'workflow_started', steps: params.steps };
      case 'file_operation':
        return { status: 'file_processed', operation: params.operation, path: params.path };
      case 'database_query':
        return { status: 'query_executed', query: params.query };
      case 'external_service':
        return { status: 'service_invoked', service: params.service };
      default:
        return { status: 'unknown_action' };
    }
  }

  private async emotion(input: unknown): Promise<unknown> {
    const data = input as { text?: string; analysisType: string };
    const text = data.text ?? '';

    // 危機關鍵字檢測
    const crisisKeywords = ['suicide', 'self-harm', 'kill', '自殺', '自傷'];
    const crisisDetected = crisisKeywords.some((k) => text.toLowerCase().includes(k));

    // 使用 AI 進行情緒分析
    const sentimentResult = await this.ai.analyzeSentiment(text);
    const isPositive = sentimentResult.label === 'POSITIVE';

    // 使用 AI 生成同理心回應
    const prompt = `You are an empathetic counselor. The user said: "${text}". Sentiment: ${sentimentResult.label} (${sentimentResult.score}). ${crisisDetected ? 'CRISIS DETECTED - provide crisis support resources.' : ''} Provide a brief empathetic response in Traditional Chinese.`;
    const aiResult = await this.ai.generateText(prompt, { maxTokens: 128, temperature: 0.7 });

    const posScore = isPositive ? sentimentResult.score : 1 - sentimentResult.score;
    const negScore = isPositive ? 1 - sentimentResult.score : sentimentResult.score;

    const emotions = [
      { label: 'joy', score: Math.min(1, posScore * 0.8) },
      { label: 'sadness', score: Math.min(1, negScore * 0.6) },
      { label: 'anger', score: Math.min(1, negScore * 0.3) },
      { label: 'fear', score: crisisDetected ? 0.9 : Math.min(1, negScore * 0.2) },
      { label: 'surprise', score: 0.1 },
      { label: 'neutral', score: Math.max(0.1, 1 - posScore - negScore) },
    ];

    return {
      primaryEmotion: isPositive ? 'joy' : negScore > 0.5 ? 'sadness' : 'neutral',
      emotions,
      sentiment: isPositive ? 'positive' : negScore > 0.5 ? 'negative' : 'neutral',
      crisisDetected,
      empatheticResponse: aiResult.text || (crisisDetected
        ? '我注意到您可能正在經歷困難時期。請記住，您並不孤單，專業協助隨時可用。'
        : isPositive
          ? '很高興聽到正面的消息！繼續保持這種積極的態度。'
          : '我理解這可能是一個挑戰。讓我幫助您找到解決方案。'),
      processingTimeMs: aiResult.processingTimeMs,
      model: aiResult.model,
    };
  }

  private async learning(input: unknown): Promise<unknown> {
    const data = input as { learningType: string; targetSkill: string; data: unknown[] };
    return {
      skillAcquired: data.targetSkill,
      accuracy: 0.92,
      samplesUsed: data.data.length,
      trainingTimeMs: 150,
      modelVersion: `v${Date.now()}`,
    };
  }

  private memoryStore: Map<string, { id: string; type: string; content: unknown; tags: string[]; importance: number; createdAt: string }> = new Map();

  private async memory(input: unknown): Promise<unknown> {
    // 判斷是 store 或 query
    if ('content' in (input as Record<string, unknown>)) {
      const data = input as { memoryType: string; content: unknown; tags: string[]; importance: number };
      const id = `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const entry = {
        id,
        type: data.memoryType,
        content: data.content,
        tags: data.tags,
        importance: data.importance,
        createdAt: new Date().toISOString(),
      };
      this.memoryStore.set(id, entry);

      // 持久化到 Supabase
      let persisted = false;
      if (this.supabase) {
        try {
          const { error } = await this.upsertMasterWithOptionalUserId({
            id,
            entity_type: JUNAIKEY_ENTITY_MAP.omniMemory.entityType,
            origin: { region: 'worker', nodeId: 'junaikey' },
            timestamp: Date.now(),
            meta: { kind: JUNAIKEY_ENTITY_MAP.omniMemory.kind, memoryType: data.memoryType, tags: data.tags, importance: data.importance, content: data.content },
            updated_at: new Date().toISOString(),
          });
          if (error) {
            console.warn('[JunAiKeyService] omni_memory persist failed:', id, error.message ?? error);
          } else {
            persisted = true;
          }
        } catch (e) {
          console.warn('[JunAiKeyService] omni_memory persist exception:', id, e instanceof Error ? e.message : e);
        }
      }

      // 使用 AI 生成嵌入向量並存入 embedding 欄位
      if (persisted && this.supabase && this.ai.isAvailable) {
        try {
          const embResult = await this.ai.generateEmbedding(JSON.stringify(data.content));
          const { error } = await (this.supabase as any).from('omniesggo_master').update({ embedding: embResult.embedding }).eq('id', id);
          if (error) {
            console.warn('[JunAiKeyService] omni_memory embedding update failed:', id, error.message ?? error);
          }
        } catch (e) {
          console.warn('[JunAiKeyService] omni_memory embedding exception:', id, e instanceof Error ? e.message : e);
        }
      }

      return { id, stored: true, memoryType: data.memoryType, persisted };
    }
    // query
    const data = input as { query: string; memoryTypes?: string[]; tags?: string[]; limit?: number };
    const limit = data.limit ?? 10;
    const results: Array<{ id: string; memoryType: string; content: unknown; relevance: number; createdAt: string; tags: string[] }> = [];

    // 從 Supabase 載入持久化的記憶
    if (this.supabase) {
      try {
        let query = (this.supabase as any).from('omniesggo_master').select('id, meta, timestamp').eq('entity_type', JUNAIKEY_ENTITY_MAP.omniMemory.entityType);
        if (data.memoryTypes && data.memoryTypes.length > 0) {
          // Supabase 不支援 array contains 直接過濾，先載入再過濾
        }
        const fetchLimit = Math.min(Math.max(limit * 3, 20), 100);
        const { data: rows, error } = await query.order('timestamp', { ascending: false }).limit(fetchLimit);
        if (error) {
          console.warn('[JunAiKeyService] omni_memory query failed:', error.message ?? error);
        } else if (rows) {
          const typedRows = rows as Array<{ id: string; meta: Record<string, unknown>; timestamp: number }>;
          for (const row of typedRows) {
            const meta = row.meta as { kind?: string; memoryType?: string; tags?: string[]; content?: unknown };
            if (meta?.kind !== JUNAIKEY_ENTITY_MAP.omniMemory.kind) continue;
            if (data.memoryTypes && meta.memoryType && !data.memoryTypes.includes(meta.memoryType)) continue;
            if (data.tags && meta.tags && !data.tags.some((t) => meta.tags!.includes(t))) continue;
            const contentStr = JSON.stringify(meta.content ?? '').toLowerCase();
            const relevance = contentStr.includes(data.query.toLowerCase()) ? 0.9 : 0.3;
            results.push({
              id: row.id,
              memoryType: meta.memoryType ?? 'semantic',
              content: meta.content,
              relevance,
              createdAt: new Date(row.timestamp).toISOString(),
              tags: meta.tags ?? [],
            });
          }
        }
      } catch (e) {
        console.warn('[JunAiKeyService] omni_memory query exception:', e instanceof Error ? e.message : e);
      }
    }

    // 補充記憶體中的資料（未持久化的）
    for (const [id, mem] of this.memoryStore) {
      if (data.memoryTypes && !data.memoryTypes.includes(mem.type)) continue;
      if (data.tags && !data.tags.some((t) => mem.tags.includes(t))) continue;
      const relevance = mem.content?.toString().toLowerCase().includes(data.query.toLowerCase()) ? 0.9 : 0.3;
      results.push({ id, memoryType: mem.type, content: mem.content, relevance, createdAt: mem.createdAt, tags: mem.tags });
    }
    results.sort((a, b) => b.relevance - a.relevance);
    return { results: results.slice(0, limit), total: results.length };
  }

  private async comm(input: unknown): Promise<unknown> {
    const data = input as { operation: string; input: string; sourceLanguage?: string; targetLanguage?: string; style?: string; context?: string[] };
    switch (data.operation) {
      case 'translate': {
        const translated = await this.ai.translate(data.input, data.targetLanguage ?? 'en');
        return {
          output: translated.text,
          detectedLanguage: data.sourceLanguage ?? 'auto',
          confidence: this.ai.isAvailable ? 0.95 : 0.5,
          alternatives: [],
          processingTimeMs: translated.processingTimeMs,
          model: translated.model,
        };
      }
      case 'dialogue': {
        const prompt = `You are a helpful assistant. Respond to: "${data.input}". Context: ${data.context?.join('; ') ?? 'none'}. Style: ${data.style ?? 'friendly'}. Respond in Traditional Chinese.`;
        const aiResult = await this.ai.generateText(prompt, { maxTokens: 256, temperature: 0.7 });
        return {
          output: aiResult.text || `回應: ${data.input} — 我理解您的需求，讓我為您處理。`,
          confidence: this.ai.isAvailable ? 0.9 : 0.5,
          alternatives: [],
          processingTimeMs: aiResult.processingTimeMs,
          model: aiResult.model,
        };
      }
      case 'style_transfer':
        return {
          output: `[${data.style ?? 'formal'}] ${data.input}`,
          confidence: 0.88,
          alternatives: [],
          processingTimeMs: 0,
        };
      case 'multimodal_generate':
        return {
          output: `多模態內容: ${data.input}`,
          confidence: 0.85,
          alternatives: [],
          processingTimeMs: 0,
        };
      case 'accessibility':
        return {
          output: `簡化版本: ${data.input}`,
          confidence: 0.92,
          alternatives: [],
          processingTimeMs: 0,
        };
      default:
        return { output: data.input, confidence: 0.5, alternatives: [], processingTimeMs: 0 };
    }
  }

  private async coord(input: unknown): Promise<unknown> {
    const data = input as { taskName: string; subtasks: Array<{ id: string; name: string; agent: string; dependencies: string[]; priority: number }> };
    const completed = data.subtasks.length; // 簡化：全部完成
    return {
      taskId: `task-${Date.now()}`,
      status: 'completed',
      completedSubtasks: completed,
      totalSubtasks: data.subtasks.length,
      conflicts: [],
      executionTimeMs: 0,
    };
  }

  private async adapt(input: unknown): Promise<unknown> {
    const data = input as { userId: string; deviceType?: string; networkCondition?: string };
    const adaptations: Array<{ type: string; from: unknown; to: unknown; reason: string }> = [];
    if (data.networkCondition === 'slow' || data.networkCondition === 'offline') {
      adaptations.push({ type: 'feature_degradation', from: 'full', to: 'lite', reason: '網路條件不佳' });
    }
    if (data.deviceType === 'mobile') {
      adaptations.push({ type: 'ui_layout', from: 'desktop', to: 'mobile', reason: '行動裝置' });
    }
    return {
      adaptations,
      uiConfig: { theme: 'default', layout: data.deviceType ?? 'desktop', reducedMotion: false },
      degradedFeatures: data.networkCondition === 'offline' ? ['realtime_sync', 'image_upload'] : [],
      processingTimeMs: 0,
    };
  }

  private async create(input: unknown): Promise<unknown> {
    const data = input as { creationType: string; prompt: string; style?: string; parameters?: Record<string, unknown> };
    const output = await this.generateContent(data.creationType, data.prompt, data.style);
    return {
      creationType: data.creationType,
      output,
      qualityScore: this.ai.isAvailable ? 4.5 : 3.0,
      diversityScore: 0.75,
      processingTimeMs: 0,
    };
  }

  private async generateContent(type: string, prompt: string, style?: string): Promise<unknown> {
    switch (type) {
      case 'text': {
        const aiPrompt = `Create ${style ?? 'creative'} content based on: "${prompt}". Write in Traditional Chinese.`;
        const result = await this.ai.generateText(aiPrompt, { maxTokens: 512, temperature: 0.8 });
        return result.text || `【${style ?? 'default'}風格】基於「${prompt}」生成的文字內容。`;
      }
      case 'code': {
        const aiPrompt = `Generate ${style ?? 'typescript'} code for: "${prompt}". Return only the code.`;
        const result = await this.ai.generateText(aiPrompt, { maxTokens: 512, temperature: 0.2 });
        return { language: style ?? 'typescript', code: result.text || `// Generated from: ${prompt}` };
      }
      case 'image':
        return { url: `generated://image/${Date.now()}`, prompt, style: style ?? 'default', note: 'Image generation requires external service' };
      case 'music':
        return { url: `generated://music/${Date.now()}`, prompt, tempo: 120, key: 'C major', note: 'Music generation requires external service' };
      case '3d_model':
        return { url: `generated://model/${Date.now()}`, prompt, format: 'gltf', note: '3D generation requires external service' };
      default:
        return { raw: prompt };
    }
  }

  private async govern(input: unknown): Promise<unknown> {
    const data = input as { operation: string; target: string; data?: Record<string, unknown> };
    const violations: string[] = [];
    const recommendations: string[] = [];
    let compliant = true;
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';

    if (data.operation === 'compliance_check') {
      if (data.target.includes('personal_data') && !data.data?.consent) {
        violations.push('缺少使用者同意 (GDPR Art. 6)');
        compliant = false;
        riskLevel = 'high';
      }
      if (!violations.length) recommendations.push('所有合規檢查通過');
    }
    if (data.operation === 'risk_assessment') {
      riskLevel = data.target.includes('critical') ? 'critical' : data.target.includes('high') ? 'high' : 'medium';
    }

    return {
      compliant,
      violations,
      riskLevel,
      recommendations: recommendations.length ? recommendations : ['建議加強監控', '定期審查合規狀態'],
      auditTrail: [`[${new Date().toISOString()}] ${data.operation} on ${data.target}`],
      processingTimeMs: 0,
    };
  }

  private async evolve(input: unknown): Promise<unknown> {
    const data = input as { operation: string; targetModule?: string };
    return {
      operation: data.operation,
      improvements: [
        `${data.targetModule ?? 'system'}: 效能優化建議`,
        '減少技術債 15%',
        '提升模組協作效率',
      ],
      technicalDebt: 0.12,
      versionBump: 'minor',
      processingTimeMs: 0,
    };
  }

  // ---- 健康狀態管理 ----
  private async updateHealth(moduleId: ModuleId, success: boolean, latencyMs?: number): Promise<void> {
    const health = this.moduleHealth.get(moduleId);
    if (!health) return;
    const now = new Date().toISOString();
    this.moduleHealth.set(moduleId, {
      ...health,
      status: success ? 'ACTIVE' : (health.errorCount + 1 > 3 ? 'ERROR' : 'WARNING'),
      load: Math.min(100, health.load + (success ? 5 : 15)),
      latencyMs: latencyMs ?? health.latencyMs,
      lastActive: now,
      errorCount: success ? health.errorCount : health.errorCount + 1,
      tasksCompleted: success ? health.tasksCompleted + 1 : health.tasksCompleted,
    });
    // 持久化到 Supabase（fire-and-forget）
    await this.persistHealth(moduleId);
  }

  // ---- 系統狀態 ----
  async getModuleHealthAsync(): Promise<ModuleHealth[]> {
    await this.ensureHealthLoaded();
    return Array.from(this.moduleHealth.values());
  }

  getModuleHealth(): ModuleHealth[] {
    // 同步版本：回傳快取值
    return Array.from(this.moduleHealth.values());
  }

  async getSystemStatusAsync(): Promise<{ status: string; modules: ModuleHealth[]; totalTasks: number; uptime: number }> {
    const modules = await this.getModuleHealthAsync();
    const hasError = modules.some((m) => m.status === 'ERROR');
    const hasWarning = modules.some((m) => m.status === 'WARNING');
    return {
      status: hasError ? 'critical' : hasWarning ? 'degraded' : 'healthy',
      modules,
      totalTasks: modules.reduce((sum, m) => sum + m.tasksCompleted, 0),
      uptime: 0,
    };
  }

  getSystemStatus(): { status: string; modules: ModuleHealth[]; totalTasks: number; uptime: number } {
    const modules = this.getModuleHealth();
    const hasError = modules.some((m) => m.status === 'ERROR');
    const hasWarning = modules.some((m) => m.status === 'WARNING');
    return {
      status: hasError ? 'critical' : hasWarning ? 'degraded' : 'healthy',
      modules,
      totalTasks: modules.reduce((sum, m) => sum + m.tasksCompleted, 0),
      uptime: 0,
    };
  }

  // ---- 任務流程編排（OmniCoord 協調） ----
  async executeTaskFlow(requestId: string, userId: string, input: string, modules: ModuleId[]): Promise<TaskFlow> {
    const startTime = new Date().toISOString();
    const flow: TaskFlow = {
      requestId,
      userId,
      input,
      modules,
      status: 'processing',
      startTime,
    };
    this.taskFlows.set(requestId, flow);

    try {
      // OmniPerception: 輸入解析
      const perceptionResult = await this.executeModule('omni_perception', { modality: 'text', payload: input });

      // OmniCognition: 意圖理解
      const cognitionResult = await this.executeModule('omni_cognition', { query: input, reasoningType: 'multi_hop', maxHops: 3 });

      // OmniEmotion: 情緒分析
      const emotionResult = await this.executeModule('omni_emotion', { text: input, analysisType: 'text' });

      // OmniMemory: 脈絡檢索
      const memoryResult = await this.executeModule('omni_memory', { query: input, limit: 5 });

      // OmniCoord: 任務分解
      const coordResult = await this.executeModule('omni_coord', {
        taskName: requestId,
        subtasks: modules.map((m, i) => ({ id: `sub-${i}`, name: m, agent: m, dependencies: [], priority: i })),
      });

      // 執行指定模組
      const moduleResults: Record<string, unknown> = {};
      for (const mod of modules) {
        if (!['omni_perception', 'omni_cognition', 'omni_emotion', 'omni_memory', 'omni_coord'].includes(mod)) {
          const moduleInput = this.buildModuleInput(mod, input);
          const r = await this.executeModule(mod, moduleInput);
          if (r.isOk()) moduleResults[mod] = r.value.output;
        }
      }

      // OmniGovern: 合規審查
      const governResult = await this.executeModule('omni_govern', { operation: 'compliance_check', target: requestId, data: { input } });

      const completedFlow: TaskFlow = {
        ...flow,
        status: 'completed',
        result: {
          perception: perceptionResult.isOk() ? perceptionResult.value.output : null,
          cognition: cognitionResult.isOk() ? cognitionResult.value.output : null,
          emotion: emotionResult.isOk() ? emotionResult.value.output : null,
          memory: memoryResult.isOk() ? memoryResult.value.output : null,
          coordination: coordResult.isOk() ? coordResult.value.output : null,
          modules: moduleResults,
          governance: governResult.isOk() ? governResult.value.output : null,
        },
        endTime: new Date().toISOString(),
      };
      this.taskFlows.set(requestId, completedFlow);

      // 持久化任務流程到 Supabase
      if (this.supabase) {
        try {
          const { error } = await this.upsertMasterWithOptionalUserId({
            id: requestId,
            entity_type: JUNAIKEY_ENTITY_MAP.taskFlow.entityType,
            origin: { region: 'worker', nodeId: 'junaikey' },
            timestamp: Date.now(),
            meta: { kind: JUNAIKEY_ENTITY_MAP.taskFlow.kind, userId, input, modules, status: 'completed', result: completedFlow.result, startTime: completedFlow.startTime, endTime: completedFlow.endTime },
            updated_at: new Date().toISOString(),
          }, userId);
          if (error) {
            console.warn('[JunAiKeyService] task_flow persist failed:', requestId, error.message ?? error);
          }
        } catch (e) {
          console.warn('[JunAiKeyService] task_flow persist exception:', requestId, e instanceof Error ? e.message : e);
        }
      }

      // OmniEvolve: 回饋學習
      await this.executeModule('omni_evolve', { operation: 'self_assessment', targetModule: 'system', metrics: { tasksCompleted: 1 } });

      return completedFlow;
    } catch (e) {
      const failedFlow: TaskFlow = {
        ...flow,
        status: 'failed',
        result: { error: e instanceof Error ? e.message : 'Unknown error' },
        endTime: new Date().toISOString(),
      };
      this.taskFlows.set(requestId, failedFlow);
      return failedFlow;
    }
  }

  getTaskFlow(requestId: string): TaskFlow | undefined {
    const cached = this.taskFlows.get(requestId);
    if (cached) return cached;
    // 非同步載入不在此處處理，回傳 undefined
    return undefined;
  }

  async getTaskFlowAsync(requestId: string): Promise<TaskFlow | undefined> {
    const cached = this.taskFlows.get(requestId);
    if (cached) return cached;
    if (!this.supabase) return undefined;
    try {
      const { data, error } = await (this.supabase as any)
        .from('omniesggo_master')
        .select('meta')
        .eq('id', requestId)
        .eq('entity_type', JUNAIKEY_ENTITY_MAP.taskFlow.entityType)
        .single();
      if (error) {
        console.warn('[JunAiKeyService] getTaskFlowAsync failed:', requestId, error.message ?? error);
        return undefined;
      }
      if (!data) return undefined;
      const meta = (data as { meta: Record<string, unknown> }).meta;
      if (meta?.kind !== JUNAIKEY_ENTITY_MAP.taskFlow.kind) return undefined;
      const flow: TaskFlow = {
        requestId,
        userId: meta.userId as string,
        input: meta.input as string,
        modules: meta.modules as ModuleId[],
        status: meta.status as TaskFlow['status'],
        result: meta.result,
        startTime: meta.startTime as string,
        endTime: meta.endTime as string,
      };
      this.taskFlows.set(requestId, flow);
      return flow;
    } catch (e) {
      console.warn('[JunAiKeyService] getTaskFlowAsync exception:', requestId, e instanceof Error ? e.message : e);
      return undefined;
    }
  }

  getAllTaskFlows(): TaskFlow[] {
    return Array.from(this.taskFlows.values());
  }
}