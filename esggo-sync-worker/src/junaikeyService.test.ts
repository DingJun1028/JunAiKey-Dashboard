import { describe, it, expect, vi } from 'vitest';
import { JunAiKeyService, JUNAIKEY_ENTITY_MAP } from './junaikeyService';
import { AiService } from './aiService';

describe('JunAiKeyService', () => {
  const service = new JunAiKeyService(new AiService({}));

  describe('Module execution', () => {
    it('omni_perception should extract entities from text', async () => {
      const result = await service.executeModule('omni_perception', { modality: 'text', payload: 'ESG carbon audit task' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { entities: Array<{ label: string }> };
        expect(output.entities.length).toBeGreaterThan(0);
        expect(output.entities.some((e) => e.label === 'esg')).toBe(true);
      }
    });

    it('omni_cognition should return reasoning', async () => {
      const result = await service.executeModule('omni_cognition', { query: 'What is ESG?', reasoningType: 'multi_hop', maxHops: 2 });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { answer: string; reasoning: string[] };
        expect(output.answer).toBeTruthy();
        expect(output.reasoning.length).toBeGreaterThan(0);
      }
    });

    it('omni_action should execute API call', async () => {
      const result = await service.executeModule('omni_action', { actionType: 'api_call', parameters: { endpoint: '/test' }, priority: 'medium' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { success: boolean };
        expect(output.success).toBe(true);
      }
    });

    it('omni_emotion should detect sentiment', async () => {
      const result = await service.executeModule('omni_emotion', { text: 'This is great!', analysisType: 'text' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { sentiment: string; crisisDetected: boolean };
        expect(output.crisisDetected).toBe(false);
        expect(['positive', 'negative', 'neutral']).toContain(output.sentiment);
      }
    });

    it('omni_emotion should detect crisis', async () => {
      const result = await service.executeModule('omni_emotion', { text: 'I want to self-harm', analysisType: 'text' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { crisisDetected: boolean };
        expect(output.crisisDetected).toBe(true);
      }
    });

    it('omni_learning should acquire skill', async () => {
      const result = await service.executeModule('omni_learning', { learningType: 'incremental', data: [1, 2, 3], targetSkill: 'test-skill' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { skillAcquired: string; accuracy: number };
        expect(output.skillAcquired).toBe('test-skill');
        expect(output.accuracy).toBeGreaterThan(0);
      }
    });

    it('omni_memory should store and query', async () => {
      const storeResult = await service.executeModule('omni_memory', { memoryType: 'semantic', content: 'test memory', tags: ['test'], importance: 0.5 });
      expect(storeResult.isOk()).toBe(true);

      const queryResult = await service.executeModule('omni_memory', { query: 'test', limit: 5 });
      expect(queryResult.isOk()).toBe(true);
      if (queryResult.isOk()) {
        const output = queryResult.value.output as { results: unknown[]; total: number };
        expect(output.total).toBeGreaterThan(0);
      }
    });

    it('omni_comm should translate', async () => {
      const result = await service.executeModule('omni_comm', { operation: 'translate', input: 'hello', targetLanguage: 'zh' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { output: string };
        expect(output.output).toBeTruthy();
      }
    });

    it('omni_coord should coordinate tasks', async () => {
      const result = await service.executeModule('omni_coord', { taskName: 'test-task', subtasks: [{ id: '1', name: 'sub1', agent: 'a', dependencies: [], priority: 1 }] });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { status: string; totalSubtasks: number };
        expect(output.status).toBe('completed');
        expect(output.totalSubtasks).toBe(1);
      }
    });

    it('omni_adapt should adapt context', async () => {
      const result = await service.executeModule('omni_adapt', { userId: 'user-1', deviceType: 'mobile', networkCondition: 'slow' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { adaptations: unknown[]; degradedFeatures: string[] };
        expect(output.adaptations.length).toBeGreaterThan(0);
      }
    });

    it('omni_create should generate content', async () => {
      const result = await service.executeModule('omni_create', { creationType: 'text', prompt: 'Write a poem' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { creationType: string; output: unknown };
        expect(output.creationType).toBe('text');
        expect(output.output).toBeTruthy();
      }
    });

    it('omni_govern should check compliance', async () => {
      const result = await service.executeModule('omni_govern', { operation: 'compliance_check', target: 'user_data', data: { consent: true } });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { compliant: boolean; riskLevel: string };
        expect(output.compliant).toBe(true);
      }
    });

    it('omni_evolve should self-assess', async () => {
      const result = await service.executeModule('omni_evolve', { operation: 'self_assessment', targetModule: 'system' });
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        const output = result.value.output as { improvements: string[] };
        expect(output.improvements.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Validation', () => {
    it('should reject invalid module input', async () => {
      const result = await service.executeModule('omni_perception', { invalid: true });
      expect(result.isErr()).toBe(true);
    });

    it('should reject unknown module', async () => {
      const result = await service.executeModule('omni_unknown' as any, { test: true });
      expect(result.isErr()).toBe(true);
    });
  });

  describe('Task flow', () => {
    it('should execute a complete task flow', async () => {
      const flow = await service.executeTaskFlow('test-req-1', 'user-1', 'ESG audit', ['omni_create', 'omni_govern']);
      expect(flow.status).toBe('completed');
      expect(flow.result).toBeTruthy();
    });

    it('should track module health', () => {
      const health = service.getModuleHealth();
      expect(health.length).toBe(12);
      expect(health.every((h) => h.status === 'ACTIVE' || h.status === 'WARNING')).toBe(true);
    });

    it('should report system status', () => {
      const status = service.getSystemStatus();
      expect(['healthy', 'degraded', 'critical']).toContain(status.status);
      expect(status.modules.length).toBe(12);
    });
  });

  describe('Supabase 8-entity persistence mapping', () => {
    const ALLOWED_ENTITIES = new Set([
      'quest_dispatch',
      'economy_pulse',
      'citadel_layout',
      'omnicard_tcg',
      'karma_truth_log',
      'second_brain',
      'rune_gennie_signal',
      'entropy_evolution',
    ]);

    it('maps all JunAiKey entity types inside the 8-entity CHECK constraint', () => {
      expect(ALLOWED_ENTITIES.has(JUNAIKEY_ENTITY_MAP.moduleHealth.entityType)).toBe(true);
      expect(ALLOWED_ENTITIES.has(JUNAIKEY_ENTITY_MAP.omniMemory.entityType)).toBe(true);
      expect(ALLOWED_ENTITIES.has(JUNAIKEY_ENTITY_MAP.taskFlow.entityType)).toBe(true);
    });

    it('persists omni_memory under second_brain with meta.kind and marks persisted=false on Supabase error', async () => {
      const upserts: Array<Record<string, unknown>> = [];
      let nextError: { message: string } | null = null;
      const mockSupabase = {
        from: () => ({
          upsert: async (row: Record<string, unknown>) => {
            upserts.push(row);
            return { error: nextError };
          },
          select: () => ({
            eq: () => ({
              limit: async () => ({ data: [], error: null }),
              order: () => ({
                limit: async () => ({
                  data: [
                    { id: 'mem-ok', meta: { kind: 'omni_memory', memoryType: 'semantic', content: 'mapped match', tags: [] }, timestamp: 1700000000000 },
                    { id: 'note-other', meta: { kind: 'plain_note', content: 'mapped match' }, timestamp: 1700000001000 },
                  ],
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      const svc = new JunAiKeyService(new AiService({}));
      (svc as any).supabase = mockSupabase;

      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const okStore = await svc.executeModule('omni_memory', { memoryType: 'semantic', content: 'ok', tags: ['t'], importance: 0.5 });
      expect(okStore.isOk()).toBe(true);
      if (okStore.isOk()) {
        expect((okStore.value.output as { persisted: boolean }).persisted).toBe(true);
      }

      expect(upserts.some((r) => r.entity_type === 'second_brain' && (r.meta as Record<string, unknown>)?.kind === 'omni_memory')).toBe(true);
      expect(upserts.some((r) => r.entity_type === 'rune_gennie_signal' && (r.meta as Record<string, unknown>)?.kind === 'module_health')).toBe(true);

      nextError = { message: 'CHECK constraint violation' };
      const errStore = await svc.executeModule('omni_memory', { memoryType: 'semantic', content: 'fail', tags: ['t'], importance: 0.5 });
      expect(errStore.isOk()).toBe(true);
      if (errStore.isOk()) {
        expect((errStore.value.output as { persisted: boolean }).persisted).toBe(false);
      }
      expect(warnSpy).toHaveBeenCalled();

      const query = await svc.executeModule('omni_memory', { query: 'mapped', limit: 5 });
      expect(query.isOk()).toBe(true);
      if (query.isOk()) {
        const ids = (query.value.output as { results: Array<{ id: string }> }).results.map((r) => r.id);
        expect(ids).toContain('mem-ok');
        expect(ids).not.toContain('note-other');
      }
      warnSpy.mockRestore();
    });

    it('persists task_flow under quest_dispatch with meta.kind and filters unrelated rows on async read', async () => {
      const upserts: Array<Record<string, unknown>> = [];
      const mockSupabase = {
        from: () => ({
          upsert: async (row: Record<string, unknown>) => {
            upserts.push(row);
            return { error: null };
          },
          select: () => ({
            eq: (_col: string, val: string) => ({
              eq: () => ({
                single: async () => ({
                  data: val === 'req-wrong-kind'
                    ? { meta: { kind: 'other', userId: 'u', input: 'x', modules: [], status: 'completed', result: {}, startTime: '', endTime: '' } }
                    : { meta: { kind: 'task_flow', userId: 'u1', input: 'ESG', modules: ['omni_create'], status: 'completed', result: { ok: true }, startTime: 't0', endTime: 't1' } },
                  error: null,
                }),
              }),
              limit: async () => ({ data: [], error: null }),
            }),
          }),
        }),
      };

      const svc = new JunAiKeyService(new AiService({}));
      (svc as any).supabase = mockSupabase;

      await svc.executeTaskFlow('req-mapped-1', 'u1', 'ESG check', ['omni_create']);
      expect(upserts.some((r) => r.id === 'req-mapped-1' && r.entity_type === 'quest_dispatch' && (r.meta as Record<string, unknown>)?.kind === 'task_flow')).toBe(true);

      expect(await svc.getTaskFlowAsync('req-wrong-kind')).toBeUndefined();
      const loaded = await svc.getTaskFlowAsync('req-from-db');
      expect(loaded?.requestId).toBe('req-from-db');
    });

    it('attaches valid UUID user_id on task_flow upsert and retries without it pre-migration', async () => {
      const uid = '11111111-2222-3333-4444-555555555555';
      const upserts: Array<Record<string, unknown>> = [];
      let shouldFailMissingCol = true;
      const mockSupabase = {
        from: () => ({
          upsert: async (row: Record<string, unknown>) => {
            upserts.push(row);
            if (shouldFailMissingCol && 'user_id' in row) {
              shouldFailMissingCol = false;
              return { error: { code: '42703', message: 'column "user_id" does not exist' } };
            }
            return { error: null };
          },
          select: () => ({
            eq: () => ({
              limit: async () => ({ data: [], error: null }),
            }),
          }),
        }),
      };

      const svc = new JunAiKeyService(new AiService({}));
      (svc as any).supabase = mockSupabase;

      await svc.executeTaskFlow('req-uid-flow', uid, 'owner isolation check', ['omni_create']);
      const flowUpserts = upserts.filter((r) => r.id === 'req-uid-flow');
      expect(flowUpserts).toHaveLength(2);
      expect(flowUpserts[0]?.user_id).toBe(uid);
      expect(flowUpserts[1]).not.toHaveProperty('user_id');
    });
  });
});