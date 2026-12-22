import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { handleSyncRequest } from "./src/controllers/syncHandler.ts";
import { entityRepo } from "./src/repository/entityRepo.ts";

import { TypeCompiler } from "@sinclair/typebox/compiler";
import { Value } from "@sinclair/typebox/value";

import {
  ClientMessageSchema,
  OsStateSchema,
  StatePatchSchema,
  OsWindowSchema,
  ModuleStatusSchema,
  DesktopStateSchema,
  type ClientMessage,
  type OsState,
  type OsWindow,
  type ModuleStatus,
  type StatePatch,
} from "../packages/os-contracts/src/contracts.ts";
import {
  setHashFn,
  computeHash,
  computeMerkleRoot,
  createHLC,
  type EntityUUID,
} from "../packages/os-contracts/src/composites.ts";

// Use native node:crypto for hashing performance
import { createHash as nodeCreateHash } from "node:crypto";
setHashFn((input: string) => nodeCreateHash("sha256").update(input).digest("hex"));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT ?? 8765);

const validateClient = TypeCompiler.Compile(ClientMessageSchema);
const validateState = TypeCompiler.Compile(OsStateSchema);
const validateStatePatch = TypeCompiler.Compile(StatePatchSchema);
const validateWindow = TypeCompiler.Compile(OsWindowSchema);
const validateModule = TypeCompiler.Compile(ModuleStatusSchema);

// ---------------------------------------------------------------- module seed
const MODULE_SEED: Omit<ModuleStatus, "load" | "version" | "updatedAt" | "deletedAt" | "origin">[] = [
  { id: "perception", name: "OmniPerception", cnName: "萬能感知", emoji: "👁️", status: "active", desc: "多模態感知輸入處理", services: ["視覺識別", "語音轉文字", "感測器融合"], metrics: { tasks: 342, success: 98.2, avgTime: "89ms" } },
  { id: "cognition", name: "OmniCognition", cnName: "萬能認知", emoji: "🧠", status: "active", desc: "高階推理與決策", services: ["邏輯推理", "知識圖譜", "因果推斷"], metrics: { tasks: 289, success: 97.8, avgTime: "156ms" } },
  { id: "action", name: "OmniAction", cnName: "萬能行動", emoji: "⚡", status: "active", desc: "行動執行與工具調用", services: ["API 整合", "自動化腳本", "機器人控制"], metrics: { tasks: 521, success: 96.5, avgTime: "234ms" } },
  { id: "emotion", name: "OmniEmotion", cnName: "萬能情感", emoji: "💛", status: "warning", desc: "情緒識別與回應", services: ["情感分析", "同理心生成", "壓力檢測"], metrics: { tasks: 178, success: 94.2, avgTime: "112ms" } },
  { id: "learning", name: "OmniLearning", cnName: "萬能學習", emoji: "📚", status: "active", desc: "持續學習與優化", services: ["在線學習", "遷移學習", "元學習"], metrics: { tasks: 95, success: 99.1, avgTime: "445ms" } },
  { id: "memory", name: "OmniMemory", cnName: "萬能記憶", emoji: "💾", status: "active", desc: "分層記憶管理", services: ["Block-CRDT", "向量檢索", "情景回憶"], metrics: { tasks: 412, success: 99.7, avgTime: "67ms" } },
  { id: "comm", name: "OmniComm", cnName: "萬能溝通", emoji: "💬", status: "active", desc: "多模態溝通", services: ["對話管理", "多語言翻譯", "禮儀適應"], metrics: { tasks: 634, success: 97.9, avgTime: "178ms" } },
  { id: "coord", name: "OmniCoord", cnName: "萬能協調", emoji: "🔗", status: "error", desc: "多代理協調", services: ["任務分配", "衝突解決", "共識達成"], metrics: { tasks: 156, success: 89.3, avgTime: "312ms" } },
  { id: "adapt", name: "OmniAdapt", cnName: "萬能適應", emoji: "🔄", status: "active", desc: "動態環境適應", services: ["上下文切換", "偏好學習", "界面自適應"], metrics: { tasks: 203, success: 98.8, avgTime: "145ms" } },
  { id: "create", name: "OmniCreate", cnName: "萬能創造", emoji: "✨", status: "active", desc: "創意內容生成", services: ["文案寫作", "圖像生成", "程式碼生成"], metrics: { tasks: 267, success: 96.7, avgTime: "892ms" } },
  { id: "govern", name: "OmniGovern", cnName: "萬能治理", emoji: "⚖️", status: "active", desc: "治理與合規", services: ["倫理檢查", "審計追蹤", "風險評估"], metrics: { tasks: 134, success: 99.5, avgTime: "201ms" } },
  { id: "evolve", name: "OmniEvolve", cnName: "萬能進化", emoji: "🦋", status: "offline", desc: "自我進化機制", services: ["架構升級", "技能獲取", "生態協同"], metrics: { tasks: 0, success: 0, avgTime: "-" } },
];

function makeModules(): ModuleStatus[] {
  const now = Date.now();
  return MODULE_SEED.map((m) => ({
    ...m,
    load: m.status === "offline" ? 0 : Math.floor(20 + Math.random() * 70),
    version: 1,
    updatedAt: now,
    deletedAt: null,
    origin: "server" as const,
  }));
}

// ---------------------------------------------------------------- dashboard data (kept for index.html compat)
function generateKpi() {
  return {
    activeAgents: Math.floor(Math.random() * 10) + 20,
    successRate: (96.5 + Math.random() * 2).toFixed(1),
    responseTime: Math.floor(120 + Math.random() * 40),
    systemLoad: Math.floor(45 + Math.random() * 30),
    trustScore: (0.94 + Math.random() * 0.05).toFixed(2),
  };
}

function generateDashboardData() {
  return {
    timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
    kpi: generateKpi(),
    modules: state.modules.map((m) => ({ id: m.id, load: m.load })),
  };
}

// ---------------------------------------------------------------- shared state
let state: OsState = Value.Default(OsStateSchema, {
  desktop: Value.Default(DesktopStateSchema, {}),
  windows: [],
  runningApps: [],
  modules: makeModules(),
  nextZ: 1,
  serverTime: Date.now(),
  stateVersion: 1,
  stateUpdatedAt: Date.now(),
}) as OsState;

const clients = new Set<WebSocket>();

function broadcast(msg: object) {
  const data = JSON.stringify(msg);
  for (const c of clients) {
    if (c.readyState === WebSocket.OPEN) {
      try { c.send(data); } catch { /* ignore */ }
    }
  }
}

function sendFull(c: WebSocket) {
  state.serverTime = Date.now();
  c.send(JSON.stringify({ type: "state:full", state }));
}

function sendPatch(patch: Partial<OsState>) {
  const cleanedPatch = Value.Clean(StatePatchSchema, patch) as Partial<OsState>;
  state = { ...state, ...cleanedPatch, serverTime: Date.now(), stateVersion: state.stateVersion + 1, stateUpdatedAt: Date.now() } as OsState;
  if (!validateState.Check(state)) {
    const errs = [...validateState.Errors(state)].map((e) => `${e.path}: ${e.message}`);
    console.error("State invalid after patch:", errs.join("; "));
    return;
  }
  broadcast({ type: "state:patch", patch: { ...cleanedPatch, serverTime: state.serverTime } });
}

// ---------------------------------------------------------------- dispatch
function dispatch(c: WebSocket, raw: string) {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch {
    c.send(JSON.stringify({ type: "error", code: "BAD_JSON", message: "Invalid JSON" }));
    return;
  }
  // Clean unknown props before validation (Value combo).
  const cleaned = Value.Clean(ClientMessageSchema, parsed);
  if (!validateClient.Check(cleaned)) {
    const errs = [...validateClient.Errors(cleaned)].map((e) => `${e.path}: ${e.message}`);
    c.send(JSON.stringify({ type: "error", code: "VALIDATION", message: `Invalid message: ${errs.join("; ")}` }));
    return;
  }
  const msg = cleaned as ClientMessage;
  switch (msg.type) {
    case "hello": {
      if (msg.locale) {
        state.desktop.locale = msg.locale;
        sendPatch({ desktop: state.desktop });
      }
      if (!validateState.Check(state)) {
        const errs = [...validateState.Errors(state)].map((e) => `${e.path}: ${e.message}`);
        c.send(JSON.stringify({ type: "error", code: "STATE_INVALID", message: `State invalid: ${errs.join("; ")}` }));
        return;
      }
      const moduleHashes = state.modules.map((m) => computeHash(JSON.stringify(m)));
      const merkleRoot = computeMerkleRoot(moduleHashes);
      c.send(JSON.stringify({ type: "welcome", serverTime: Date.now(), state, kpi: generateKpi(), modules: state.modules, merkleRoot }));
      break;
    }
    case "ping": {
      c.send(JSON.stringify({ type: "pong", ts: msg.ts }));
      break;
    }
    case "app:launch": {
      if (!state.runningApps.includes(msg.appId)) state.runningApps.push(msg.appId);
      const existing = state.windows.find((w) => w.appId === msg.appId && !w.minimized);
      if (!existing) {
        const w: OsWindow = {
          id: `win-${msg.appId}-${Date.now()}`,
          appId: msg.appId,
          title: msg.appId,
          x: 80 + state.windows.length * 24,
          y: 60 + state.windows.length * 24,
          w: 480,
          h: 360,
          z: state.nextZ++,
          minimized: false,
          maximized: false,
        };
        state.windows.push(w);
      }
      sendPatch({ runningApps: state.runningApps, windows: state.windows, nextZ: state.nextZ });
      break;
    }
    case "app:close": {
      const win = state.windows.find((w) => w.id === msg.windowId);
      if (win) {
        state.windows = state.windows.filter((w) => w.id !== msg.windowId);
        const stillRunning = state.windows.some((w) => w.appId === win.appId);
        if (!stillRunning) state.runningApps = state.runningApps.filter((a) => a !== win.appId);
        sendPatch({ windows: state.windows, runningApps: state.runningApps });
      }
      break;
    }
    case "window:update": {
      const cleanedWindow = Value.Clean(OsWindowSchema, msg.window);
      if (!validateWindow.Check(cleanedWindow)) {
        const errs = [...validateWindow.Errors(cleanedWindow)].map((e) => `${e.path}: ${e.message}`);
        c.send(JSON.stringify({ type: "error", code: "VALIDATION", message: `Invalid window: ${errs.join("; ")}` }));
        break;
      }
      const idx = state.windows.findIndex((w) => w.id === cleanedWindow.id);
      if (idx >= 0) {
        state.windows[idx] = cleanedWindow as OsWindow;
        sendPatch({ windows: state.windows });
      }
      break;
    }
    case "window:focus": {
      const win = state.windows.find((w) => w.id === msg.windowId);
      if (win) {
        win.z = state.nextZ++;
        sendPatch({ windows: state.windows, nextZ: state.nextZ });
      }
      break;
    }
    case "window:minimize": {
      const win = state.windows.find((w) => w.id === msg.windowId);
      if (win) { win.minimized = true; sendPatch({ windows: state.windows }); }
      break;
    }
    case "window:maximize": {
      const win = state.windows.find((w) => w.id === msg.windowId);
      if (win) { win.maximized = !win.maximized; sendPatch({ windows: state.windows }); }
      break;
    }
    case "settings:set": {
      if (msg.key === "theme" && (msg.value === "light" || msg.value === "dark")) {
        state.desktop.theme = msg.value as "light" | "dark";
      } else if (msg.key === "locale" && (msg.value === "zh-TW" || msg.value === "en")) {
        state.desktop.locale = msg.value as "zh-TW" | "en";
      } else if (msg.key === "wallpaper" && typeof msg.value === "string") {
        state.desktop.wallpaper = msg.value;
      }
      sendPatch({ desktop: state.desktop });
      break;
    }
    case "module:action": {
      const m = state.modules.find((x) => x.id === msg.moduleId);
      if (m) {
        m.load = Math.round(Math.max(0, Math.min(100, m.load + (Math.random() - 0.5) * 6)));
        m.version += 1;
        m.updatedAt = Date.now();
        m.origin = "server";
        sendPatch({ modules: state.modules });
      }
      break;
    }
  }
}

// ---------------------------------------------------------------- http server
const server = createServer(async (req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, runtime: "node", env: process.env.NODE_ENV ?? "development" }));
    return;
  }
  if (req.url === "/api/v1/sync/commit" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", async () => {
      let parsed: unknown;
      try { parsed = JSON.parse(body || "{}"); } catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, code: "BAD_JSON", message: "Invalid JSON" }));
        return;
      }
      const httpRes = await handleSyncRequest(parsed);
      res.writeHead(httpRes.status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(httpRes.body));
    });
    return;
  }
  if (req.url === "/api/state") {
    state.serverTime = Date.now();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(state));
    return;
  }
  if (req.url === "/api/modules") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(state.modules));
    return;
  }
  if (req.url === "/api/dashboard") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(generateDashboardData()));
    return;
  }
  if (req.url === "/api/sync" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", async () => {
      let parsed: unknown;
      try { parsed = JSON.parse(body || "{}"); } catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, code: "BAD_JSON", message: "Invalid JSON" }));
        return;
      }
      const httpRes = await handleSyncRequest(parsed);
      res.writeHead(httpRes.status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(httpRes.body));
    });
    return;
  }
  if (req.url?.startsWith("/api/v1/sync/pull") && req.method === "GET") {
    const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);
    const sinceParam = url.searchParams.get("since") ?? "0";
    const since = Number(sinceParam);
    if (!Number.isFinite(since) || since < 0) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, code: "VALIDATION_FAILED", message: "Invalid since timestamp" }));
      return;
    }
    const result = await entityRepo.findSince(since);
    if (result.isErr()) {
      const errMsg = result.error.type === "DB_ERROR" ? result.error.message : "Unexpected pull error";
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, code: "DB_ERROR", message: errMsg }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, serverTimestamp: Date.now(), data: result.value }));
    return;
  }

  const rawPath = (req.url ?? "/").split("?")[0] ?? "/";
  let urlPath = rawPath === "/" ? "/frontend/index.html" : rawPath;
  const filePath = path.join(ROOT, urlPath);
  if (!existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }
  const ext = path.extname(filePath);
  const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".ts": "text/plain; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".md": "text/markdown; charset=utf-8",
  } as const satisfies Record<string, string>;
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { "Content-Type": (contentTypes as Record<string, string>)[ext] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(500);
    res.end("Server Error");
  }
});

// ---------------------------------------------------------------- websocket (ws library)
const wss = new WebSocketServer({ server });
wss.on("connection", (socket) => {
  clients.add(socket);
  state.serverTime = Date.now();
  const moduleHashes = state.modules.map((m) => computeHash(JSON.stringify(m)));
  const merkleRoot = computeMerkleRoot(moduleHashes);
  socket.send(JSON.stringify({ type: "welcome", serverTime: state.serverTime, state, kpi: generateKpi(), modules: state.modules, merkleRoot }));

  socket.on("message", (data) => {
    dispatch(socket, typeof data === "string" ? data : data.toString());
  });

  socket.on("close", () => {
    clients.delete(socket);
  });

  socket.on("error", () => {
    clients.delete(socket);
  });
});

// ---------------------------------------------------------------- periodic sync
setInterval(() => {
  for (const m of state.modules) {
    if (m.status !== "offline") {
      m.load = Math.round(Math.max(0, Math.min(100, m.load + (Math.random() - 0.5) * 8)));
    }
  }
  state.serverTime = Date.now();
  state.stateVersion += 1;
  state.stateUpdatedAt = state.serverTime;
  const moduleHashes = state.modules.map((m) => computeHash(JSON.stringify(m)));
  const merkleRoot = computeMerkleRoot(moduleHashes);
  broadcast({ type: "state:patch", patch: { modules: state.modules, serverTime: state.serverTime, stateVersion: state.stateVersion, stateUpdatedAt: state.stateUpdatedAt }, kpi: generateKpi(), modules: state.modules, merkleRoot });
}, 5000);

server.listen(PORT, "0.0.0.0", () => {
  console.log("\n╔═══════════════════════════════════════════════════╗");
  console.log("║     🖥️  junaikeyOS Backend 已啟動！               ║");
  console.log("╠═══════════════════════════════════════════════════╣");
  console.log(`║  📡 HTTP:    http://0.0.0.0:${PORT}`);
  console.log(`║  🔌 WS:      ws://0.0.0.0:${PORT}`);
  console.log(`║  🖥️  OS UI:  http://0.0.0.0:${PORT}/frontend/os.html`);
  console.log("╚═══════════════════════════════════════════════════╝\n");
});