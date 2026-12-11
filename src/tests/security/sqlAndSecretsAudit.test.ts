import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function walkFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'tests') continue;
      walkFiles(full, acc);
    } else if (/\.(ts|tsx|js|html)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Auditoria Estática de Banco de Dados (RLS), Segredos e Código Frontend', () => {
  it('garante ENABLE + FORCE ROW LEVEL SECURITY em 100% das tabelas criadas', () => {
    const tablesSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/0002_core_tables.sql'),
      'utf-8',
    );
    const rlsSql =
      fs.readFileSync(path.join(ROOT, 'supabase/migrations/0004_rls_policies.sql'), 'utf-8') +
      '\n' +
      fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/0007_plantel_parentage_and_reservations.sql'),
        'utf-8',
      );

    const createdTables = [
      ...tablesSql.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z0-9_]+)/gi),
      ...rlsSql.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z0-9_]+)/gi),
    ].map((m) => m[1]);
    expect(createdTables.length).toBeGreaterThanOrEqual(13);

    for (const table of createdTables) {
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(rlsSql).toContain(`ALTER TABLE public.${table} FORCE ROW LEVEL SECURITY;`);
    }
  });

  it('garante que visitantes anônimos (anon) não possuem INSERT, UPDATE ou DELETE em nenhuma tabela', () => {
    const rlsSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/0004_rls_policies.sql'),
      'utf-8',
    );
    expect(rlsSql).toContain('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;');
    expect(rlsSql).not.toMatch(/GRANT\s+(?:ALL|INSERT|UPDATE|DELETE)[^;]*\bTO\s+anon\b/i);
  });

  it('garante proteção de imutabilidade de audit_logs e imposição de MFA AAL2 no PostgreSQL', () => {
    const fnSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/0003_functions_and_triggers.sql'),
      'utf-8',
    );
    expect(fnSql).toContain('BEFORE UPDATE OR DELETE ON public.audit_logs');
    expect(fnSql).toContain("auth.jwt() ->> 'aal', 'aal1') = 'aal2'");
  });

  it('garante que cadastro público está desativado em supabase/config.toml', () => {
    const configToml = fs.readFileSync(path.join(ROOT, 'supabase/config.toml'), 'utf-8');
    expect(configToml).toMatch(/enable_signup\s*=\s*false/);
  });

  it('garante que NENHUM segredo privado, service_role key ou sink perigoso existe no frontend', () => {
    const frontendFiles = [
      ...walkFiles(path.join(ROOT, 'src')),
      path.join(ROOT, 'index.html'),
      path.join(ROOT, '.env.example'),
    ];

    for (const file of frontendFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      // Não deve referenciar service_role key em código executável do frontend
      if (!file.endsWith('.env.example')) {
        expect(content, `Segredo service_role encontrado em ${file}`).not.toMatch(/SERVICE_ROLE_KEY/i);
        expect(content, `dangerouslySetInnerHTML encontrado em ${file}`).not.toContain(
          'dangerouslySetInnerHTML',
        );
        expect(content, `eval() encontrado em ${file}`).not.toMatch(/\beval\s*\(/);
      }
      // Não deve conter tokens JWT reais hardcoded (eyJhbGciOi...)
      expect(content, `Possível JWT hardcoded em ${file}`).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/);
    }
  });
});
