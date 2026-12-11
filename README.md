# PRETO BULLS KENNELS — Plataforma Oficial & CMS Administrativo Seguro

Plataforma web completa, original, responsiva e segura desenvolvida para a **PRETO BULLS KENNELS** (especializada em cães Pit Monster — Porto Alegre – RS).

- **Frontend:** React 19 + TypeScript + Vite + CSS Moderno (hospedado gratuitamente no **GitHub Pages**).
- **Backend / Banco / Auth / Storage:** **Supabase** (PostgreSQL + Row Level Security + Supabase Auth com MFA TOTP/AAL2 + Supabase Storage + Edge Functions).
- **Autonomia completa:** o proprietário cadastra, edita, publica, reserva, vende e exclui animais, ninhadas, fotografias e depoimentos pelo celular ou computador em `/admin`, **sem modificar código nem realizar novos deploys**.

---

## Arquitetura do Projeto

```text
├── .github/workflows/          # CI (testes/lint/audit) e Deploy automático no GitHub Pages
├── docs/                       # Documentação de provisionamento, segurança, LGPD e backup/DR
├── infra/                      # Cloudflare Worker para cabeçalhos HTTP de segurança (HSTS/CSP)
├── public/                     # Assets públicos, 404.html (SPA fallback), robots.txt, sitemap.xml
├── scripts/                    # Script de backup complementar (PostgreSQL + Storage)
├── src/
│   ├── components/             # Header, Footer, AnimalCard, CookieConsentManager, AdminGuard/Layout
│   ├── config/                 # Variáveis públicas (somente VITE_*) e constantes da marca
│   ├── contexts/               # SiteContext e AuthContext (sessão + RBAC + MFA AAL2)
│   ├── hooks/                  # useSeo (meta tags dinâmicas, Open Graph e JSON-LD)
│   ├── pages/
│   │   ├── public/             # Home, Filhotes, Adultos, Detalhe, Ninhadas, Galeria, Contato, LGPD
│   │   └── admin/              # Login, MFA, Dashboard, Animais, Ninhadas, Galeria, LGPD, Usuários, Auditoria
│   ├── services/               # supabaseClient, publicApi, adminApi, authService
│   ├── styles/                 # Design system próprio (preto, azul metálico, prata e branco)
│   ├── tests/                  # Testes automatizados funcionais e de segurança (Vitest)
│   ├── types/                  # Tipos TypeScript do domínio
│   └── utils/                  # Validação Zod, magic bytes, compressão de imagem, WhatsApp, LGPD
└── supabase/
    ├── config.toml             # Configuração do Supabase CLI (signup público desativado)
    ├── functions/              # Edge Functions: public-contact, lgpd-request, auth-guard, admin-users
    └── migrations/             # 0001..0005: tabelas, triggers, auditoria imutável, RLS e Storage
```

---

## Pré-requisitos

- Node.js 22+ e npm 10+
- Conta gratuita no [Supabase](https://supabase.com)
- Repositório no GitHub (para GitHub Pages)
- (Opcional recomendado) Conta no [Cloudflare](https://cloudflare.com) para domínio próprio, Turnstile anti-bot e cabeçalhos HTTP de segurança adicionais.

---

## 1. Configuração Local

```bash
npm install
cp .env.example .env.local
```

Edite `.env.local` com os valores **públicos** do seu projeto Supabase:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SITE_URL`
- `VITE_BASE_PATH` (`/` para domínio próprio ou `/nome-do-repo/` para subpasta no GitHub Pages)
- `VITE_TURNSTILE_SITE_KEY` (opcional em desenvolvimento, recomendado em produção)

> **REGRA DE SEGURANÇA:** NUNCA coloque `SUPABASE_SERVICE_ROLE_KEY`, senhas ou segredos privados em `.env.local` nem no repositório.

Execute localmente:

```bash
npm run dev
```

---

## 2. Configuração do Backend Supabase

1. Crie um projeto no Supabase.
2. Em **Authentication → Providers → Email**, **desative** o cadastro público (`Allow new users to sign up = OFF`) e ative a confirmação de e-mail.
3. Em **Authentication → Multi-Factor**, habilite **TOTP**.
4. Aplique todas as migrações SQL em ordem (`0001` até `0005`) via Supabase CLI (`supabase db push`) ou colando cada arquivo em **SQL Editor**:
   - `supabase/migrations/0001_extensions_and_types.sql`
   - `supabase/migrations/0002_core_tables.sql`
   - `supabase/migrations/0003_functions_and_triggers.sql`
   - `supabase/migrations/0004_rls_policies.sql`
   - `supabase/migrations/0005_storage_buckets_and_policies.sql`
5. Configure os segredos das Edge Functions no Supabase (nunca no frontend):
   ```bash
   supabase secrets set ALLOWED_ORIGINS="https://pretobullskennels.com.br,https://seu-usuario.github.io"
   supabase secrets set RATE_LIMIT_SALT="gere-uma-string-aleatoria-longa-aqui"
   supabase secrets set TURNSTILE_SECRET_KEY="sua-chave-secreta-turnstile-opcional"
   supabase secrets set ADMIN_RESET_REDIRECT_URL="https://pretobullskennels.com.br/admin/redefinir-senha"
   ```
6. Publique as Edge Functions:
   ```bash
   supabase functions deploy public-contact
   supabase functions deploy lgpd-request
   supabase functions deploy auth-guard
   supabase functions deploy admin-users
   ```
7. Provisione o **primeiro Superadministrador** seguindo exatamente o guia em [`docs/ADMIN_PROVISIONING.md`](docs/ADMIN_PROVISIONING.md).

---

## 3. Publicação Gratuita no GitHub Pages e Domínio Próprio

1. No repositório do GitHub, acesse **Settings → Secrets and variables → Actions → Variables** e cadastre:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SITE_URL`
   - `VITE_BASE_PATH` (`/` para domínio próprio ou `/nome-do-repo/` para subpasta)
   - `VITE_TURNSTILE_SITE_KEY` (opcional)
2. Em **Settings → Pages**, selecione **Source: GitHub Actions**.
3. O workflow `.github/workflows/deploy-pages.yml` executará automaticamente lint, typecheck, testes e build a cada push na branch `main`.
4. **Domínio próprio:** renomeie `public/CNAME.example` para `public/CNAME` com seu domínio (ex.: `pretobullskennels.com.br`), aponte o DNS e ative **Enforce HTTPS**.
5. **Logotipo oficial e foto principal:** acesse `/admin/conteudo` após o primeiro login e envie o logotipo original do proprietário e a fotografia oficial do Pit Monster — ou substitua `public/brand/logo-preto-bulls.svg`.

---

## Comandos Úteis

```bash
npm run typecheck     # Verificação estrita de tipos TypeScript
npm run lint          # Análise estática ESLint + regras de segurança
npm run test          # Todos os testes automatizados (funcionais + segurança)
npm run test:security # Apenas suíte de segurança e auditoria estática de RLS
npm run audit:deps    # Auditoria de vulnerabilidades em dependências
npm run build         # Build de produção otimizado
```

---

## Documentação Complementar

- [`docs/ADMIN_PROVISIONING.md`](docs/ADMIN_PROVISIONING.md) — Provisionamento seguro do primeiro Superadministrador e MFA
- [`docs/SECURITY_AND_HEADERS.md`](docs/SECURITY_AND_HEADERS.md) — Arquitetura de segurança, matriz RLS e cabeçalhos HTTP (Cloudflare Worker)
- [`docs/LGPD_COMPLIANCE.md`](docs/LGPD_COMPLIANCE.md) — ROPA, política de retenção e procedimento de atendimento a titulares (LGPD)
- [`docs/BACKUP_AND_DR.md`](docs/BACKUP_AND_DR.md) — Estratégia de backups, scripts e recuperação de desastres
- [`docs/SECURITY_AND_TEST_REPORT.md`](docs/SECURITY_AND_TEST_REPORT.md) — Relatório factual de testes executados e pendências de homologação
- [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md) — Dependências, fontes, ícones e licenças
