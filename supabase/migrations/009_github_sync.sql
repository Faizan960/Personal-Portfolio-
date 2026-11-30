-- =============================================================================
-- Migration: 009_github_sync.sql
-- Description: Add GitHub repository synchronization columns to projects table
--              and ensure service_role / admin upsert permissions.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Add GitHub sync tracking columns to public.projects
-- -----------------------------------------------------------------------------
ALTER TABLE public.projects
    ADD COLUMN IF NOT EXISTS github_repo_id BIGINT UNIQUE,
    ADD COLUMN IF NOT EXISTS github_synced_at TIMESTAMPTZ NULL;

-- -----------------------------------------------------------------------------
-- 2. Ensure service_role and authenticated admin permissions for sync upserts
--    without altering public read access (Public read published projects).
-- -----------------------------------------------------------------------------
GRANT ALL ON public.projects TO service_role;
GRANT ALL ON public.technologies TO service_role;
GRANT ALL ON public.project_technologies TO service_role;

DROP POLICY IF EXISTS "Admin manage projects" ON public.projects;
CREATE POLICY "Admin manage projects"
    ON public.projects FOR ALL
    TO authenticated
    USING (private.is_portfolio_admin())
    WITH CHECK (private.is_portfolio_admin());
