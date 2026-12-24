-- ============================================================
-- omniesggo_master 單表多實體：完整 Migration
-- ============================================================

-- 1. 建立 omniesggo_master 單表
CREATE TABLE IF NOT EXISTS public.omniesggo_master (
  id          TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  origin      JSONB NOT NULL,
  timestamp   BIGINT NOT NULL,
  meta        JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_omniesggo_master_entity_type
  ON public.omniesggo_master (entity_type);

-- 1b. v2 八大實體約束與舊資料正規化
ALTER TABLE public.omniesggo_master
  DROP CONSTRAINT IF EXISTS chk_omniesggo_master_entity_type_v2;

ALTER TABLE public.omniesggo_master
  ADD CONSTRAINT chk_omniesggo_master_entity_type_v2
  CHECK (
    entity_type IN (
      'quest_dispatch',
      'economy_pulse',
      'citadel_layout',
      'omnicard_tcg',
      'karma_truth_log',
      'second_brain',
      'rune_gennie_signal',
      'entropy_evolution'
    )
  );

COMMENT ON TABLE public.omniesggo_master IS
  'JunAiKey v2 單表多實體：quest_dispatch, economy_pulse, citadel_layout, omnicard_tcg, karma_truth_log, second_brain, rune_gennie_signal, entropy_evolution';

-- 2. 啟用 RLS（啟用後預設拒絕所有未授權請求）
ALTER TABLE public.omniesggo_master ENABLE ROW LEVEL SECURITY;

-- 3. 允許已驗證使用者（authenticated）讀取單表多實體
-- 若前端尚未接 Supabase Auth、需要公開唯讀，可將 authenticated 改為 anon
CREATE POLICY "Allow authenticated read on omniesggo_master"
  ON public.omniesggo_master
  FOR SELECT
  TO authenticated
  USING (true);

-- 4. 限制寫入／更新／刪除僅允許 service_role（即 Cloudflare Worker）
-- 確保所有寫入都必須先經過 Worker 的 TypeBox AOT 驗證與 Object.freeze
CREATE POLICY "Allow service_role full access on omniesggo_master"
  ON public.omniesggo_master
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 5. 啟用 omniesggo_master 的 Realtime 廣播（供前端監聽 INSERT / UPDATE / DELETE）
ALTER PUBLICATION supabase_realtime ADD TABLE public.omniesggo_master;

-- 6. 啟用 pgvector 擴充，為單表增加語意向量欄位（供 AI / ESG 檢索）
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE public.omniesggo_master
  ADD COLUMN IF NOT EXISTS embedding vector(768);

-- 建立 IVFFlat 近似最近鄰索引（資料量較大時效能較佳）
CREATE INDEX IF NOT EXISTS idx_omniesggo_master_embedding
  ON public.omniesggo_master
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- 語意相似度搜尋 RPC 函式
CREATE OR REPLACE FUNCTION public.match_omniesggo_entities(
  query_embedding vector(768),
  match_threshold float DEFAULT 0.75,
  match_count int DEFAULT 5,
  filter_entity_type text DEFAULT NULL
)
RETURNS TABLE (
  id text,
  entity_type text,
  meta jsonb,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    m.id,
    m.entity_type,
    m.meta,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM public.omniesggo_master m
  WHERE m.embedding IS NOT NULL
    AND (filter_entity_type IS NULL OR m.entity_type = filter_entity_type)
    AND 1 - (m.embedding <=> query_embedding) >= match_threshold
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- 7. 建立物件儲存 Bucket（存放 ESG 憑證 PDF、空間縮圖、TCG 卡圖）
INSERT INTO storage.buckets (id, name, public)
VALUES ('omniesggo-assets', 'omniesggo-assets', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS：僅已登入使用者可讀取，寫入交由 Worker (service_role) 或授權路徑
CREATE POLICY "Allow authenticated read on omniesggo-assets"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'omniesggo-assets');

-- 8. 原子衝突檢查 upsert（避免 read-then-write 競態）
CREATE OR REPLACE FUNCTION public.upsert_omniesggo_if_newer(
  p_id text,
  p_entity_type text,
  p_origin jsonb,
  p_timestamp bigint,
  p_meta jsonb
) RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_old bigint;
BEGIN
  SELECT timestamp INTO v_old
  FROM public.omniesggo_master
  WHERE id = p_id
  FOR UPDATE;

  IF FOUND AND v_old > p_timestamp THEN
    RETURN 'CONFLICT';
  END IF;

  INSERT INTO public.omniesggo_master (id, entity_type, origin, timestamp, meta, updated_at)
  VALUES (p_id, p_entity_type, p_origin, p_timestamp, p_meta, now())
  ON CONFLICT (id) DO UPDATE SET
    entity_type = EXCLUDED.entity_type,
    origin = EXCLUDED.origin,
    timestamp = EXCLUDED.timestamp,
    meta = EXCLUDED.meta,
    updated_at = now()
  WHERE omniesggo_master.timestamp <= EXCLUDED.timestamp;

  IF NOT FOUND THEN
    RETURN 'CONFLICT';
  END IF;

  RETURN 'OK';
END;
$$;

-- ============================================================
-- 9. 世界觀主題設定表與收藏目錄表（開放式世界觀）
-- ============================================================
CREATE TABLE IF NOT EXISTS public.world_themes (
  theme_id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  core_tension VARCHAR(100),
  terminology_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  companion_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  color_tokens JSONB NOT NULL DEFAULT '{}'::jsonb
);

ALTER TABLE public.world_themes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read on world_themes"
  ON public.world_themes
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow service_role full access on world_themes"
  ON public.world_themes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.collections_catalog (
  item_id VARCHAR(60) PRIMARY KEY,
  theme_id VARCHAR(50) REFERENCES public.world_themes(theme_id),
  category VARCHAR(20) NOT NULL,
  name VARCHAR(100) NOT NULL,
  rarity VARCHAR(10) NOT NULL,
  metadata_json JSONB
);

ALTER TABLE public.collections_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read on collections_catalog"
  ON public.collections_catalog
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow service_role full access on collections_catalog"
  ON public.collections_catalog
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 預設世界觀種子（詳細卡牌資料請匯入 schemas/collections_catalog.seed.json）
INSERT INTO public.world_themes (theme_id, name, core_tension, terminology_json, companion_config, color_tokens)
VALUES ('omni_origin_default', '萬能元鑰・始源', '送達 vs 封緘', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb)
ON CONFLICT (theme_id) DO NOTHING;
