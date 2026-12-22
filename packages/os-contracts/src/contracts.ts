import { Type, type Static } from "@sinclair/typebox";

// Re-export advanced composites
export * from "./composites.ts";

// ---------------------------------------------------------------- primitives
export const LocaleSchema = Type.Union([Type.Literal("zh-TW"), Type.Literal("en")], { default: "zh-TW" });
export type Locale = Static<typeof LocaleSchema>;

export const ThemeSchema = Type.Union([Type.Literal("light"), Type.Literal("dark")], { default: "light" });
export type Theme = Static<typeof ThemeSchema>;

export const ModuleStatusKindSchema = Type.Union([
  Type.Literal("active"),
  Type.Literal("warning"),
  Type.Literal("error"),
  Type.Literal("offline"),
]);
export type ModuleStatusKind = Static<typeof ModuleStatusKindSchema>;

// ---------------------------------------------------------------- module
export const ModuleMetricsSchema = Type.Object(
  {
    tasks: Type.Integer({ minimum: 0 }),
    success: Type.Number({ minimum: 0, maximum: 100 }),
    avgTime: Type.String(),
  },
  { additionalProperties: true },
);
export type ModuleMetrics = Static<typeof ModuleMetricsSchema>;

export const ModuleStatusSchema = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    cnName: Type.String(),
    emoji: Type.String(),
    status: ModuleStatusKindSchema,
    load: Type.Integer({ minimum: 0, maximum: 100 }),
    desc: Type.String(),
    services: Type.Array(Type.String()),
    metrics: ModuleMetricsSchema,
    // Sync metadata (version control + soft delete + origin)
    version: Type.Integer({ minimum: 1, default: 1 }),
    updatedAt: Type.Integer({ default: 0 }),
    deletedAt: Type.Union([Type.Integer(), Type.Null()], { default: null }),
    origin: Type.Union([Type.Literal("client"), Type.Literal("server")], { default: "server" }),
  },
  { additionalProperties: true },
);
export type ModuleStatus = Static<typeof ModuleStatusSchema>;

// ---------------------------------------------------------------- window
export const OsWindowSchema = Type.Object(
  {
    id: Type.String(),
    appId: Type.String(),
    title: Type.String(),
    x: Type.Number(),
    y: Type.Number(),
    w: Type.Number({ minimum: 120 }),
    h: Type.Number({ minimum: 80 }),
    z: Type.Integer({ minimum: 0 }),
    minimized: Type.Boolean(),
    maximized: Type.Boolean(),
  },
  { additionalProperties: false },
);
export type OsWindow = Static<typeof OsWindowSchema>;

// ---------------------------------------------------------------- desktop state
export const DesktopStateSchema = Type.Object(
  {
    wallpaper: Type.String({ default: "default" }),
    theme: ThemeSchema,
    locale: LocaleSchema,
  },
  { additionalProperties: false, default: { wallpaper: "default", theme: "light", locale: "zh-TW" } },
);
export type DesktopState = Static<typeof DesktopStateSchema>;

export const OsStateSchema = Type.Object(
  {
    desktop: DesktopStateSchema,
    windows: Type.Array(OsWindowSchema),
    runningApps: Type.Array(Type.String()),
    modules: Type.Array(ModuleStatusSchema),
    nextZ: Type.Integer({ minimum: 0 }),
    serverTime: Type.Number(),
    // Sync metadata for full-state versioning
    stateVersion: Type.Integer({ minimum: 1, default: 1 }),
    stateUpdatedAt: Type.Integer({ default: 0 }),
  },
  { additionalProperties: false },
);
export type OsState = Static<typeof OsStateSchema>;

// ---------------------------------------------------------------- client -> server messages
export const ClientHelloSchema = Type.Object(
  { type: Type.Literal("hello"), clientId: Type.Optional(Type.String()), locale: Type.Optional(LocaleSchema) },
  { additionalProperties: false },
);
export const ClientPingSchema = Type.Object(
  { type: Type.Literal("ping"), ts: Type.Number() },
  { additionalProperties: false },
);
export const ClientAppLaunchSchema = Type.Object(
  { type: Type.Literal("app:launch"), appId: Type.String() },
  { additionalProperties: false },
);
export const ClientAppCloseSchema = Type.Object(
  { type: Type.Literal("app:close"), windowId: Type.String() },
  { additionalProperties: false },
);
export const ClientWindowUpdateSchema = Type.Object(
  { type: Type.Literal("window:update"), window: OsWindowSchema },
  { additionalProperties: false },
);
export const ClientWindowFocusSchema = Type.Object(
  { type: Type.Literal("window:focus"), windowId: Type.String() },
  { additionalProperties: false },
);
export const ClientWindowMinimizeSchema = Type.Object(
  { type: Type.Literal("window:minimize"), windowId: Type.String() },
  { additionalProperties: false },
);
export const ClientWindowMaximizeSchema = Type.Object(
  { type: Type.Literal("window:maximize"), windowId: Type.String() },
  { additionalProperties: false },
);
export const ClientSettingsSetSchema = Type.Object(
  {
    type: Type.Literal("settings:set"),
    key: Type.String(),
    value: Type.Union([Type.String(), Type.Number(), Type.Boolean()]),
  },
  { additionalProperties: false },
);
export const ClientModuleActionSchema = Type.Object(
  { type: Type.Literal("module:action"), moduleId: Type.String(), action: Type.String() },
  { additionalProperties: false },
);

export const ClientMessageSchema = Type.Union([
  ClientHelloSchema,
  ClientPingSchema,
  ClientAppLaunchSchema,
  ClientAppCloseSchema,
  ClientWindowUpdateSchema,
  ClientWindowFocusSchema,
  ClientWindowMinimizeSchema,
  ClientWindowMaximizeSchema,
  ClientSettingsSetSchema,
  ClientModuleActionSchema,
]);
export type ClientMessage = Static<typeof ClientMessageSchema>;

// ---------------------------------------------------------------- server -> client messages
export const ServerWelcomeSchema = Type.Object(
  { type: Type.Literal("welcome"), serverTime: Type.Number(), state: OsStateSchema },
  { additionalProperties: false },
);
export const ServerStateFullSchema = Type.Object(
  { type: Type.Literal("state:full"), state: OsStateSchema },
  { additionalProperties: false },
);
export const ServerStatePatchSchema = Type.Object(
  { type: Type.Literal("state:patch"), patch: Type.Partial(OsStateSchema) },
  { additionalProperties: false },
);
export const ServerPongSchema = Type.Object(
  { type: Type.Literal("pong"), ts: Type.Number() },
  { additionalProperties: false },
);
export const ServerErrorSchema = Type.Object(
  { type: Type.Literal("error"), code: Type.Optional(Type.String()), message: Type.String() },
  { additionalProperties: false },
);

export const ServerMessageSchema = Type.Union([
  ServerWelcomeSchema,
  ServerStateFullSchema,
  ServerStatePatchSchema,
  ServerPongSchema,
  ServerErrorSchema,
]);
export type ServerMessage = Static<typeof ServerMessageSchema>;

// ---------------------------------------------------------------- Patch schema (used by backend sync)
export const StatePatchSchema = Type.Partial(OsStateSchema);
export type StatePatch = Static<typeof StatePatchSchema>;

// ---------------------------------------------------------------- KPI (kept for dashboard compat)
export const KpiSchema = Type.Object(
  {
    activeAgents: Type.Integer({ minimum: 0 }),
    successRate: Type.Number(),
    responseTime: Type.Integer({ minimum: 0 }),
    systemLoad: Type.Integer({ minimum: 0, maximum: 100 }),
    trustScore: Type.Number(),
  },
  { additionalProperties: true },
);
export type Kpi = Static<typeof KpiSchema>;