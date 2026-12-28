-- =============================================================================
-- Migration: 20261227000500_membership_status_profiles.sql
-- Purpose:   Extend public.profiles with membership tier/status management
--            while preserving zero-downtime defaults and strict column protection.
-- Security:  - Only service_role / postgres / trigger owner may mutate membership
--              columns (blocked for anon/authenticated via trigger + column grants).
--            - RLS policies on public.profiles tightened to TO authenticated with
--              (SELECT auth.uid()) initplan optimization.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS membership_tier text NOT NULL DEFAULT 'free'
    CHECK (membership_tier IN ('free', 'pro', 'sovereign')),
  ADD COLUMN IF NOT EXISTS membership_status text NOT NULL DEFAULT 'active'
    CHECK (membership_status IN ('active', 'trialing', 'past_due', 'canceled', 'expired', 'suspended')),
  ADD COLUMN IF NOT EXISTS membership_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS membership_note text,
  ADD COLUMN IF NOT EXISTS membership_updated_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_profiles_membership_tier_status
  ON public.profiles (membership_tier, membership_status);

-- Protect all membership columns alongside role/email/id/created_at
CREATE OR REPLACE FUNCTION public.guard_profiles_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  -- Allow backend roles (postgres / service_role / security definer owner)
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'profiles_insert_forbidden: profile 建立僅由系統 trigger 負責'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.membership_tier IS DISTINCT FROM OLD.membership_tier
     OR NEW.membership_status IS DISTINCT FROM OLD.membership_status
     OR NEW.membership_expires_at IS DISTINCT FROM OLD.membership_expires_at
     OR NEW.membership_note IS DISTINCT FROM OLD.membership_note
     OR NEW.membership_updated_at IS DISTINCT FROM OLD.membership_updated_at THEN
    RAISE EXCEPTION 'profiles_protected_column: role/email/id/created_at/membership_* 不可由使用者修改'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END
$function$;

-- Revoke table-level SELECT from anon (no unauthenticated reads of profiles)
REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles FROM anon;

-- Ensure authenticated can only UPDATE display_name and avatar_url
REVOKE UPDATE ON TABLE public.profiles FROM authenticated;
GRANT UPDATE (display_name, avatar_url) ON TABLE public.profiles TO authenticated;

-- Refresh SELECT and UPDATE policies with TO authenticated + (SELECT auth.uid())
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.organization_members a
      JOIN public.organization_members b ON a.org_id = b.org_id
      WHERE a.user_id = (SELECT auth.uid())
        AND b.user_id = profiles.id
        AND a.status = 'active'
        AND b.status = 'active'
    )
  );

DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

COMMIT;
