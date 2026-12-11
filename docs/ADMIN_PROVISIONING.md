# Provisionamento Seguro do Primeiro Administrador — PRETO BULLS KENNELS

Por requisito obrigatório de segurança, **não existe rota pública de cadastro administrativo** e o `enable_signup` deve permanecer **desativado** no Supabase Auth.

## Passo 1 — Desativar cadastro público no Supabase

1. Acesse **Supabase Dashboard → Authentication → Providers → Email**.
2. Desmarque **Allow new users to sign up** (ou configure `enable_signup = false`).
3. Mantenha **Confirm email** ativado.
4. Em **Authentication → Multi-Factor**, habilite **TOTP**.

## Passo 2 — Criar o primeiro usuário Superadministrador

1. Acesse **Authentication → Users → Add user → Create new user**.
2. Informe o e-mail corporativo/administrativo real do proprietário e defina uma **senha forte provisória** (mínimo 16 caracteres aleatórios).
3. Marque **Auto Confirm User** apenas após validar que o e-mail pertence ao proprietário.
4. Copie o **User UID** (`uuid`) gerado.

## Passo 3 — Vincular perfil `super_admin` no PostgreSQL

No **Supabase SQL Editor**, execute (substituindo os valores entre `<...>`):

```sql
INSERT INTO public.admin_profiles (
  id,
  display_name,
  email,
  role,
  is_active,
  mfa_enforced
) VALUES (
  '<USER_UID_AQUI>'::uuid,
  '<Nome do Proprietário>',
  '<email-admin-real@dominio.com>',
  'super_admin',
  true,
  true
)
ON CONFLICT (id) DO UPDATE SET
  role = 'super_admin',
  is_active = true,
  mfa_enforced = true;
```

## Passo 4 — Primeiro acesso e ativação obrigatória de MFA (TOTP)

1. Acesse `/admin/login` no site.
2. Faça login com o e-mail e senha criados.
3. O sistema exibirá automaticamente a tela **Configuração Obrigatória de MFA (TOTP)** com QR Code.
4. Escaneie o QR Code com um aplicativo autenticador (Google Authenticator, Authy, Microsoft Authenticator ou 1Password) e digite o código de 6 dígitos.
5. A sessão será elevada para **AAL2**, exigido diretamente pelas funções de segurança e políticas RLS no PostgreSQL (`public.has_verified_mfa_or_exempt()`).

## Passo 5 — Cadastro de administradores adicionais

Administradores adicionais (`admin` ou `editor`) devem ser convidados exclusivamente pelo Superadministrador através do módulo **`/admin/usuarios`**, que aciona a Edge Function autenticada `admin-users` (validada com JWT + AAL2 + função `super_admin` no servidor).
