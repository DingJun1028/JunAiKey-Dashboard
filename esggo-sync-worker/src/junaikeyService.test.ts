import { describe, it, expect } from 'vitest';
import { JunAiKeyService } from './junaikeyService';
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

  describe('Supabase 8-entity contract & error visibility', () => {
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

    it('maps module_health, omni_memory, and task_flow into allowed 8-entity types with subType', async () => {
      const upserts: Array<{ entity_type: string; meta: Record<string, unknown> }> = [];
      const svc = new JunAiKeyService();
      (svc as any).supabase = {
        from: () => ({
          select: () => ({
            eq: () => ({
              limit: async () => ({ data: [], error: null }),
              order: () => ({ limit: async () => ({ data: [], error: null }) }),
            }),
          }),
          upsert: async (row: { entity_type: string; meta: Record<string, unknown> }) => {
            upserts.push(row);
            return { error: null };
          },
          update: () => ({ eq: async () => ({ error: null }) }),
        }),
      };

      const memRes = await svc.executeModule('omni_memory', {
        memoryType: 'semantic',
        content: { note: '8-entity check' },
        tags: ['test'],
        importance: 0.8,
      });
      expect(memRes.isOk()).toBe(true);
      if (memRes.isOk()) {
        expect((memRes.value.output as { persisted: boolean }).persisted).toBe(true);
      }
      await svc.executeTaskFlow('flow-8e-1', 'user-1', 'verify 8 entities', ['omni_govern']);

      expect(upserts.length).toBeGreaterThanOrEqual(3);
      for (const row of upserts) {
        expect(ALLOWED_ENTITIES.has(row.entity_type)).toBe(true);
        expect(typeof row.meta.subType).toBe('string');
      }
      expect(upserts.some((r) => r.entity_type === 'second_brain' && r.meta.subType === 'omni_memory')).toBe(true);
      expect(upserts.some((r) => r.entity_type === 'entropy_evolution' && r.meta.subType === 'module_health')).toBe(true);
      expect(upserts.some((r) => r.entity_type === 'quest_dispatch' && r.meta.subType === 'task_flow')).toBe(true);
    });

    it('logs structured warning and reports persisted=false when Supabase upsert fails', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const svc = new JunAiKeyService();
        (svc as any).supabase = {
          from: () => ({
            select: () => ({
              eq: () => ({
                limit: async () => ({ data: null, error: { message: 'db down' } }),
              }),
            }),
            upsert: async () => ({ error: { message: 'check constraint violation' } }),
          }),
        };

        const memRes = await svc.executeModule('omni_memory', {
          memoryType: 'semantic',
          content: { note: 'fail check' },
          tags: ['test'],
          importance: 0.5,
        });
        expect(memRes.isOk()).toBe(true);
        if (memRes.isOk()) {
          expect((memRes.value.output as { persisted: boolean }).persisted).toBe(false);
        }
        expect(warnSpy).toHaveBeenCalled();
        const logged = String(warnSpy.mock.calls.map((c) => c[0]).join('\n'));
        expect(logged).toContain('junaikey_supabase_error');
        expect(logged).toContain('persist_omni_memory');
      } finally {
        warnSpy.mockRestore();
      }
    });
  });
});