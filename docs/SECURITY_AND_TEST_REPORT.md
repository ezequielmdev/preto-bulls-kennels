# Relatório de Testes e Auditoria de Segurança — PRETO BULLS KENNELS

Data da execução local: **10/12/2026**
Ambiente avaliado: **Desenvolvimento local (sem instância Supabase remota conectada)**

> **Compromisso de transparência:** Este relatório separa rigorosamente os testes **efetivamente executados e aprovados** neste ambiente das validações que **dependem de ambiente de homologação/produção conectado** (Supabase + GitHub Pages + domínio próprio/Cloudflare) e que **não foram executadas aqui**.

---

## 1. Testes e Análises Efetivamente Executados (APROVADOS)

| Verificação | Comando Executado | Resultado Real |
| --- | --- | --- |
| Tipagem estrita TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASSOU** (0 erros) |
| Análise estática e regras de segurança | `npm run lint` (`eslint .`) | **PASSOU** (0 erros, 0 alertas; regras `no-eval`, `no-implied-eval`, `no-new-func`, `no-script-url`, `no-explicit-any` ativas) |
| Auditoria de vulnerabilidades em dependências | `npm audit` | **PASSOU** (`found 0 vulnerabilities` — 0 críticas, 0 altas, 0 moderadas; `zod`, `vitest` e `vite` atualizados durante a auditoria) |
| Testes funcionais de domínio | `npm run test` (`src/tests/functional/domain.test.ts`) | **PASSOU** (5/5 testes: cálculo automático de idade, formatação PT-BR/BRL, URLs WhatsApp `(51) 98186-7645`, preferências LGPD sem opt-in prévio, validação Zod de formulários e bloqueio de depoimentos sem consentimento) |
| Testes de interface e rotas protegidas | `npm run test` (`src/tests/functional/ui.test.tsx`) | **PASSOU** (4/4 testes: renderização da Home com marca/subtítulo/localização/CTAs, banner LGPD sem caixas pré-marcadas, Política de Privacidade sem CNPJ/dados inventados, bloqueio de visitante não autenticado em `/admin`) |
| Testes de segurança de aplicação (OWASP) | `npm run test` (`src/tests/security/security.test.ts`) | **PASSOU** (5/5 testes: bloqueio de URLs `javascript:`/`data:`/`http:`, prevenção de Open Redirect, prevenção de Path Traversal em slugs e caminhos de Storage, validação real de magic bytes rejeitando HTML/SVG/EXE disfarçados e MIME divergente, sanitização de mensagens de erro) |
| Auditoria estática de SQL, RLS e Segredos | `npm run test` (`src/tests/security/sqlAndSecretsAudit.test.ts`) | **PASSOU** (5/5 testes: `ENABLE` + `FORCE ROW LEVEL SECURITY` em 100% das tabelas de `0002_core_tables.sql`, zero `INSERT/UPDATE/DELETE` para `anon`, trigger de imutabilidade em `audit_logs`, imposição de `aal2` no PostgreSQL, `enable_signup = false`, ausência de `SERVICE_ROLE_KEY`, JWTs hardcoded, `dangerouslySetInnerHTML` e `eval` no frontend) |
| Build de produção otimizado (code-splitting) | `npm run build` (`tsc -b && vite build`) | **PASSOU** (build limpo em 6.21s, sem source maps em produção, rotas `/admin/*` separadas por lazy loading) |

---

## 2. Pendências Obrigatórias de Homologação (NÃO EXECUTADAS SEM SUPABASE / HOSPEDAGEM REAL)

Os testes abaixo **não puderam ser executados** porque exigem um projeto Supabase ativo com as migrações aplicadas, Edge Functions implantadas e publicação no GitHub Pages / Cloudflare. Devem ser executados em homologação antes da entrada em produção:

1. **Testes end-to-end contra PostgreSQL/RLS real:**
   - Tentar `INSERT`, `UPDATE` e `DELETE` em `animals`, `litters`, `testimonials`, `gallery_items`, `public_site_settings`, `admin_profiles`, `contact_messages`, `lgpd_requests`, `audit_logs` usando a chave `anon` (todos devem retornar erro RLS `42501`).
   - Confirmar que um usuário autenticado apenas com `aal1` (sem verificar MFA) tem escrita administrativa negada pelo banco quando `mfa_enforced = true`.
   - Confirmar que um `editor` não consegue excluir animais nem chamar `admin-users`.
   - Tentar `UPDATE` ou `DELETE` em `audit_logs` (deve falhar pela trigger `prevent_audit_log_tampering`).
2. **Fluxos reais de autenticação e CMS:**
   - Login, logout, recuperação de senha, cadastro de MFA TOTP (QR Code + código 6 dígitos), bloqueio temporário via `auth-guard` após >5 tentativas falhas.
   - Cadastro, edição, publicação, despublicação, reserva, venda, exclusão de animal e ninhada com upload múltiplo real pelo celular no Supabase Storage (`public-media`).
   - Confirmação de remoção real de arquivos antigos no Storage ao substituir/excluir fotografias.
3. **Abuso de formulários e Edge Functions:**
   - Testar envio real via `public-contact` e `lgpd-request`, validação do Turnstile, rate limiting (HTTP `429` após exceder limite) e verificação de `ALLOWED_ORIGINS`.
4. **Cabeçalhos HTTP reais em produção:**
   - Após configurar domínio próprio + `infra/cloudflare-worker-headers.js`, validar via `curl -I https://seu-dominio` se `Strict-Transport-Security`, `Content-Security-Policy` (com `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` e `Permissions-Policy` estão efetivamente presentes na resposta HTTP.
5. **Teste de Backup e Restauração:**
   - Executar `scripts/backup-supabase.ps1` e validar a restauração real em um projeto Supabase de homologação.
6. **Revisão Jurídica LGPD:**
   - Preencher os dados reais do controlador/DPO em `/admin/configuracoes` e submeter a Política de Privacidade, Política de Cookies, Termos de Uso e ROPA à revisão do proprietário e de profissional jurídico.
