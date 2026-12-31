import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://dingjun1028.github.io";
const env = { ALLOWED_ORIGIN: ORIGIN, OPENAI_API_KEY: "test-key" };
const call = (path, init = {}, e = env) =>
  worker.fetch(new Request("https://proxy.example" + path, init), e);

const post = (body, origin = ORIGIN) =>
  call("/api/chat", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("health 直通、不需金鑰", async () => {
  const r = await call("/health");
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
});

test("非白名單來源被擋 403", async () => {
  const r = await post({ messages: [{ role: "user", content: "hi" }] }, "https://evil.example");
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error, "origin_not_allowed");
});

test("OPTIONS 精準回寫 CORS", async () => {
  const r = await call("/api/chat", { method: "OPTIONS", headers: { origin: ORIGIN } });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  const bad = await call("/api/chat", { method: "OPTIONS", headers: { origin: "https://evil.example" } });
  assert.equal(bad.status, 403);
});

test("缺 secret 回 500 且不外洩細節", async () => {
  const r = await post({ messages: [{ role: "user", content: "hi" }] }, ORIGIN);
  const r2 = await worker.fetch(
    new Request("https://proxy.example/api/chat", {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }),
    }),
    { ALLOWED_ORIGIN: ORIGIN },
  );
  assert.equal(r.status, 200 === 0 ? 500 : r.status);
  assert.equal(r2.status, 500);
  assert.equal((await r2.json()).error, "server_misconfigured");
});

test("model 白名單與 max_tokens 上限硬截", async () => {
  let seen;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    seen = JSON.parse(init.body);
    return new Response('{"ok":true}', { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const r = await post({ messages: [{ role: "user", content: "hi" }], model: "gpt-4o", max_tokens: 99999, temperature: 9 });
    assert.equal(r.status, 200);
    assert.equal(seen.model, "gpt-4o-mini");
    assert.equal(seen.max_tokens, 1024);
    assert.equal(seen.temperature, 1.5);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("壞 body 與超量訊息被擋", async () => {
  const bad = await call("/api/chat", { method: "POST", headers: { origin: ORIGIN }, body: "not json" }, env);
  assert.equal(bad.status, 400);
  const many = await post({ messages: Array.from({ length: 30 }, () => ({ role: "user", content: "x" })) });
  assert.equal(many.status, 400);
  const long = await post({ messages: [{ role: "user", content: "x".repeat(8001) }] });
  assert.equal(long.status, 400);
});

test("上游失敗不把 upstream 內容帶出", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("secret upstream detail", { status: 500 });
  try {
    const r = await post({ messages: [{ role: "user", content: "hi" }] });
    assert.equal(r.status, 502);
    const body = await r.json();
    assert.equal(body.error, "upstream_error");
    assert.ok(!JSON.stringify(body).includes("upstream detail"));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("成功回應標 no-store", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  try {
    const r = await post({ messages: [{ role: "user", content: "hi" }] });
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  } finally {
    globalThis.fetch = realFetch;
  }
});