import { Type, type Static } from '@sinclair/typebox';
import { EntityTypeSchema } from '../../domain/registry';

export const GennieThinkRequestSchema = Type.Object({
  prompt: Type.String({ minLength: 1, maxLength: 4000 }),
  valence: Type.Number({ minimum: -1, maximum: 1 }),
  pendingTaskCount: Type.Integer({ minimum: 0 }),
  staleInboxCount: Type.Integer({ minimum: 0 }),
});
export type GennieThinkRequest = Static<typeof GennieThinkRequestSchema>;

/** @deprecated Use GennieThinkRequestSchema */
export const SpriteThinkRequestSchema = GennieThinkRequestSchema;
/** @deprecated Use GennieThinkRequest */
export type SpriteThinkRequest = GennieThinkRequest;

export const ErrorLogReportSchema = Type.Object({
  level: Type.Union([Type.Literal('error'), Type.Literal('warn')]),
  source: Type.String({ minLength: 1, maxLength: 64 }),
  message: Type.String({ minLength: 1, maxLength: 500 }),
  stack: Type.Optional(Type.String({ maxLength: 1200 })),
  url: Type.Optional(Type.String({ maxLength: 300 })),
  timestamp: Type.Optional(Type.Number({ minimum: 0 })),
});
export type ErrorLogReport = Static<typeof ErrorLogReportSchema>;

export const EntropyAlchemyRequestSchema = Type.Object({
  staleCount: Type.Optional(Type.Integer({ minimum: 0, maximum: 1000 })),
  action: Type.Optional(Type.Union([Type.Literal('transmute_dust'), Type.Literal('split_micro')])),
});
export type EntropyAlchemyRequest = Static<typeof EntropyAlchemyRequestSchema>;

export const AgentDispatchRequestSchema = Type.Object({
  missionTitle: Type.String({ minLength: 1, maxLength: 200 }),
  targetAgent: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
});
export type AgentDispatchRequest = Static<typeof AgentDispatchRequestSchema>;

export const GennieHealthResponseSchema = Type.Object({
  ok: Type.Boolean(),
  aiAvailable: Type.Boolean(),
  model: Type.String(),
  timestamp: Type.Optional(Type.Number()),
});
export type GennieHealthResponse = Static<typeof GennieHealthResponseSchema>;

export const SemanticSearchRequestSchema = Type.Object({
  query: Type.String({ minLength: 1, maxLength: 2000 }),
  entityType: Type.Optional(EntityTypeSchema),
  threshold: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
  count: Type.Optional(Type.Integer({ minimum: 1, maximum: 50 })),
});
export type SemanticSearchRequest = Static<typeof SemanticSearchRequestSchema>;
