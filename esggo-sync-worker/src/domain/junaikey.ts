import { Type, type Static } from '@sinclair/typebox';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { Result, ok, err } from 'neverthrow';

// ============================================================
// JunAiKey 萬能系統 - 12 大模組契約定義
// ============================================================

export const ModuleIdSchema = Type.Union([
  Type.Literal('omni_perception'),
  Type.Literal('omni_cognition'),
  Type.Literal('omni_action'),
  Type.Literal('omni_emotion'),
  Type.Literal('omni_learning'),
  Type.Literal('omni_memory'),
  Type.Literal('omni_comm'),
  Type.Literal('omni_coord'),
  Type.Literal('omni_adapt'),
  Type.Literal('omni_create'),
  Type.Literal('omni_govern'),
  Type.Literal('omni_evolve'),
]);

export type ModuleId = Static<typeof ModuleIdSchema>;

export const ModuleStatusSchema = Type.Union([
  Type.Literal('ACTIVE'),
  Type.Literal('WARNING'),
  Type.Literal('ERROR'),
  Type.Literal('OFFLINE'),
]);

export type ModuleStatus = Static<typeof ModuleStatusSchema>;

// ---- OmniPerception 👁️ 萬能感知 ----
export const PerceptionInputSchema = Type.Object({
  modality: Type.Union([
    Type.Literal('image'),
    Type.Literal('audio'),
    Type.Literal('text'),
    Type.Literal('sensor'),
    Type.Literal('stream'),
  ]),
  payload: Type.String({ minLength: 1 }),
  metadata: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type PerceptionInput = Static<typeof PerceptionInputSchema>;

export const PerceptionResultSchema = Type.Object({
  modality: Type.String(),
  entities: Type.Array(Type.Object({
    type: Type.String(),
    label: Type.String(),
    confidence: Type.Number({ minimum: 0, maximum: 1 }),
    boundingBox: Type.Optional(Type.Object({
      x: Type.Number(),
      y: Type.Number(),
      width: Type.Number(),
      height: Type.Number(),
    })),
  })),
  text: Type.Optional(Type.String()),
  sentiment: Type.Optional(Type.String()),
  processingTimeMs: Type.Number(),
});

export type PerceptionResult = Static<typeof PerceptionResultSchema>;

// ---- OmniCognition 🧠 萬能認知 ----
export const CognitionQuerySchema = Type.Object({
  query: Type.String({ minLength: 1 }),
  context: Type.Optional(Type.Array(Type.String())),
  reasoningType: Type.Union([
    Type.Literal('deductive'),
    Type.Literal('inductive'),
    Type.Literal('causal'),
    Type.Literal('multi_hop'),
    Type.Literal('uncertainty'),
  ]),
  maxHops: Type.Optional(Type.Integer({ minimum: 1, maximum: 10 })),
});

export type CognitionQuery = Static<typeof CognitionQuerySchema>;

export const CognitionResultSchema = Type.Object({
  answer: Type.String(),
  reasoning: Type.Array(Type.String()),
  confidence: Type.Number({ minimum: 0, maximum: 1 }),
  sources: Type.Array(Type.String()),
  processingTimeMs: Type.Number(),
});

export type CognitionResult = Static<typeof CognitionResultSchema>;

// ---- OmniAction ⚡ 萬能行動 ----
export const ActionTaskSchema = Type.Object({
  actionType: Type.Union([
    Type.Literal('api_call'),
    Type.Literal('workflow'),
    Type.Literal('file_operation'),
    Type.Literal('database_query'),
    Type.Literal('external_service'),
  ]),
  parameters: Type.Record(Type.String(), Type.Unknown()),
  priority: Type.Union([Type.Literal('low'), Type.Literal('medium'), Type.Literal('high'), Type.Literal('critical')]),
  retryPolicy: Type.Optional(Type.Object({
    maxRetries: Type.Integer({ minimum: 0, maximum: 10 }),
    backoffMs: Type.Integer({ minimum: 100 }),
  })),
});

export type ActionTask = Static<typeof ActionTaskSchema>;

export const ActionResultSchema = Type.Object({
  success: Type.Boolean(),
  output: Type.Unknown(),
  error: Type.Optional(Type.String()),
  executionTimeMs: Type.Number(),
  retryCount: Type.Integer({ minimum: 0 }),
});

export type ActionResult = Static<typeof ActionResultSchema>;

// ---- OmniEmotion 💛 萬能情感 ----
export const EmotionAnalysisSchema = Type.Object({
  text: Type.Optional(Type.String()),
  audioUrl: Type.Optional(Type.String()),
  imageUrl: Type.Optional(Type.String()),
  analysisType: Type.Union([
    Type.Literal('text'),
    Type.Literal('voice'),
    Type.Literal('facial'),
    Type.Literal('physiological'),
    Type.Literal('empathetic_response'),
  ]),
});

export type EmotionAnalysis = Static<typeof EmotionAnalysisSchema>;

export const EmotionResultSchema = Type.Object({
  primaryEmotion: Type.String(),
  emotions: Type.Array(Type.Object({
    label: Type.String(),
    score: Type.Number({ minimum: 0, maximum: 1 }),
  })),
  sentiment: Type.Union([Type.Literal('positive'), Type.Literal('negative'), Type.Literal('neutral')]),
  crisisDetected: Type.Boolean(),
  empatheticResponse: Type.Optional(Type.String()),
  processingTimeMs: Type.Number(),
});

export type EmotionResult = Static<typeof EmotionResultSchema>;

// ---- OmniLearning 📚 萬能學習 ----
export const LearningRequestSchema = Type.Object({
  learningType: Type.Union([
    Type.Literal('incremental'),
    Type.Literal('transfer'),
    Type.Literal('active'),
    Type.Literal('curriculum'),
    Type.Literal('federated'),
  ]),
  data: Type.Array(Type.Unknown()),
  targetSkill: Type.String({ minLength: 1 }),
  config: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type LearningRequest = Static<typeof LearningRequestSchema>;

export const LearningResultSchema = Type.Object({
  skillAcquired: Type.String(),
  accuracy: Type.Number({ minimum: 0, maximum: 1 }),
  samplesUsed: Type.Integer({ minimum: 0 }),
  trainingTimeMs: Type.Number(),
  modelVersion: Type.String(),
});

export type LearningResult = Static<typeof LearningResultSchema>;

// ---- OmniMemory 💾 萬能記憶 ----
export const MemoryStoreSchema = Type.Object({
  memoryType: Type.Union([
    Type.Literal('semantic'),
    Type.Literal('episodic'),
    Type.Literal('procedural'),
    Type.Literal('working'),
  ]),
  content: Type.Unknown(),
  tags: Type.Array(Type.String()),
  importance: Type.Number({ minimum: 0, maximum: 1 }),
  context: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type MemoryStore = Static<typeof MemoryStoreSchema>;

export const MemoryQuerySchema = Type.Object({
  query: Type.String({ minLength: 1 }),
  memoryTypes: Type.Optional(Type.Array(Type.String())),
  tags: Type.Optional(Type.Array(Type.String())),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  threshold: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
});

export type MemoryQuery = Static<typeof MemoryQuerySchema>;

export const MemoryResultSchema = Type.Object({
  id: Type.String(),
  memoryType: Type.String(),
  content: Type.Unknown(),
  relevance: Type.Number({ minimum: 0, maximum: 1 }),
  createdAt: Type.String(),
  tags: Type.Array(Type.String()),
});

export type MemoryResult = Static<typeof MemoryResultSchema>;

// ---- OmniComm 💬 萬能溝通 ----
export const CommRequestSchema = Type.Object({
  operation: Type.Union([
    Type.Literal('translate'),
    Type.Literal('dialogue'),
    Type.Literal('style_transfer'),
    Type.Literal('multimodal_generate'),
    Type.Literal('accessibility'),
  ]),
  input: Type.String({ minLength: 1 }),
  sourceLanguage: Type.Optional(Type.String()),
  targetLanguage: Type.Optional(Type.String()),
  style: Type.Optional(Type.String()),
  context: Type.Optional(Type.Array(Type.String())),
});

export type CommRequest = Static<typeof CommRequestSchema>;

export const CommResultSchema = Type.Object({
  output: Type.String(),
  detectedLanguage: Type.Optional(Type.String()),
  confidence: Type.Number({ minimum: 0, maximum: 1 }),
  alternatives: Type.Array(Type.String()),
  processingTimeMs: Type.Number(),
});

export type CommResult = Static<typeof CommResultSchema>;

// ---- OmniCoord 🔗 萬能協調 ----
export const CoordTaskSchema = Type.Object({
  taskName: Type.String({ minLength: 1 }),
  subtasks: Type.Array(Type.Object({
    id: Type.String(),
    name: Type.String(),
    agent: Type.String(),
    dependencies: Type.Array(Type.String()),
    priority: Type.Integer({ minimum: 0 }),
  })),
  resources: Type.Optional(Type.Record(Type.String(), Type.Number())),
  deadline: Type.Optional(Type.String()),
});

export type CoordTask = Static<typeof CoordTaskSchema>;

export const CoordResultSchema = Type.Object({
  taskId: Type.String(),
  status: Type.Union([Type.Literal('completed'), Type.Literal('partial'), Type.Literal('failed')]),
  completedSubtasks: Type.Integer({ minimum: 0 }),
  totalSubtasks: Type.Integer({ minimum: 0 }),
  conflicts: Type.Array(Type.String()),
  executionTimeMs: Type.Number(),
});

export type CoordResult = Static<typeof CoordResultSchema>;

// ---- OmniAdapt 🔄 萬能適應 ----
export const AdaptContextSchema = Type.Object({
  userId: Type.String({ minLength: 1 }),
  deviceType: Type.Optional(Type.String()),
  networkCondition: Type.Optional(Type.Union([Type.Literal('fast'), Type.Literal('slow'), Type.Literal('offline')])),
  timeOfDay: Type.Optional(Type.String()),
  location: Type.Optional(Type.String()),
  preferences: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type AdaptContext = Static<typeof AdaptContextSchema>;

export const AdaptResultSchema = Type.Object({
  adaptations: Type.Array(Type.Object({
    type: Type.String(),
    from: Type.Unknown(),
    to: Type.Unknown(),
    reason: Type.String(),
  })),
  uiConfig: Type.Record(Type.String(), Type.Unknown()),
  degradedFeatures: Type.Array(Type.String()),
  processingTimeMs: Type.Number(),
});

export type AdaptResult = Static<typeof AdaptResultSchema>;

// ---- OmniCreate ✨ 萬能創造 ----
export const CreateRequestSchema = Type.Object({
  creationType: Type.Union([
    Type.Literal('text'),
    Type.Literal('image'),
    Type.Literal('music'),
    Type.Literal('code'),
    Type.Literal('3d_model'),
  ]),
  prompt: Type.String({ minLength: 1 }),
  style: Type.Optional(Type.String()),
  parameters: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type CreateRequest = Static<typeof CreateRequestSchema>;

export const CreateResultSchema = Type.Object({
  creationType: Type.String(),
  output: Type.Unknown(),
  qualityScore: Type.Number({ minimum: 0, maximum: 5 }),
  diversityScore: Type.Number({ minimum: 0, maximum: 1 }),
  processingTimeMs: Type.Number(),
});

export type CreateResult = Static<typeof CreateResultSchema>;

// ---- OmniGovern ⚖️ 萬能治理 ----
export const GovernRequestSchema = Type.Object({
  operation: Type.Union([
    Type.Literal('compliance_check'),
    Type.Literal('risk_assessment'),
    Type.Literal('ethics_review'),
    Type.Literal('resource_governance'),
    Type.Literal('goal_alignment'),
  ]),
  target: Type.String({ minLength: 1 }),
  data: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
  regulations: Type.Optional(Type.Array(Type.String())),
});

export type GovernRequest = Static<typeof GovernRequestSchema>;

export const GovernResultSchema = Type.Object({
  compliant: Type.Boolean(),
  violations: Type.Array(Type.String()),
  riskLevel: Type.Union([Type.Literal('low'), Type.Literal('medium'), Type.Literal('high'), Type.Literal('critical')]),
  recommendations: Type.Array(Type.String()),
  auditTrail: Type.Array(Type.String()),
  processingTimeMs: Type.Number(),
});

export type GovernResult = Static<typeof GovernResultSchema>;

// ---- OmniEvolve 🦋 萬能進化 ----
export const EvolveRequestSchema = Type.Object({
  operation: Type.Union([
    Type.Literal('self_assessment'),
    Type.Literal('architecture_evolution'),
    Type.Literal('ecosystem_extension'),
    Type.Literal('knowledge_transfer'),
    Type.Literal('technology_scouting'),
  ]),
  targetModule: Type.Optional(Type.String()),
  metrics: Type.Optional(Type.Record(Type.String(), Type.Number())),
  config: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type EvolveRequest = Static<typeof EvolveRequestSchema>;

export const EvolveResultSchema = Type.Object({
  operation: Type.String(),
  improvements: Type.Array(Type.String()),
  technicalDebt: Type.Number(),
  versionBump: Type.Optional(Type.String()),
  processingTimeMs: Type.Number(),
});

export type EvolveResult = Static<typeof EvolveResultSchema>;

// ---- 模組狀態追蹤 ----
export const ModuleHealthSchema = Type.Object({
  moduleId: ModuleIdSchema,
  status: ModuleStatusSchema,
  load: Type.Number({ minimum: 0, maximum: 100 }),
  latencyMs: Type.Number(),
  lastActive: Type.String(),
  errorCount: Type.Integer({ minimum: 0 }),
  tasksCompleted: Type.Integer({ minimum: 0 }),
});

export type ModuleHealth = Static<typeof ModuleHealthSchema>;

export const ModuleRegistrySchema = Type.Object({
  modules: Type.Array(ModuleHealthSchema),
  systemStatus: Type.Union([Type.Literal('healthy'), Type.Literal('degraded'), Type.Literal('critical')]),
  totalTasks: Type.Integer({ minimum: 0 }),
  uptime: Type.Number(),
});

export type ModuleRegistry = Static<typeof ModuleRegistrySchema>;

// ---- 典型任務執行流程 ----
export const TaskFlowSchema = Type.Object({
  requestId: Type.String({ minLength: 1 }),
  userId: Type.String({ minLength: 1 }),
  input: Type.String({ minLength: 1 }),
  modules: Type.Array(ModuleIdSchema),
  status: Type.Union([Type.Literal('pending'), Type.Literal('processing'), Type.Literal('completed'), Type.Literal('failed')]),
  result: Type.Optional(Type.Unknown()),
  startTime: Type.String(),
  endTime: Type.Optional(Type.String()),
});

export type TaskFlow = Static<typeof TaskFlowSchema>;

// ---- AOT 編譯驗證器 ----
export const JUNAIKEY_VALIDATORS = {
  perception: TypeCompiler.Compile(PerceptionInputSchema),
  cognition: TypeCompiler.Compile(CognitionQuerySchema),
  action: TypeCompiler.Compile(ActionTaskSchema),
  emotion: TypeCompiler.Compile(EmotionAnalysisSchema),
  learning: TypeCompiler.Compile(LearningRequestSchema),
  memory_store: TypeCompiler.Compile(MemoryStoreSchema),
  memory_query: TypeCompiler.Compile(MemoryQuerySchema),
  comm: TypeCompiler.Compile(CommRequestSchema),
  coord: TypeCompiler.Compile(CoordTaskSchema),
  adapt: TypeCompiler.Compile(AdaptContextSchema),
  create: TypeCompiler.Compile(CreateRequestSchema),
  govern: TypeCompiler.Compile(GovernRequestSchema),
  evolve: TypeCompiler.Compile(EvolveRequestSchema),
  module_health: TypeCompiler.Compile(ModuleHealthSchema),
  task_flow: TypeCompiler.Compile(TaskFlowSchema),
} as const;

export function validateModuleInput(module: string, input: unknown): Result<unknown, { code: string; message: string; paths: string[] }> {
  const validator = JUNAIKEY_VALIDATORS[module as keyof typeof JUNAIKEY_VALIDATORS];
  if (!validator) {
    return err({ code: 'UNKNOWN_MODULE', message: `Unknown module: ${module}`, paths: [] });
  }
  if (validator.Check(input)) {
    return ok(Object.freeze(structuredClone(input)));
  }
  const paths = [...validator.Errors(input)].map((e) => `${e.path}: ${e.message}`);
  return err({ code: 'VALIDATION_ERROR', message: `Validation failed for ${module}`, paths });
}