import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

function inferStarSeal(text: string): "STR" | "VIT" | "INT" | "WIS" | "LUK" {
  const s = text.toLowerCase();
  if (/(運動|健身|跑步|重訓|睡眠|健康|拉筋|飲食|walk|run|gym|sleep)/.test(s)) return "VIT";
  if (/(攻堅|推進|專案|部署|修復|交付|bug|deploy|ship|build|code|工程)/.test(s)) return "STR";
  if (/(冥想|復盤|日誌|反思|情緒|感謝|儀式|策略|規劃|review|journal|plan)/.test(s)) return "WIS";
  if (/(靈感|創意|抽卡|探索|交流|社群|分享|idea|social|luck|嘗試)/.test(s)) return "LUK";
  return "INT";
}

function buildDigest(rawText: string, explicitTitle?: string) {
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();
  const lines = cleaned.split("\n").map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] ?? "萬能智庫片段";
  const title = (explicitTitle?.trim() || firstLine.replace(/^#+\s*/, "").slice(0, 48));
  const summaryLines = lines.slice(0, 3).map((l) => l.slice(0, 96));
  const summary = summaryLines.join(" / ").slice(0, 220);

  const tagSet = new Set<string>(["OmniNote", "雲端智庫"]);
  const keywordMap: Array<[RegExp, string]> = [
    [/(supabase|postgres|rls|realtime|storage|edge)/i, "Supabase"],
    [/(ai|llm|agent|gpt|gemini|模型|精靈)/i, "AI智慧"],
    [/(rpg|卡牌|星盤|神域|荷米斯|任務|番茄)/i, "OmniRPG"],
    [/(設計|ui|ux|icon|排版|視覺)/i, "UIUX"],
    [/(策略|架構|系統|規格|計畫|路線)/i, "架構策略"],
    [/(健康|睡眠|運動|習慣|復盤|日誌)/i, "身心節奏"],
  ];
  for (const [re, tag] of keywordMap) {
    if (re.test(cleaned)) tagSet.add(tag);
  }
  const starSeal = inferStarSeal(cleaned);
  tagSet.add(`印記:${starSeal}`);

  return {
    title,
    summary,
    omniTags: Array.from(tagSet).slice(0, 6),
    starSeal,
    actionQuest: `將「${title.slice(0, 22)}」轉化為一項 15 分鐘微行動並簽收`,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/omni-cloud-hub/, "") || "/";

  // 公開健康檢查端點（供前端與異界符文一鍵 Ping）
  if (req.method === "GET" && (path === "/" || path === "/health")) {
    return jsonRes({
      ok: true,
      service: "omni-cloud-hub",
      tier: "supabase-free-tier",
      runtime: "deno-edge",
      features: [
        "auth",
        "postgres-rls",
        "realtime-presence",
        "storage-vault",
        "edge-functions",
        "fts-pgvector",
        "pg-cron",
      ],
      timestamp: new Date().toISOString(),
    });
  }

  // 其餘端點強制驗證呼叫者 Supabase JWT
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonRes({ ok: false, error: "UNAUTHORIZED", message: "請先登入 Supabase 雲端帳號" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) {
    return jsonRes({ ok: false, error: "INVALID_TOKEN", message: "登入憑證無效或已過期" }, 401);
  }
  const user = userData.user;

  if (req.method === "POST" && path === "/ai-digest") {
    const body = await req.json().catch(() => ({})) as {
      rawText?: string;
      title?: string;
      sourceUrl?: string;
      saveToBrain?: boolean;
      localNoteId?: string;
    };
    const rawText = (body.rawText ?? "").trim();
    if (!rawText) {
      return jsonRes({ ok: false, error: "EMPTY_INPUT", message: "請輸入要編撰的筆記內容" }, 400);
    }
    const digest = buildDigest(rawText, body.title);
    let savedId: string | null = null;
    let saved = false;
    let saveError: string | undefined;

    if (body.saveToBrain) {
      const localId = body.localNoteId || `edge-${Date.now()}`;
      const { data: upserted, error: upsertErr } = await userClient
        .from("omni_brain_fragments")
        .upsert(
          {
            user_id: user.id,
            local_note_id: localId,
            title: digest.title,
            content: rawText.slice(0, 8000),
            tags: digest.omniTags,
            source_url: body.sourceUrl ?? null,
            star_seal: digest.starSeal,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,local_note_id" }
        )
        .select("id")
        .single();
      if (upsertErr) {
        saveError = upsertErr.message;
        console.warn(JSON.stringify({ level: "warn", event: "omni_cloud_hub_save_error", message: upsertErr.message }));
      } else if (upserted?.id) {
        savedId = upserted.id;
        saved = true;
      }
    }

    return jsonRes({
      ok: true,
      digest,
      savedId,
      saved,
      ...(saveError ? { saveError } : {}),
      userId: user.id,
    });
  }

  if (req.method === "POST" && path === "/weekly-report") {
    const [
      { data: snap, error: snapErr },
      { data: notes, error: notesErr },
      { count: masterCount, error: countErr },
    ] = await Promise.all([
      userClient
        .from("omni_citadel_snapshots")
        .select("hero_level, total_xp, completed_quests, star_nodes_unlocked, device_label, updated_at")
        .eq("user_id", user.id)
        .maybeSingle(),
      userClient
        .from("omni_brain_fragments")
        .select("title, tags, star_seal, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(8),
      userClient
        .from("omniesggo_master")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
    ]);

    const warnings: string[] = [];
    for (const [scope, err] of [
      ["omni_citadel_snapshots", snapErr],
      ["omni_brain_fragments", notesErr],
      ["omniesggo_master", countErr],
    ] as const) {
      if (err) {
        warnings.push(`${scope}: ${err.message}`);
        console.warn(JSON.stringify({ level: "warn", event: "omni_cloud_hub_query_error", scope, message: err.message }));
      }
    }

    const dateStr = new Date().toISOString().slice(0, 10);
    const noteLines = (notes ?? []).map(
      (n: { title: string; star_seal?: string; tags?: string[] }) =>
        `- [${n.star_seal ?? "INT"}] **${n.title}** (${(n.tags ?? []).slice(0, 3).join(", ")})`
    );

    const markdown = [
      `# 聖典定版裁決・JunAiKey × DingJun 雲端週報 (${dateStr})`,
      ``,
      `> 由 Supabase Edge Function \`omni-cloud-hub\`（免費層）即時彙整`,
      ``,
      `## 英雄進度總覽`,
      `- **英雄等級**：Lv.${snap?.hero_level ?? 1}（累積 **${snap?.total_xp ?? 0} XP**）`,
      `- **累計簽收特急件**：${snap?.completed_quests ?? 0} 件`,
      `- **星盤解鎖節點**：${snap?.star_nodes_unlocked ?? 0} 個`,
      `- **工作台同步紀錄**：${masterCount ?? 0} 筆`,
      `- **最近同步裝置**：${snap?.device_label ?? "web"}（${snap?.updated_at ? new Date(snap.updated_at).toLocaleString("zh-TW") : "尚未同步"}）`,
      ``,
      `## 萬能智庫最新片段 (${noteLines.length} 則)`,
      ...(noteLines.length > 0 ? noteLines : ["- 尚無雲端知識片段，請先於萬能智庫按下雲端同步。"]),
      ``,
      `---`,
      `_Generated by OmniCitadel × Supabase Free Tier Edge Engine_`,
    ].join("\n");

    return jsonRes({
      ok: true,
      date: dateStr,
      markdown,
      ...(warnings.length > 0 ? { warnings } : {}),
      stats: {
        heroLevel: snap?.hero_level ?? 1,
        totalXp: snap?.total_xp ?? 0,
        completedQuests: snap?.completed_quests ?? 0,
        starNodesUnlocked: snap?.star_nodes_unlocked ?? 0,
        brainFragments: noteLines.length,
        masterRecords: masterCount ?? 0,
      },
    });
  }

  return jsonRes({ ok: false, error: "NOT_FOUND", path }, 404);
});
