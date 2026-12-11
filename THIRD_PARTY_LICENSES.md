# Licenças de Terceiros e Atribuições — PRETO BULLS KENNELS

Este projeto foi desenvolvido com código-fonte, layout, arquitetura e identidade visual originais para a **PRETO BULLS KENNELS**. Nenhum template protegido, fotografia sem autorização ou código proprietário de terceiros foi copiado.

Abaixo estão listadas as bibliotecas de código aberto, ícones e fontes utilizadas e suas respectivas licenças compatíveis:

## Dependências de Produção (Frontend)

| Pacote | Licença | Finalidade |
| --- | --- | --- |
| `react` / `react-dom` | MIT | Biblioteca de interface de usuário |
| `react-router-dom` | MIT | Roteamento SPA com URLs amigáveis |
| `@supabase/supabase-js` | MIT | Cliente oficial de comunicação com Supabase (PostgreSQL, Auth, Storage, Functions) |
| `lucide-react` | ISC | Biblioteca de ícones vetoriais |
| `zod` | MIT | Validação estrita de esquemas de formulários |
| `qrcode` | MIT | Geração local de QR Code para configuração de MFA (TOTP) |

## Dependências de Desenvolvimento, Build e Testes

| Pacote | Licença | Finalidade |
| --- | --- | --- |
| `typescript` | Apache-2.0 | Tipagem estática estrita |
| `vite` / `@vitejs/plugin-react` | MIT | Empacotamento e servidor de desenvolvimento |
| `vitest` | MIT | Framework de testes automatizados |
| `@testing-library/react` / `jest-dom` / `user-event` | MIT | Testes de componentes e acessibilidade |
| `jsdom` | MIT | Ambiente DOM para execução de testes |
| `eslint` / `typescript-eslint` / `eslint-plugin-react-*` | MIT / BSD-2-Clause | Análise estática de código |

## Tipografia

| Fonte | Licença | Origem |
| --- | --- | --- |
| `Oswald` | SIL Open Font License 1.1 (OFL) | Google Fonts |
| `Montserrat` | SIL Open Font License 1.1 (OFL) | Google Fonts |
| `Inter` | SIL Open Font License 1.1 (OFL) | Google Fonts |

## Mídias e Marca

- **Logotipo oficial (`public/brand/logo-preto-bulls.png` e `favicon-preto-bulls.png`):** logotipo original fornecido pelo proprietário da PRETO BULLS KENNELS (tratado com fundo transparente para aplicação limpa sobre o tema escuro), também substituível via upload em `/admin/conteudo`.
- **Imagem padrão do Hero (`public/brand/hero-pit-monster.jpg`):** arte fotográfica original gerada especificamente para o layout institucional Pit Monster do projeto, sem uso de fotografias de terceiros, podendo ser substituída a qualquer momento por fotografia real do canil em `/admin/conteudo`.
- **Fotografias de cães do catálogo, plantel, ninhadas e depoimentos:** nenhuma fotografia de terceiros foi embutida no repositório. Todas as fotografias do plantel e filhotes deverão ser próprias ou devidamente autorizadas e enviadas exclusivamente pelo administrador autenticado para o Supabase Storage.
