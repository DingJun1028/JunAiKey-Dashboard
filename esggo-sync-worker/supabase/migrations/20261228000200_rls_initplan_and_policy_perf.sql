-- =============================================================================
-- APPLIED Migration (prod version 20261228013245): 20261228000200_rls_initplan_and_policy_perf.sql
-- 狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，version: 20261228013245）。
-- Purpose:   Resolve Supabase Performance Advisor WARN lints:
--            1. auth_rls_initplan (70 policies): wrap auth.uid() in (SELECT auth.uid())
--            2. multiple_permissive_policies (12 findings on organization_members):
--               split FOR ALL org_members_write into INSERT/UPDATE/DELETE and merge
--               self-delete into a single DELETE policy.
-- Safety:    Preserves exact access semantics (public SELECT retained where
--            visibility = 'public' or rpg_community_posts_read).
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

-- ---- 1. organization_members: split FOR ALL to eliminate 12 multiple_permissive_policies ----
DROP POLICY IF EXISTS org_members_select ON public.organization_members;
DROP POLICY IF EXISTS org_members_self_delete ON public.organization_members;
DROP POLICY IF EXISTS org_members_write ON public.organization_members;
DROP POLICY IF EXISTS org_members_insert ON public.organization_members;
DROP POLICY IF EXISTS org_members_update ON public.organization_members;
DROP POLICY IF EXISTS org_members_delete ON public.organization_members;

CREATE POLICY org_members_select ON public.organization_members
  FOR SELECT TO authenticated
  USING ((user_id = (SELECT auth.uid())) OR is_org_member(org_id));

CREATE POLICY org_members_insert ON public.organization_members
  FOR INSERT TO authenticated
  WITH CHECK (is_org_admin(org_id));

CREATE POLICY org_members_update ON public.organization_members
  FOR UPDATE TO authenticated
  USING (is_org_admin(org_id))
  WITH CHECK (is_org_admin(org_id));

CREATE POLICY org_members_delete ON public.organization_members
  FOR DELETE TO authenticated
  USING (((user_id = (SELECT auth.uid())) AND (role <> 'owner'::text)) OR is_org_admin(org_id));

-- ---- 2. Core public tables: wrap auth.uid() in (SELECT auth.uid()) ----
DROP POLICY IF EXISTS "omnimemory_delete_own" ON public."OmniMemory";
CREATE POLICY "omnimemory_delete_own" ON public."OmniMemory" FOR DELETE TO authenticated USING (("userId" = ((SELECT auth.uid()))::text));
DROP POLICY IF EXISTS "omnimemory_insert_own" ON public."OmniMemory";
CREATE POLICY "omnimemory_insert_own" ON public."OmniMemory" FOR INSERT TO authenticated WITH CHECK (("userId" = ((SELECT auth.uid()))::text));
DROP POLICY IF EXISTS "omnimemory_select_own" ON public."OmniMemory";
CREATE POLICY "omnimemory_select_own" ON public."OmniMemory" FOR SELECT TO authenticated USING (("userId" = ((SELECT auth.uid()))::text));
DROP POLICY IF EXISTS "omnimemory_update_own" ON public."OmniMemory";
CREATE POLICY "omnimemory_update_own" ON public."OmniMemory" FOR UPDATE TO authenticated USING (("userId" = ((SELECT auth.uid()))::text)) WITH CHECK (("userId" = ((SELECT auth.uid()))::text));
DROP POLICY IF EXISTS "content_library_delete" ON public.content_library;
CREATE POLICY "content_library_delete" ON public.content_library FOR DELETE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "content_library_insert" ON public.content_library;
CREATE POLICY "content_library_insert" ON public.content_library FOR INSERT TO authenticated WITH CHECK (((owner_id = (SELECT auth.uid())) AND ((org_id IS NULL) OR is_org_member(org_id))));
DROP POLICY IF EXISTS "content_library_select" ON public.content_library;
CREATE POLICY "content_library_select" ON public.content_library FOR SELECT USING (((visibility = 'public'::text) OR (owner_id = (SELECT auth.uid())) OR ((visibility = 'org'::text) AND is_org_member(org_id))));
DROP POLICY IF EXISTS "content_library_update" ON public.content_library;
CREATE POLICY "content_library_update" ON public.content_library FOR UPDATE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id))) WITH CHECK (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "owner_delete_document_chunks" ON public.document_chunks;
CREATE POLICY "owner_delete_document_chunks" ON public.document_chunks FOR DELETE TO authenticated USING ((owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "owner_insert_document_chunks" ON public.document_chunks;
CREATE POLICY "owner_insert_document_chunks" ON public.document_chunks FOR INSERT TO authenticated WITH CHECK ((owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "owner_select_document_chunks" ON public.document_chunks;
CREATE POLICY "owner_select_document_chunks" ON public.document_chunks FOR SELECT TO authenticated USING ((owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "owner_update_document_chunks" ON public.document_chunks;
CREATE POLICY "owner_update_document_chunks" ON public.document_chunks FOR UPDATE TO authenticated USING ((owner_id = (SELECT auth.uid()))) WITH CHECK ((owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "evidence_insert" ON public.evidence_log;
CREATE POLICY "evidence_insert" ON public.evidence_log FOR INSERT TO authenticated WITH CHECK (((actor_id = (SELECT auth.uid())) AND (owner_id = (SELECT auth.uid()))));
DROP POLICY IF EXISTS "evidence_select" ON public.evidence_log;
CREATE POLICY "evidence_select" ON public.evidence_log FOR SELECT TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_member(org_id)));
DROP POLICY IF EXISTS "note_attachments_delete" ON public.note_attachments;
CREATE POLICY "note_attachments_delete" ON public.note_attachments FOR DELETE TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "note_attachments_insert" ON public.note_attachments;
CREATE POLICY "note_attachments_insert" ON public.note_attachments FOR INSERT TO authenticated WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "note_attachments_select" ON public.note_attachments;
CREATE POLICY "note_attachments_select" ON public.note_attachments FOR SELECT TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "notes_delete" ON public.notes;
CREATE POLICY "notes_delete" ON public.notes FOR DELETE TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "notes_insert" ON public.notes;
CREATE POLICY "notes_insert" ON public.notes FOR INSERT TO authenticated WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "notes_select" ON public.notes;
CREATE POLICY "notes_select" ON public.notes FOR SELECT TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "notes_update" ON public.notes;
CREATE POLICY "notes_update" ON public.notes FOR UPDATE TO authenticated USING (((SELECT auth.uid()) = user_id)) WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_brain_delete_own" ON public.omni_brain_fragments;
CREATE POLICY "omni_brain_delete_own" ON public.omni_brain_fragments FOR DELETE TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_brain_insert_own" ON public.omni_brain_fragments;
CREATE POLICY "omni_brain_insert_own" ON public.omni_brain_fragments FOR INSERT TO authenticated WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_brain_select_own" ON public.omni_brain_fragments;
CREATE POLICY "omni_brain_select_own" ON public.omni_brain_fragments FOR SELECT TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_brain_update_own" ON public.omni_brain_fragments;
CREATE POLICY "omni_brain_update_own" ON public.omni_brain_fragments FOR UPDATE TO authenticated USING (((SELECT auth.uid()) = user_id)) WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_snapshots_delete_own" ON public.omni_citadel_snapshots;
CREATE POLICY "omni_snapshots_delete_own" ON public.omni_citadel_snapshots FOR DELETE TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_snapshots_insert_own" ON public.omni_citadel_snapshots;
CREATE POLICY "omni_snapshots_insert_own" ON public.omni_citadel_snapshots FOR INSERT TO authenticated WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_snapshots_select_own" ON public.omni_citadel_snapshots;
CREATE POLICY "omni_snapshots_select_own" ON public.omni_citadel_snapshots FOR SELECT TO authenticated USING (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "omni_snapshots_update_own" ON public.omni_citadel_snapshots;
CREATE POLICY "omni_snapshots_update_own" ON public.omni_citadel_snapshots FOR UPDATE TO authenticated USING (((SELECT auth.uid()) = user_id)) WITH CHECK (((SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "org_invites_admin" ON public.organization_invites;
CREATE POLICY "org_invites_admin" ON public.organization_invites FOR ALL TO authenticated USING (is_org_admin(org_id)) WITH CHECK ((is_org_admin(org_id) AND (created_by = (SELECT auth.uid()))));
DROP POLICY IF EXISTS "organizations_insert" ON public.organizations;
CREATE POLICY "organizations_insert" ON public.organizations FOR INSERT TO authenticated WITH CHECK ((owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "organizations_select" ON public.organizations;
CREATE POLICY "organizations_select" ON public.organizations FOR SELECT TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_member(id)));
DROP POLICY IF EXISTS "organizations_update" ON public.organizations;
CREATE POLICY "organizations_update" ON public.organizations FOR UPDATE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(id))) WITH CHECK (((owner_id = (SELECT auth.uid())) OR is_org_admin(id)));
DROP POLICY IF EXISTS "reports_delete" ON public.reports;
CREATE POLICY "reports_delete" ON public.reports FOR DELETE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "reports_insert" ON public.reports;
CREATE POLICY "reports_insert" ON public.reports FOR INSERT TO authenticated WITH CHECK (((owner_id = (SELECT auth.uid())) AND ((org_id IS NULL) OR is_org_member(org_id))));
DROP POLICY IF EXISTS "reports_select" ON public.reports;
CREATE POLICY "reports_select" ON public.reports FOR SELECT USING (((visibility = 'public'::text) OR (owner_id = (SELECT auth.uid())) OR ((visibility = 'org'::text) AND is_org_member(org_id))));
DROP POLICY IF EXISTS "reports_update" ON public.reports;
CREATE POLICY "reports_update" ON public.reports FOR UPDATE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id))) WITH CHECK (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "trust_ledger_delete" ON public.trust_ledger;
CREATE POLICY "trust_ledger_delete" ON public.trust_ledger FOR DELETE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "trust_ledger_insert" ON public.trust_ledger;
CREATE POLICY "trust_ledger_insert" ON public.trust_ledger FOR INSERT TO authenticated WITH CHECK (((owner_id = (SELECT auth.uid())) AND ((org_id IS NULL) OR is_org_member(org_id))));
DROP POLICY IF EXISTS "trust_ledger_select" ON public.trust_ledger;
CREATE POLICY "trust_ledger_select" ON public.trust_ledger FOR SELECT USING (((visibility = 'public'::text) OR (owner_id = (SELECT auth.uid())) OR ((visibility = 'org'::text) AND is_org_member(org_id))));
DROP POLICY IF EXISTS "trust_ledger_update" ON public.trust_ledger;
CREATE POLICY "trust_ledger_update" ON public.trust_ledger FOR UPDATE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id))) WITH CHECK (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "user_documents_delete" ON public.user_documents;
CREATE POLICY "user_documents_delete" ON public.user_documents FOR DELETE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));
DROP POLICY IF EXISTS "user_documents_insert" ON public.user_documents;
CREATE POLICY "user_documents_insert" ON public.user_documents FOR INSERT TO authenticated WITH CHECK (((owner_id = (SELECT auth.uid())) AND ((org_id IS NULL) OR is_org_member(org_id))));
DROP POLICY IF EXISTS "user_documents_select" ON public.user_documents;
CREATE POLICY "user_documents_select" ON public.user_documents FOR SELECT USING (((visibility = 'public'::text) OR (owner_id = (SELECT auth.uid())) OR ((visibility = 'org'::text) AND is_org_member(org_id))));
DROP POLICY IF EXISTS "user_documents_update" ON public.user_documents;
CREATE POLICY "user_documents_update" ON public.user_documents FOR UPDATE TO authenticated USING (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id))) WITH CHECK (((owner_id = (SELECT auth.uid())) OR is_org_admin(org_id)));

-- ---- 3. RPG tables: TO authenticated + ((SELECT auth.uid()) = user_id) ----
DROP POLICY IF EXISTS "rpg_achievements_own" ON public.rpg_achievements;
CREATE POLICY "rpg_achievements_own" ON public.rpg_achievements FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_badges_own" ON public.rpg_badges;
CREATE POLICY "rpg_badges_own" ON public.rpg_badges FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_buildings_own" ON public.rpg_buildings;
CREATE POLICY "rpg_buildings_own" ON public.rpg_buildings FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_cards_own" ON public.rpg_cards;
CREATE POLICY "rpg_cards_own" ON public.rpg_cards FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_characters_own" ON public.rpg_characters;
CREATE POLICY "rpg_characters_own" ON public.rpg_characters FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_commitments_own" ON public.rpg_commitments;
CREATE POLICY "rpg_commitments_own" ON public.rpg_commitments FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_daily_checkins_own" ON public.rpg_daily_checkins;
CREATE POLICY "rpg_daily_checkins_own" ON public.rpg_daily_checkins FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_diary_own" ON public.rpg_diary;
CREATE POLICY "rpg_diary_own" ON public.rpg_diary FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_fragments_own" ON public.rpg_fragments;
CREATE POLICY "rpg_fragments_own" ON public.rpg_fragments FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_habit_logs_own" ON public.rpg_habit_logs;
CREATE POLICY "rpg_habit_logs_own" ON public.rpg_habit_logs FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_habits_own" ON public.rpg_habits;
CREATE POLICY "rpg_habits_own" ON public.rpg_habits FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_items_own" ON public.rpg_items;
CREATE POLICY "rpg_items_own" ON public.rpg_items FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_memories_own" ON public.rpg_memories;
CREATE POLICY "rpg_memories_own" ON public.rpg_memories FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_milestones_own" ON public.rpg_milestones;
CREATE POLICY "rpg_milestones_own" ON public.rpg_milestones FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_skills_own" ON public.rpg_skills;
CREATE POLICY "rpg_skills_own" ON public.rpg_skills FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_sprite_insights_own" ON public.rpg_sprite_insights;
CREATE POLICY "rpg_sprite_insights_own" ON public.rpg_sprite_insights FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_tasks_own" ON public.rpg_tasks;
CREATE POLICY "rpg_tasks_own" ON public.rpg_tasks FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_titles_own" ON public.rpg_titles;
CREATE POLICY "rpg_titles_own" ON public.rpg_titles FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_worldviews_own" ON public.rpg_worldviews;
CREATE POLICY "rpg_worldviews_own" ON public.rpg_worldviews FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "rpg_xp_events_own" ON public.rpg_xp_events;
CREATE POLICY "rpg_xp_events_own" ON public.rpg_xp_events FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS rpg_community_posts_delete_own ON public.rpg_community_posts;
CREATE POLICY rpg_community_posts_delete_own ON public.rpg_community_posts FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS rpg_community_posts_own ON public.rpg_community_posts;
CREATE POLICY rpg_community_posts_own ON public.rpg_community_posts FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);

COMMIT;
