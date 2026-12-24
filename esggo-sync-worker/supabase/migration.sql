-- ============================================================
-- omniesggo_master 單表多實體：完整 Idempotent Migration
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

-- 複合索引：覆蓋 entity_type 過濾 + timestamp / updated_at 排序查詢
CREATE INDEX IF NOT EXISTS idx_omniesggo_master_entity_type
  ON public.omniesggo_master (entity_type);

CREATE INDEX IF NOT EXISTS idx_omniesggo_master_entity_type_timestamp
  ON public.omniesggo_master (entity_type, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_omniesggo_master_entity_type_updated_at
  ON public.omniesggo_master (entity_type, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_omniesggo_master_updated_at
  ON public.omniesggo_master (updated_at DESC);

-- JSONB GIN 索引（jsonb_path_ops 體積更小，加速 meta @> 查詢）
CREATE INDEX IF NOT EXISTS idx_omniesggo_master_meta_gin
  ON public.omniesggo_master
  USING gin (meta jsonb_path_ops);

-- 1b. v2 八大實體約束（Idempotent，避免重複 DROP/ADD 鎖表與全表掃描）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_omniesggo_master_entity_type_v2'
      AND conrelid = 'public.omniesggo_master'::regclass
  ) THEN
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
  END IF;
END $$;

COMMENT ON TABLE public.omniesggo_master IS
  'JunAiKey v2 單表多實體：quest_dispatch, economy_pulse, citadel_layout, omnicard_tcg, karma_truth_log, second_brain, rune_gennie_signal, entropy_evolution';

-- 1c. 自動維護 updated_at 之 Trigger（固定 search_path = ''）
CREATE OR REPLACE FUNCTION public.set_omniesggo_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_omniesggo_master_updated_at ON public.omniesggo_master;
CREATE TRIGGER trg_omniesggo_master_updated_at
  BEFORE UPDATE ON public.omniesggo_master
  FOR EACH ROW
  EXECUTE FUNCTION public.set_omniesggo_updated_at();

-- 2. 啟用 RLS（啟用後預設拒絕所有未授權請求）
ALTER TABLE public.omniesggo_master ENABLE ROW LEVEL SECURITY;

-- 3. 允許已驗證使用者（authenticated）讀取單表多實體
DROP POLICY IF EXISTS "Allow authenticated read on omniesggo_master" ON public.omniesggo_master;
CREATE POLICY "Allow authenticated read on omniesggo_master"
  ON public.omniesggo_master
  FOR SELECT
  TO authenticated
  USING (true);

-- 4. 限制寫入／更新／刪除僅允許 service_role（即 Cloudflare Worker）
-- 確保所有寫入都必須先經過 Worker 的 TypeBox AOT 驗證與 Object.freeze
DROP POLICY IF EXISTS "Allow service_role full access on omniesggo_master" ON public.omniesggo_master;
CREATE POLICY "Allow service_role full access on omniesggo_master"
  ON public.omniesggo_master
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 5. 啟用 omniesggo_master 的 Realtime 廣播（Idempotent）
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'omniesggo_master'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.omniesggo_master;
  END IF;
END $$;

-- 6. 啟用 pgvector 擴充，為單表增加語意向量欄位（供 AI / ESG 檢索）
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE public.omniesggo_master
  ADD COLUMN IF NOT EXISTS embedding vector(768);

-- 建立 IVFFlat 近似最近鄰索引（資料量較大時效能較佳）
CREATE INDEX IF NOT EXISTS idx_omniesggo_master_embedding
  ON public.omniesggo_master
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- 語意相似度搜尋 RPC 函式（限制 search_path 避免劫持，保留 public/extensions 以解析 vector <=>）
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
LANGUAGE sql
STABLE
SET search_path = public, extensions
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

REVOKE ALL ON FUNCTION public.match_omniesggo_entities(vector, float, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.match_omniesggo_entities(vector, float, int, text) TO authenticated, service_role;

-- 7. 建立物件儲存 Bucket（存放 ESG 憑證 PDF、空間縮圖、TCG 卡圖）
INSERT INTO storage.buckets (id, name, public)
VALUES ('omniesggo-assets', 'omniesggo-assets', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS：僅已登入使用者可讀取，寫入交由 Worker (service_role) 或授權路徑
DROP POLICY IF EXISTS "Allow authenticated read on omniesggo-assets" ON storage.objects;
CREATE POLICY "Allow authenticated read on omniesggo-assets"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'omniesggo-assets');

-- 8. 原子衝突檢查 upsert（單一原子 INSERT ... ON CONFLICT，縮短鎖定時間並固定 search_path = ''）
CREATE OR REPLACE FUNCTION public.upsert_omniesggo_if_newer(
  p_id text,
  p_entity_type text,
  p_origin jsonb,
  p_timestamp bigint,
  p_meta jsonb
) RETURNS text
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.omniesggo_master (id, entity_type, origin, timestamp, meta, updated_at)
  VALUES (p_id, p_entity_type, p_origin, p_timestamp, p_meta, pg_catalog.now())
  ON CONFLICT (id) DO UPDATE SET
    entity_type = EXCLUDED.entity_type,
    origin = EXCLUDED.origin,
    timestamp = EXCLUDED.timestamp,
    meta = EXCLUDED.meta,
    updated_at = pg_catalog.now()
  WHERE public.omniesggo_master.timestamp <= EXCLUDED.timestamp;

  IF NOT FOUND THEN
    RETURN 'CONFLICT';
  END IF;

  RETURN 'OK';
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_omniesggo_if_newer(text, text, jsonb, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_omniesggo_if_newer(text, text, jsonb, bigint, jsonb) TO service_role;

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

DROP POLICY IF EXISTS "Allow authenticated read on world_themes" ON public.world_themes;
CREATE POLICY "Allow authenticated read on world_themes"
  ON public.world_themes
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow service_role full access on world_themes" ON public.world_themes;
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

-- 外鍵索引：加速 theme_id 過濾查詢與關聯刪除
CREATE INDEX IF NOT EXISTS idx_collections_catalog_theme_id
  ON public.collections_catalog (theme_id);

ALTER TABLE public.collections_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read on collections_catalog" ON public.collections_catalog;
CREATE POLICY "Allow authenticated read on collections_catalog"
  ON public.collections_catalog
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow service_role full access on collections_catalog" ON public.collections_catalog;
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

-- ============================================================
-- 8. OmniGennie 欄位平滑對齊（若存在 rpg_characters / rpg_sprite_insights）
-- ============================================================
DO $$
BEGIN
  IF to_regclass('public.rpg_characters') IS NOT NULL THEN
    ALTER TABLE public.rpg_characters
      ADD COLUMN IF NOT EXISTS gennie_xp bigint NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS gennie_level integer NOT NULL DEFAULT 1;

    UPDATE public.rpg_characters
    SET
      gennie_xp = COALESCE(sprite_xp, 0),
      gennie_level = COALESCE(sprite_level, 1)
    WHERE gennie_xp <> COALESCE(sprite_xp, 0)
       OR gennie_level <> COALESCE(sprite_level, 1);

    CREATE OR REPLACE FUNCTION public.sync_rpg_character_gennie_columns()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = ''
    AS $fn$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        IF NEW.gennie_xp IS NULL OR NEW.gennie_xp = 0 THEN
          NEW.gennie_xp := COALESCE(NEW.sprite_xp, 0);
        ELSE
          NEW.sprite_xp := NEW.gennie_xp;
        END IF;
        IF NEW.gennie_level IS NULL OR NEW.gennie_level = 1 THEN
          NEW.gennie_level := COALESCE(NEW.sprite_level, 1);
        ELSE
          NEW.sprite_level := NEW.gennie_level;
        END IF;
      ELSE
        IF NEW.gennie_xp IS DISTINCT FROM OLD.gennie_xp THEN
          NEW.sprite_xp := NEW.gennie_xp;
        ELSIF NEW.sprite_xp IS DISTINCT FROM OLD.sprite_xp THEN
          NEW.gennie_xp := NEW.sprite_xp;
        END IF;
        IF NEW.gennie_level IS DISTINCT FROM OLD.gennie_level THEN
          NEW.sprite_level := NEW.gennie_level;
        ELSIF NEW.sprite_level IS DISTINCT FROM OLD.sprite_level THEN
          NEW.gennie_level := NEW.sprite_level;
        END IF;
      END IF;
      RETURN NEW;
    END;
    $fn$;

    DROP TRIGGER IF EXISTS trg_sync_rpg_character_gennie_columns ON public.rpg_characters;
    CREATE TRIGGER trg_sync_rpg_character_gennie_columns
      BEFORE INSERT OR UPDATE ON public.rpg_characters
      FOR EACH ROW
      EXECUTE FUNCTION public.sync_rpg_character_gennie_columns();
  END IF;

  IF to_regclass('public.rpg_sprite_insights') IS NOT NULL THEN
    CREATE OR REPLACE VIEW public.rpg_gennie_insights
      WITH (security_invoker = true) AS
    SELECT id, user_id, insight, created_at
    FROM public.rpg_sprite_insights;

    GRANT SELECT, INSERT ON public.rpg_gennie_insights TO authenticated, service_role;
  END IF;
END
$$;
