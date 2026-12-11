# Documentação de Privacidade e LGPD — PRETO BULLS KENNELS

> **AVISO IMPORTANTE:** Os documentos, procedimentos e textos iniciais presentes nesta plataforma servem como base técnica estruturada segundo a Lei nº 13.709/2018 (LGPD), mas **devem ser revisados pelo responsável pelo negócio e por profissional jurídico qualificado**. A criação técnica destas páginas e controles não constitui, por si só, certificação ou declaração automática de conformidade legal.

---

## 1. Princípios Aplicados (Privacy by Design)

- **Minimização:** formulários públicos coletam apenas nome, canal de retorno e mensagem. Não são solicitados CPF, RG ou endereço completo de visitantes.
- **Transparência e Consentimento:** banner de cookies sem caixas pré-marcadas, com opções claras (`Aceitar todos`, `Rejeitar não essenciais`, `Personalizar preferências`) e alteração posterior permanente no rodapé.
- **Autorização para Depoimentos:** restrição no banco de dados (`CHECK`) e na política RLS impede publicar qualquer depoimento sem registro de `has_publication_consent = true`.
- **Remoção de Metadados de Fotos:** a compressão via Canvas no upload elimina metadados EXIF (como coordenadas GPS do celular do criador).
- **Segregação de Armazenamento:** `public-media` contém exclusivamente mídias públicas do catálogo; `private-documents` é privado com URLs temporárias assinadas apenas para administradores autenticados com MFA.

---

## 2. Registro Inicial das Operações de Tratamento (ROPA)

| Operação | Dados Tratados | Finalidade | Base Legal Sugerida (revisar juridicamente) | Armazenamento | Retenção Padrão |
| --- | --- | --- | --- | --- | --- |
| Atendimento via formulário de contato | Nome, WhatsApp/e-mail, assunto, mensagem | Responder dúvidas sobre filhotes, adultos e ninhadas | Procedimentos preliminares relacionados a contrato / solicitação do titular | PostgreSQL (`contact_messages`) | 365 dias (configurável em `/admin/configuracoes`) |
| Atendimento a Direitos do Titular (LGPD) | Nome, e-mail, tipo de pedido, protocolo, detalhes | Cumprir direitos do Art. 18 da LGPD | Cumprimento de obrigação legal/regulatória | PostgreSQL (`lgpd_requests`) | Prazo necessário à comprovação de atendimento |
| Publicação de Depoimentos | Nome do cliente, cidade (opcional), relato, foto (opcional) | Divulgação de relatos reais de tutores | Consentimento expresso do titular | PostgreSQL (`testimonials`) + Storage | Até revogação do consentimento |
| Autenticação e Auditoria Administrativa | Nome, e-mail corporativo, função RBAC, trilha de ações | Segurança, controle de acesso e prestação de contas | Cumprimento de obrigação legal / prevenção à fraude / legítimo interesse | Supabase Auth + `admin_profiles` + `audit_logs` | 1095 dias (configurável) |
| Proteção anti-abuso (Rate Limit) | Hash SHA-256 irreversível com salt de IP/identificador | Prevenção contra spam e força bruta | Legítimo interesse / segurança da informação | PostgreSQL (`rate_limit_buckets`) | Temporário / curto prazo |

---

## 3. Procedimento Administrativo de Atendimento aos Titulares (DSR)

1. **Recebimento:** o titular envia solicitação por `/privacidade/solicitacao` (gerando protocolo único `PBK-LGPD-YYYYMMDD-XXXXXX`) ou pelo e-mail do encarregado informado em `/politica-de-privacidade`.
2. **Triagem (`/admin/lgpd`):** administrador autenticado (com MFA) altera o status para `Em análise`.
3. **Verificação de Identidade:** antes de entregar, corrigir ou eliminar dados pessoais, confirmar que o solicitante é efetivamente o titular (ex.: validação pelo mesmo canal/e-mail utilizado no contato original), evitando vazamento por engenharia social.
4. **Avaliação de Obrigações Legais:** antes de eliminar registros, verificar se existe obrigação legal ou contratual de guarda. Caso haja, informar de forma clara e fundamentada.
5. **Execução:** realizar acesso, correção, anonimização (`anonymize_contact_message`) ou exclusão, registrando a resposta e data em `/admin/lgpd`.
6. **Prazo:** atender em prazo razoável conforme os termos do Art. 19 da LGPD (preferencialmente em até 15 dias).

---

## 4. Política de Retenção e Expurgo

- Mensagens de contato recebem automaticamente data de expiração (`expires_at`) calculada conforme `lgpd_retention_contact_days`.
- Em `/admin/lgpd`, o botão **Executar rotina de retenção (expirados)** invoca a função PostgreSQL `purge_expired_contact_messages()`, anonimizando registros vencidos de forma auditada.
- Recomenda-se agendar também execução periódica (ex.: `pg_cron` no Supabase) para anonimização automática mensal.
