-- UNIFREIRE AI SOCIAL PUBLISHER — Migration 0001
-- Multi-Tenant PostgreSQL + pgvector + Row Level Security (RLS)
-- 100% Open-Source (PostgreSQL License)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Helper function: current tenant context set per transaction via SET LOCAL app.organization_id
CREATE OR REPLACE FUNCTION app_current_organization_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.organization_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

-- Example RLS enforcement template applied across every tenant-scoped table
-- (In production, run after drizzle-kit push / migrate)
DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'organization_members',
    'brands',
    'social_accounts',
    'social_connections',
    'oauth_credentials',
    'knowledge_sources',
    'knowledge_documents',
    'knowledge_facts',
    'campaigns',
    'content_ideas',
    'media_assets',
    'content_items',
    'content_versions',
    'approval_policies',
    'approval_events',
    'publishing_jobs',
    'publishing_attempts',
    'external_publications',
    'analytics_snapshots',
    'automation_rules',
    'audit_logs',
    'subscriptions',
    'usage_records'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = tbl) THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl);
      EXECUTE format(
        'CREATE POLICY tenant_isolation_policy ON %I USING (organization_id = app_current_organization_id()) WITH CHECK (organization_id = app_current_organization_id());',
        tbl
      );
    END IF;
  END LOOP;
END $$;

-- Vector column & hybrid search index for UNIFREIRE Brand Knowledge Engine
-- ALTER TABLE knowledge_facts ADD COLUMN IF NOT EXISTS embedding vector(768);
-- CREATE INDEX IF NOT EXISTS knowledge_facts_embedding_hnsw_idx
--   ON knowledge_facts USING hnsw (embedding vector_cosine_ops);
