# Arquitetura de Segurança e Cabeçalhos HTTP — PRETO BULLS KENNELS

## 1. Modelo de Defesa em Profundidade

A segurança desta plataforma **não depende de ocultação de botões nem de verificações exclusivas no frontend**. Todas as barreiras críticas são aplicadas no backend (PostgreSQL + Supabase Auth + Storage + Edge Functions):

1. **Autenticação & MFA AAL2 no Banco de Dados:**
   - Senhas gerenciadas exclusivamente pelo Supabase Auth (bcrypt/scrypt interno).
   - `mfa_enforced = true` por padrão em `admin_profiles`.
   - As funções PostgreSQL `can_manage_content()`, `can_administer()` e `is_super_admin()` exigem `auth.jwt() ->> 'aal' = 'aal2'` sempre que `mfa_enforced = true`. Mesmo que um atacante obtivesse um JWT `aal1`, o banco bloqueia todas as operações administrativas.
2. **RBAC (Controle de Acesso Baseado em Função):**
   - `editor`: cria/edita animais, mídias, ninhadas, galeria e depoimentos. Não exclui registros críticos nem gerencia usuários/LGPD.
   - `admin`: tudo do editor + exclusões, configurações institucionais, gestão de contatos/LGPD, leitura de auditoria e resolução de alertas de segurança.
   - `super_admin`: controle total + provisionamento, alteração de papel, desativação e revogação global de sessões via Edge Function `admin-users`.
3. **Row Level Security (RLS) Obrigatório em 100% das Tabelas:**
   - Todas as 13 tabelas no schema `public` possuem `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY`.
   - Privilégios amplos de `anon` e `authenticated` foram revogados (`REVOKE ALL`) e concedidos apenas no mínimo necessário.
   - Visitantes (`anon`) têm apenas `SELECT` em registros publicados (`is_published = true`) e zero permissão de `INSERT`, `UPDATE` ou `DELETE` em qualquer tabela.
   - Depoimentos só são visíveis publicamente quando `is_published = true AND has_publication_consent = true` (com `CHECK` constraint no banco).
   - `audit_logs` é append-only: trigger `prevent_audit_log_tampering()` bloqueia `UPDATE` e `DELETE` mesmo contra erros internos.
   - `rate_limit_buckets` tem acesso zero para `anon` e `authenticated` (exclusivo de `service_role`).
4. **Proteção de Credenciais e Segredos:**
   - O frontend utiliza apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
   - `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY` e `RATE_LIMIT_SALT` residem exclusivamente nos segredos de ambiente das Supabase Edge Functions.
   - `sourcemap: false` no build de produção.
5. **Proteção Contra Vulnerabilidades OWASP:**
   - **XSS:** React escapa automaticamente todo conteúdo dinâmico; nenhum `dangerouslySetInnerHTML` é utilizado; CSP em `index.html` bloqueia `eval`, `object-src` e origens arbitrárias; URLs externas validadas estritamente como `https:`.
   - **SQL Injection:** todas as queries usam o PostgREST/Supabase SDK parametrizado e funções SQL parametrizadas com `SET search_path = public`.
   - **IDOR / Broken Access Control:** toda leitura/escrita privada passa por RLS vinculado a `auth.uid()` e `admin_profiles`.
   - **Open Redirect:** `spa-redirect.js` e `sanitizeInternalRedirect()` rejeitam URLs absolutas, `//` e `javascript:`.
   - **Força Bruta / Credential Stuffing / Spam:** Edge Functions `auth-guard`, `public-contact` e `lgpd-request` implementam rate limiting persistente no banco (com IP/identificador protegido por hash SHA-256 com salt), honeypot e verificação Cloudflare Turnstile.
   - **Upload Malicioso / Path Traversal:** validação de extensão + verificação real de **magic bytes** (JPEG/PNG/WebP/MP4/WebM) + remoção de EXIF/compressão via Canvas + geração de nomes aleatórios UUID + limites de MIME/tamanho nos buckets do Supabase Storage.
   - **Enumeração de Usuários:** mensagens genéricas no login e na recuperação de senha.

---

## 2. Cabeçalhos de Segurança e Limitação Real do GitHub Pages

O **GitHub Pages** hospeda arquivos estáticos com HTTPS obrigatório, porém **não permite configurar cabeçalhos HTTP de resposta personalizados** (como `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy` ou `Content-Security-Policy` via cabeçalho HTTP — apenas via `<meta>` HTML, que não cobre `frame-ancestors`).

### O que JÁ está ativo no GitHub Pages diretamente:
- HTTPS obrigatório (ao habilitar **Enforce HTTPS** nas configurações do repositório).
- `<meta http-equiv="Content-Security-Policy" ...>` em `index.html` (sem `unsafe-eval` e sem `unsafe-inline` em `script-src`).
- `<meta name="referrer" content="strict-origin-when-cross-origin" />`.

### Como ativar 100% dos Cabeçalhos HTTP em Produção (Domínio Próprio + Cloudflare):
1. Configure seu domínio próprio no Cloudflare com proxy ativado (nuvem laranja) apontando para o GitHub Pages.
2. Implante o script pronto em [`infra/cloudflare-worker-headers.js`](../infra/cloudflare-worker-headers.js) na rota do seu domínio (`pretobullskennels.com.br/*`).
3. Após implantar, verifique os cabeçalhos reais com:
   ```bash
   curl -I https://pretobullskennels.com.br
   ```
4. **Importante:** não afirme que HSTS, `X-Frame-Options` ou `Permissions-Policy` estão ativos antes de validar a resposta HTTP real após a ativação do Cloudflare Worker.
