# Estratégia de Backups e Recuperação de Desastres (DR) — PRETO BULLS KENNELS

> **ATENÇÃO:** O repositório do GitHub **NÃO substitui o backup do banco de dados nem das fotografias**. O GitHub armazena apenas o código-fonte do frontend e as migrações de estrutura. Os dados reais dos animais, ninhadas, depoimentos, logs de auditoria e fotografias ficam no **Supabase (PostgreSQL + Storage)**.

---

## 1. Camadas de Backup Recomendadas

1. **Backups Gerenciados do Supabase (PostgreSQL):**
   - No plano gratuito do Supabase, backups diários automáticos podem não estar habilitados ou possuir retenção reduzida — verifique o plano contratado no painel **Database → Backups**.
   - Em planos Pro+, recomenda-se ativar **Daily Backups** e **Point-in-Time Recovery (PITR)**.
2. **Backups Complementares Externos (Obrigatório no Plano Gratuito):**
   - Utilize o script pronto [`scripts/backup-supabase.ps1`](../scripts/backup-supabase.ps1) periodicamente (recomendado: semanalmente e antes de grandes alterações) para gerar:
     - Dump lógico completo do PostgreSQL (`pg_dump` em formato customizado/compactado).
     - Cópia sincronizada de todas as imagens do bucket `public-media` e `private-documents`.
   - Armazene os backups em local externo seguro e criptografado (nunca faça commit de arquivos `.dump` ou `.sql` com dados reais no GitHub!).
3. **Histórico de Alterações:**
   - A tabela `audit_logs` registra de forma imutável quem criou, alterou ou excluiu cada registro.

---

## 2. Procedimento de Restauração do Banco de Dados

1. Crie ou selecione um projeto Supabase de destino (preferencialmente valide primeiro em um projeto de homologação).
2. Restaure o dump utilizando `pg_restore` ou `psql` com a connection string direta do PostgreSQL:
   ```bash
   pg_restore --clean --if-exists --no-owner --dbname="$SUPABASE_DB_URL" backups/pbk-db-YYYYMMDD.dump
   ```
3. Caso esteja reconstruindo a estrutura do zero, aplique as migrações `0001` até `0005` de `supabase/migrations/` antes de restaurar os dados.
4. Reconfigure o vínculo de `admin_profiles` se os `auth.users` tiverem sido recriados.

## 3. Procedimento de Restauração de Fotografias (Storage)

1. Garanta que os buckets `public-media` e `private-documents` existam (criados pela migração `0005`).
2. Reenvie os arquivos preservando exatamente o mesmo caminho (`storage_path`, ex.: `animals/2026-12/<uuid>.webp`) utilizando a Supabase CLI ou script administrativo com a chave `service_role` executada apenas em máquina segura do proprietário.
3. Atualize `public_url` caso o domínio/ID do projeto Supabase tenha mudado.

## 4. Verificação de Integridade Pós-Restauração

Execute este checklist após qualquer restauração ou teste de DR:
- [ ] Contagem de registros em `animals`, `animal_media`, `litters`, `gallery_items`, `testimonials`, `public_site_settings` e `audit_logs` confere com o esperado.
- [ ] RLS está ativo (`relrowsecurity = true` e `relforcerowsecurity = true`) em todas as tabelas do schema `public`.
- [ ] Páginas públicas `/`, `/filhotes`, `/adultos`, `/animais/<slug>` carregam imagens normalmente sem erro 404.
- [ ] Login administrativo com MFA (AAL2) funciona e visitantes anônimos continuam bloqueados para escrita.

## 5. Testes Periódicos de Restauração

- **Frequência recomendada:** trimestralmente (a cada 90 dias).
- Realize a restauração em um projeto Supabase de homologação/testes separado para comprovar que os arquivos de backup não estão corrompidos.
- **Aviso honesto:** nunca considere a recuperação garantida enquanto os backups automáticos ou externos não estiverem efetivamente configurados e testados no ambiente real.
