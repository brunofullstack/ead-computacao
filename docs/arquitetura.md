# Arquitetura do MVP

Status: **aprovada** (15/12/2026)

Decisões do responsável pelo projeto:
- Next.js único, sem NestJS, e sem multi-tenant.
- O aluno pode declarar "Já domino este conteúdo" para liberar as disciplinas dependentes.
- Idade mínima de 18 anos no lançamento, por autodeclaração.
- Nome do projeto: Computação Livre (16/12/2026), com "baseado na grade da Universidade Brasileira Livre" como crédito. O nome da UBL não é usado como marca, porque não há autorização.
- Responsável pelos dados e contato: a definir (marcadores até o lançamento).

## 1. Visão geral

Uma aplicação Next.js única (interface e API REST), um PostgreSQL e uma tarefa agendada que sincroniza as aulas com o YouTube.

```
Navegador ──► Next.js ──► packages/core (regras) ──► packages/db ──► PostgreSQL
    │          páginas e /api/v1                                         ▲
    └──► player do YouTube (só após o clique)                            │
                          YouTube Data API ──► tarefa de sincronização ──┘
```

## 2. Stack

| Camada | Escolha | Motivo |
|---|---|---|
| Aplicação | Next.js + TypeScript + Tailwind | Conforme sugerido; a renderização no servidor ajuda no SEO |
| API | Route Handlers REST no próprio Next.js, **sem NestJS** | Um só deploy e cookies na mesma origem, sem CORS nem tipos duplicados |
| Regras de negócio | Pacote `core`, sem dependência do Next.js | Testável isoladamente; permite extrair um backend depois |
| Banco | PostgreSQL + Drizzle | Migrações em SQL legível |
| Autenticação | Better Auth | E-mail/senha, Google, GitHub, sessões no banco e exclusão de conta |
| Validação | Zod | Mesmo esquema na API e nos formulários |
| Testes | Vitest, Playwright e axe | Unidade, fluxo principal e acessibilidade |
| Monorepo | Workspaces do pnpm | Suficiente para três pacotes |
| Execução | Node 24 LTS em Docker | Suporte até abril de 2028; o Node 22 termina em abril de 2027 |

NestJS passa a valer a pena se surgir um segundo cliente (app móvel), uma API pública ou uma equipe separada de backend.

O TypeScript fica na versão 6: o `typescript-eslint` e o `eslint-config-next` ainda não aceitam a 7.

## 3. Estrutura de pastas

```
EAD/
├── apps/web/
│   ├── app/
│   │   ├── (public)/          # grade, disciplina, especializações, privacidade, termos
│   │   ├── (auth)/            # entrar, cadastrar, recuperar senha
│   │   ├── conta/             # progresso, exportar dados, excluir conta
│   │   └── api/               # auth/ e v1/
│   ├── components/
│   └── e2e/
├── packages/
│   ├── core/                  # progresso, bloqueio, validação do grafo
│   └── db/                    # esquema, migrações, seed, sincronização
├── data/
│   ├── curriculum.json        # gerado; não editar à mão
│   ├── books.json             # livros por disciplina; gerado, não editar à mão
│   ├── curation.yaml          # correções manuais, revisadas em PR
│   └── UPSTREAM_LICENSE
├── scripts/curriculum/        # extração e verificação (Fase 0)
├── docs/
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## 4. Banco de dados

Todas as tabelas têm `created_at` e `updated_at`.

### Conteúdo

| Tabela | Campos principais |
|---|---|
| `stage` | `number` PK, `name` |
| `discipline` | `id`, `slug` único, `name`, `stage_number` FK, `position`, `playlist_id`, `source_url`, `reading_list_url` |
| `prerequisite` | `discipline_id` FK, `required_discipline_id` FK; PK composta; CHECK contra autorreferência |
| `lesson` | `id`, `discipline_id` FK, `position`, `title`, `duration_seconds`, `provider`, `external_id`, `original_url`, `author`, `institution`, `license`, `embeddable`, `status` (`available`/`unavailable`), `synced_at`; único (`discipline_id`, `external_id`) |
| `book` | `id`, `discipline_id` FK, `position`, `title`, `authors`, `year`, `edition`, `isbn`, `description`, `online_url` (só nos gratuitos), `cover` (arquivo em `apps/web/public/livros/capas`); recriada a cada seed. Os sites que abrem dentro da página estão em `apps/web/lib/book-reader.ts`, que também alimenta a CSP |
| `specialization` | `id`, `slug` único, `name`, `status`, `areas` |
| `specialization_course` | `id`, `specialization_id` FK, `position`, `name`, `duration`, `workload`, `topics`, `note`, `provider`, `original_url`, `author`, `institution`, `license` |

Pré-estudo e recursos de prática são listas curtas e estáticas: serão lidos de `curriculum.json`, sem tabela.

### Usuário

| Tabela | Campos principais |
|---|---|
| `user`, `session`, `account`, `verification` | Esquema do Better Auth |
| `consent` | `user_id` FK, `document` (`privacy`/`terms`/`adult_declaration`), `version`, `accepted_at` |
| `lesson_progress` | `user_id` FK, `lesson_id` FK, `completed_at`; PK composta |
| `discipline_completion` | `user_id` FK, `discipline_id` FK, `completed_at`; PK composta |
| `discipline_waiver` | `user_id` FK, `discipline_id` FK, `declared_at`; PK composta |

Todas as FKs para `user` usam `ON DELETE CASCADE`: excluir a conta apaga os dados vinculados.

## 5. Regras de negócio

**Progresso.** Percentual = aulas disponíveis concluídas ÷ aulas disponíveis. Uma disciplina sem aulas disponíveis não pode ser concluída.

**Conclusão.** Ao concluir a última aula disponível, grava-se `discipline_completion`.
- Uma aula nova na playlist não retira a conclusão de quem já terminou.
- Desmarcar uma aula retira a conclusão. As dependentes ainda não concluídas nem dispensadas voltam a ser bloqueadas, mas mantêm o progresso.
- Se uma aula sai do ar, a sincronização recalcula quem já completou o restante.

**Dispensa.** "Já domino este conteúdo" grava `discipline_waiver`. Libera as dependentes, não conta como conclusão e pode ser desfeita. Só vale para disciplinas já abertas ao aluno.

**Bloqueio.** Uma disciplina abre quando todos os pré-requisitos diretos estão concluídos ou dispensados.
- Bloqueada: mostra a ementa, a lista de aulas e o que falta, sem player.
- A API também recusa marcar progresso em disciplina bloqueada (403).
- Visitante sem conta: vê toda a grade e assiste às disciplinas sem pré-requisito.
- O bloqueio é pedagógico, não de segurança: os vídeos são públicos no YouTube.

**Pré-requisitos.** O seed rejeita ciclos e referências inexistentes. Vale a tabela do README, não a imagem do grafo.

## 6. Conteúdo do YouTube

**Origem dos dados.** `curriculum.json` fornece a grade; a YouTube Data API fornece as aulas; `curation.yaml` complementa com instituição, autor real e a divisão entre Python I e II. Campos desconhecidos aparecem como "não informado".

**Limite de 30 dias.** A política da API exige atualizar ou apagar dados armazenados em até 30 dias. Portanto:
- a sincronização roda diariamente e registra `synced_at`;
- `/api/health/content` responde 503 se a última sincronização tiver mais de 7 dias;
- dados com 29 dias sem atualização são apagados, mantendo a linha da aula, a URL e o progresso do aluno;
- dados do YouTube não vão para o git, inclusive `data/link-report.json` e `data/embed-sample.json`.

**Player.** Usa `youtube-nocookie.com` e só carrega após o clique, com aviso. As miniaturas também ficam de fora antes disso. Se `embeddable` for falso, aparece "Assistir no YouTube". Em ambos os casos, a conclusão é marcada pelo aluno.

## 7. API

| Método e rota | Função |
|---|---|
| `GET /api/v1/curriculum` | Etapas, disciplinas, pré-requisitos e estado para o usuário |
| `GET /api/v1/disciplines/:slug` | Disciplina e aulas |
| `PUT` / `DELETE /api/v1/lessons/:id/progress` | Marcar ou desmarcar aula |
| `PUT` / `DELETE /api/v1/disciplines/:slug/waiver` | Declarar ou desfazer "Já domino este conteúdo" |
| `GET /api/v1/me/progress` | Resumo do progresso |
| `GET /api/v1/me/export` | Exportar dados pessoais em JSON |
| `/api/auth/*` | Better Auth, inclusive exclusão de conta |

**Mapa de dependências.** SVG gerado no servidor, com uma coluna por etapa e sem biblioteca de grafos. Cada disciplina é um link, e uma lista textual equivalente atende a leitores de tela e celulares.

## 8. Segurança e LGPD

- Dados coletados: nome, e-mail, senha (hash), progresso, consentimentos e dados técnicos de sessão (IP e navegador, gravados pelo Better Auth). Google Analytics via Tag Manager (`lib/analytics.ts`), só em produção e nunca em `/redefinir-senha`, cujo endereço contém um token.
- Aceite de privacidade e termos no cadastro, com versão e data. Para visitantes, aviso com link na primeira visita.
- A política de privacidade cita os YouTube API Services e aponta para a política do Google; os termos apontam para os Termos do YouTube. Ambas são exigências da API.
- Exportação e exclusão de conta pelo próprio usuário, com confirmação por e-mail.
- Cookies `HttpOnly`, `Secure` e `SameSite`; limite de tentativas de login; CSP liberando só o player do YouTube e o Google Analytics; segredos apenas em variáveis de ambiente.
- Rodapé em todas as páginas: copyright da UBL, link para a licença MIT e aviso de que a plataforma não é afiliada à UBL nem emite diploma.
- Certificados ficam fora do MVP.

Os textos legais serão rascunhos e precisam de revisão jurídica antes do lançamento.

## 9. Ambiente e CI

- **Docker Compose:** `web`, `postgres` e `mailpit` (e-mails de teste). O PostgreSQL usará a porta 5434 do host, porque 5432 e 5433 já estão ocupadas nesta máquina.
- **CI:** lint, tipos, testes unitários, testes com PostgreSQL, build e e2e. Os testes usam aulas fictícias e não chamam o YouTube.
- **Segredos:** `DATABASE_URL`, `BETTER_AUTH_SECRET`, credenciais OAuth, SMTP e `YOUTUBE_API_KEY`, documentados em `.env.example`.

## 10. Acessibilidade e SEO

**Acessibilidade (meta: WCAG 2.2 AA).** Os testes cobrem as regras do axe, a largura de 320 px (equivale a zoom de 400%) e o uso por teclado. Regras do projeto:
- um botão em espera usa `aria-disabled`, não `disabled`, para não perder o foco;
- quando o controle focado some, o foco vai para o que o substitui;
- mensagens de erro e de sucesso ficam em regiões anunciadas pelo leitor de tela;
- o estado de uma disciplina é sempre escrito, nunca só uma cor.

**SEO.** Título, descrição, endereço canônico e imagem de compartilhamento em cada página, além de `sitemap.xml` e `robots.txt`. Páginas de conta não são indexadas. O domínio vem de `BETTER_AUTH_URL`, lido na execução; a mesma imagem Docker serve a qualquer domínio.

**Tema.** Segue o sistema até o visitante escolher no cabeçalho; a escolha fica só no navegador. Um script no `<head>` define `data-theme` antes da primeira pintura. As cores são variáveis em `globals.css`; use-as em vez de cores fixas, ou acrescente a variante `dark:`. Os testes do axe rodam nos dois temas.

**PWA.** O `manifest.ts` torna o site instalável. O service worker (`public/sw.js`, só em produção) guarda apenas `offline.html`:
- páginas não ficam em cache, porque trazem o progresso do aluno e dados do YouTube, sujeitos ao limite de 30 dias;
- ao alterar `offline.html`, mude a versão do cache em `sw.js`;
- `/api/` fica de fora, e o *navigation preload* fica desligado, para não pedir duas vezes os links de uso único enviados por e-mail.

**Doações.** A página `/apoie` mostra a chave Pix do projeto e um QR Code sem valor fixo. O código fica em `lib/pix.ts` e a imagem em `public/pix.svg`: ao trocar a chave, gere os dois de novo. O site não processa nem registra pagamentos.

## 11. Riscos

| Risco | Mitigação |
|---|---|
| Autor remove o vídeo ou desativa o embed | Sincronização diária, link externo e recálculo da conclusão |
| Chave da API expirada ou sem cota | Alerta em 7 dias, antes do limite de 30 |
| Usuários menores de idade | Definir idade mínima e validar com advogado (LGPD, art. 14, e ECA Digital) |
| Grade original muda | Reextração gera um diff revisado em PR; slugs são estáveis |
| Login em provedor OAuth fora do ar | E-mail e senha continuam disponíveis |

## 12. Fora do MVP

Painel administrativo, certificados, fórum, aplicativo móvel, multi-tenant, progresso em especializações.
