-- =============================================================================
-- Migration 0001: Extensions and Domain Types
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Administrative RBAC roles
DO $$ BEGIN
  CREATE TYPE public.admin_role AS ENUM ('super_admin', 'admin', 'editor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Animal classification
DO $$ BEGIN
  CREATE TYPE public.animal_category AS ENUM ('filhote', 'adulto');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.animal_sex AS ENUM ('macho', 'femea');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.animal_availability AS ENUM (
    'disponivel',
    'reservado',
    'vendido',
    'indisponivel'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Litter lifecycle
DO $$ BEGIN
  CREATE TYPE public.litter_status AS ENUM (
    'planejada',
    'em_andamento',
    'disponivel',
    'encerrada'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Gallery categories
DO $$ BEGIN
  CREATE TYPE public.gallery_category AS ENUM (
    'filhotes',
    'adultos',
    'matrizes',
    'padreadores',
    'ninhadas',
    'estrutura',
    'eventos'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- LGPD Data Subject Request (DSR) types & statuses (Lei nº 13.709/2018, Art. 18)
DO $$ BEGIN
  CREATE TYPE public.lgpd_request_type AS ENUM (
    'confirmacao_tratamento',
    'acesso_dados',
    'correcao_dados',
    'anonimizacao_bloqueio_eliminacao',
    'eliminacao_consentimento',
    'informacao_compartilhamento',
    'revogacao_consentimento',
    'outro'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.lgpd_request_status AS ENUM (
    'pendente',
    'em_analise',
    'atendida',
    'recusada'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Security monitoring severities
DO $$ BEGIN
  CREATE TYPE public.security_severity AS ENUM ('info', 'warning', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
