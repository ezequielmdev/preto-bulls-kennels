-- =============================================================================
-- Migration 0006: Preserve immutable audit_logs when an auth.users record is deleted
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================
-- audit_logs é imutável (trigger bloqueia UPDATE/DELETE). Remover a FK com
-- ON DELETE SET NULL permite excluir contas obsoletas em auth.users mantendo
-- o histórico original (actor_id/actor_email) intacto e sem tentar UPDATE.
-- =============================================================================

ALTER TABLE public.audit_logs
  DROP CONSTRAINT IF EXISTS audit_logs_actor_id_fkey;
