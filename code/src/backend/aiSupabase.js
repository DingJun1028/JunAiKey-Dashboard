// AI 轉接器：介面對齊舊 lib/ai.js 的 ai.run/ai.stream。
// 模型金鑰永不進前端——經自主 Supabase Edge Function（預設 ai-run）呼叫，
// 金鑰存 Supabase secrets（見 supabase/functions/ai-run/index.ts 與遷移文件）。
// Edge Function 未部署時明確拋錯，不假裝成功。
import { getSupabase } from './supabaseClient.js';
import { ensureUser } from './authSupabase.js';
import { backendConfig } from './config.js';
import { loadSettings, aiTonePrompt } from '../settings.js';

const FUNCTION_ERRORS = {
  AUTH_REQUIRED: '請先登入。',
  ORIGIN_NOT_ALLOWED: '目前網域不在後端允許清單中。',
};

async function invokeFunction(name, body, label) {
  await ensureUser();
  const { data, error } = await getSupabase().functions.invoke(name, { body });
  if (error) {
    // 非 2xx 回應的錯誤說明在 Response 主體（例如 413 超過上限、401 需登入）。
    let detail = '';
    try {
      const payload = await error.context?.json?.();
      if (typeof payload?.error === 'string') detail = FUNCTION_ERRORS[payload.error] || payload.error;
    } catch { /* 無 JSON 內容時改用一般錯誤訊息 */ }
    if (detail) throw new Error(`${label} 失敗：${detail}`);
    throw new Error(
      `${label} 失敗：Edge Function「${name}」未部署或回傳錯誤（${error.message}）。` +
      '請依 docs/SUPABASE-MIGRATION.md 部署並設定 secrets。',
    );
  }
  if (data?.error) throw new Error(`${label} 失敗：${FUNCTION_ERRORS[data.error] || data.error}`);
  return data;
}

export const ai = {
  /** @returns {Promise<{text:string, images?:string[], json?:any}>} */
  run: async (prompt, options = {}) => {
    const { skipTone, ...forwardOptions } = options || {};
    let finalPrompt = prompt;
    // 寫作風格（設定 → AI 寫作風格）套用到所有文字生成；JSON 結構輸出與 OCR 抽取不快加，避免破壞格式。
    if (!skipTone && !forwardOptions.json && typeof prompt === 'string' && prompt.trim()) {
      try {
        const settings = await loadSettings();
        const tone = aiTonePrompt(settings?.aiTone);
        if (tone) finalPrompt = `${prompt}\n\n（回覆風格：${tone}）`;
      } catch (e) { /* 讀取設定失敗時使用原提示詞 */ }
    }
    const data = await invokeFunction(backendConfig.aiFunction, { prompt: finalPrompt, options: forwardOptions }, 'ai.run');
    // 相容多種回應形狀，避免因欄位名稱不同而取不到文字
    const raw = data?.text ?? data?.content ?? data?.output ?? data?.result
      ?? data?.data?.text ?? data?.choices?.[0]?.message?.content ?? '';
    const text = typeof raw === 'string' ? raw : (raw != null ? String(raw) : '');
    return { ...(data || {}), text };
  },

  async stream(prompt, options = {}) {
    const data = await ai.run(prompt, options || {});
    const text = typeof data?.text === 'string' ? data.text : '';
    return new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(text));
        controller.close();
      },
    });
  },
};

/** 文件渲染（PDF/DOCX）：經 Edge Function docs-render，回傳 base64 轉為 Blob 供下載。 */
function base64ToBlob(base64, mime) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime || 'application/octet-stream' });
}

async function renderDoc(format, spec, options = {}) {
  const data = await invokeFunction(
    backendConfig.docsFunction,
    { format, spec, filename: options.filename },
    `docs.${format}`,
  );
  if (typeof data?.base64 !== 'string') {
    throw new Error(`docs.${format} 失敗：Edge Function「${backendConfig.docsFunction}」未回傳文件內容。`);
  }
  return base64ToBlob(data.base64, data.mime);
}

export const docs = {
  pdf: (spec, options = {}) => renderDoc('pdf', spec, options),
  docx: (spec, options = {}) => renderDoc('docx', spec, options),
  // 尚未支援的格式：明確報錯，不假裝成功（見 docs-render Edge Function）。
  pptx: () => { throw new Error('docs.pptx 尚未支援（docs-render 僅提供 PDF 與 DOCX）。'); },
  xlsx: () => { throw new Error('docs.xlsx 尚未支援（docs-render 僅提供 PDF 與 DOCX）。'); },
};

/** 下載轉接器：接受 signed URL / {url} / Blob，瀏覽器直接觸發下載（無 Whacka file-token）。 */
export const download = {
  async saveFile(file, filename = 'download') {
    const url = typeof file === 'string' ? file
      : file?.url || (file instanceof Blob ? URL.createObjectURL(file) : null);
    if (!url) throw new Error('download.saveFile 需要 { url }、URL 字串或 Blob。');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (file instanceof Blob) setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true };
  },
};
