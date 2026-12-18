# Computação Livre

_Baseado na grade da Universidade Brasileira Livre. Projeto independente, sem afiliação._

Plataforma de autoestudo em Ciência da Computação, em português do Brasil. O aluno segue uma grade de 35 disciplinas, assiste às aulas, acompanha o progresso e abre novas disciplinas ao concluir os pré-requisitos. As aulas são vídeos públicos de universidades e professores brasileiros, sempre com crédito.

**Em desenvolvimento.** Ainda não há versão publicada. Os textos de privacidade e termos são rascunhos sem revisão jurídica.

## O que já funciona

- Grade completa, com mapa de pré-requisitos e especializações
- Conta por e-mail e senha, Google ou GitHub
- Progresso por aula e por disciplina, e a opção "Já domino este conteúdo"
- Exportação dos dados e exclusão da conta pelo próprio aluno
- Painel administrativo em `/admin`: cadastros, alunos ativos e evolução por período, progresso por disciplina, e a lista de alunos com busca e o histórico de cada um
- Aulas sincronizadas com o YouTube; o player só carrega após o clique
- Tema claro ou escuro, conforme o sistema ou a escolha do visitante
- Instalável no celular e no computador (PWA), com aviso quando falta conexão

## Como contribuir

Contribuições são bem-vindas, inclusive de quem não programa: 20 das 35 disciplinas ainda não têm a instituição de origem registrada em [`data/curation.yaml`](data/curation.yaml).

Leia o [guia de contribuição](CONTRIBUTING.md) antes de abrir um pull request. Para falhas de segurança, siga a [política de segurança](SECURITY.md) e não abra uma issue pública.

## Requisitos

- Node.js 22.13 ou mais recente (recomendado: 24)
- pnpm 9.7 ou mais recente (a versão exata do projeto é baixada automaticamente)
- Docker com Compose

## Como executar

```bash
cp .env.example .env
# preencha BETTER_AUTH_SECRET com a saída de: openssl rand -base64 32
pnpm install
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed --demo   # grade + aulas de demonstração, sem vídeo
pnpm dev
```

- Aplicação: http://localhost:3000
- E-mails enviados em desenvolvimento: http://localhost:8025

Para rodar tudo em contêineres, com a imagem de produção: `docker compose --profile app up --build`.

## Comandos

| Comando            | Função                                           |
| ------------------ | ------------------------------------------------ |
| `pnpm lint`        | ESLint e Prettier                                |
| `pnpm format`      | Formata o código                                 |
| `pnpm typecheck`   | Verifica os tipos                                |
| `pnpm test`        | Testes unitários                                 |
| `pnpm test:e2e`    | Testes no navegador, inclusive de acessibilidade |
| `pnpm db:generate` | Gera uma migração a partir do esquema            |
| `pnpm db:migrate`  | Aplica as migrações                              |

Os testes de integração com o banco só rodam com `TEST_DATABASE_URL` definida:

```bash
TEST_DATABASE_URL=postgres://ead:ead@localhost:5434/ead_test pnpm test
```

Antes do primeiro teste e2e, rode `pnpm --filter @ead/web exec playwright install chromium`. No Ubuntu 20.04, que o Playwright não suporta mais, use o Chrome instalado: `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`.

## Painel administrativo

Coloque em `ADMIN_EMAILS` os e-mails que podem abrir `/admin`, separados por vírgula. O e-mail precisa estar confirmado. Para os outros visitantes, as páginas respondem 404. Quem tem acesso vê o link em "Minha conta".

O painel mostra nome, e-mail e progresso de cada aluno. Não mostra senhas, endereços IP nem navegadores.

## Aulas do YouTube

As aulas vêm da YouTube Data API v3. Crie uma chave no Google Cloud Console, restrinja-a a essa API e preencha `YOUTUBE_API_KEY` no `.env`. Depois:

```bash
pnpm db:sync
```

A política do YouTube só permite guardar esses dados por 30 dias sem atualização. Por isso, em produção:

- `pnpm db:sync` precisa rodar **todos os dias** (o serviço `ead-sync` do `docker-compose.prod.yml` faz isso);
- monitore `/api/health/content`, que responde 503 se as aulas passarem 7 dias sem atualização.

O comando termina com erro se alguma playlist falhar, sem afetar as demais. Dados com mais de 29 dias são apagados; o link e o progresso dos alunos ficam.

Instituição, autor real e divisão de playlists são definidos em `data/curation.yaml`, sempre com a evidência.

## Atualizar a grade

```bash
git clone https://github.com/Universidade-Livre/ciencia-da-computacao /tmp/ubl
python3 -I scripts/curriculum/extract.py /tmp/ubl data/curriculum.json
python3 -I scripts/curriculum/extract_books.py /tmp/ubl data/curriculum.json data/books.json apps/web/public/livros/capas   # precisa do Pillow
git diff data/curriculum.json data/books.json   # revise antes de gravar
pnpm db:seed
```

## Produção

O `docker-compose.prod.yml` serve para um servidor que já tem outros projetos e um Traefik com o provider Docker ativo. Ele não publica portas no host: o Traefik acessa a aplicação pela rede Docker.

1. Aponte o DNS do domínio para o servidor.
2. Copie `.env.production.example` para `.env` e preencha os valores.
3. Rode `docker compose up -d --build`. Para atualizar, rode `git pull` e repita o comando.

As migrações, a grade, a sincronização diária das aulas e o backup diário do banco rodam automaticamente.

Os backups ficam em `./backups` (ou em `BACKUP_DIR`) e não são apagados automaticamente. Como contêm dados pessoais, defina por quanto tempo guardá-los. **Copie-os para fora do servidor**: no mesmo disco, eles não protegem contra a perda da máquina.

Para restaurar um backup, **substituindo os dados atuais**:

```bash
docker compose stop ead-web ead-sync
docker compose exec ead-backup pg_restore -d ead --clean --if-exists --single-transaction /backups/ARQUIVO.dump
docker compose up -d
```

- `/api/health` indica se a aplicação e o banco respondem.

A aplicação deve ficar atrás de um proxy HTTPS que **substitua** o cabeçalho `X-Forwarded-For` recebido do cliente. O limite de tentativas de login depende desse endereço e fica em memória, por isso vale para uma única instância.

## Documentação

- [Arquitetura e decisões](docs/arquitetura.md)
- [Guia de contribuição](CONTRIBUTING.md)
- [Política de segurança](SECURITY.md)

## Licença e atribuição

O código está sob a [licença MIT](LICENSE).

A grade curricular em `data/curriculum.json` e as listas de livros em `data/books.json` vêm de [ciencia-da-computacao](https://github.com/Universidade-Livre/ciencia-da-computacao), Copyright (c) 2021 Universidade Brasileira Livre, sob a [licença MIT](data/UPSTREAM_LICENSE). Os vídeos e os livros pertencem aos seus autores, e as capas, às editoras. `apps/web/public/livros/sicp.pdf` é _Structure and Interpretation of Computer Programs_, de Harold Abelson e Gerald Jay Sussman, © 1996 MIT, sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Este projeto não é afiliado à Universidade Brasileira Livre.
