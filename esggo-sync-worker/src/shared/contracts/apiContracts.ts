import { Type, type Static } from '@sinclair/typebox';

export const SpriteThinkRequestSchema = Type.Object({
  prompt: Type.String({ minLength: 1, maxLength: 4000 }),
  valence: Type.Number({ minimum: -1, maximum: 1 }),
  pendingTaskCount: Type.Integer({ minimum: 0 }),
  staleInboxCount: Type.Integer({ minimum: 0 }),
});
export type SpriteThinkRequest = Static<typeof SpriteThinkRequestSchema>;

export const ErrorLogReportSchema = Type.Object({
  level: Type.Union([Type.Literal('error'), Type.Literal('warn')]),
  source: Type.String({ minLength: 1, maxLength: 64 }),
  message: Type.String({ minLength: 1, maxLength: 500 }),
  stack: Type.Optional(Type.String({ maxLength: 1200 })),
  url: Type.Optional(Type.String({ maxLength: 300 })),
  timestamp: Type.Optional(Type.Number()),
});
export type ErrorLogReport = Static<typeof ErrorLogReportSchema>;

export const GennieHealthResponseSchema = Type.Object({
  ok: Type.Boolean(),
  aiBound: Type.Boolean(),
  model: Type.String(),
  region: Type.Optional(Type.String()),
});
export type GennieHealthResponse = Static<typeof GennieHealthResponseSchema>;
