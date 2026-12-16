# Guia de contribuição

Obrigado pelo interesse! Issues e pull requests podem ser escritos em português.

## Por onde começar

- **Sem programar:** complete a instituição ou o autor das aulas (veja [Conteúdo](#conteúdo)), avise sobre vídeos fora do ar ou aponte erros nos textos.
- **Programando:** procure uma issue aberta e comente que vai trabalhar nela.
- **Mudança grande** (nova funcionalidade, dependência ou alteração no banco): abra uma issue antes, para combinarmos a solução. A [arquitetura](docs/arquitetura.md) registra as decisões já tomadas e o que está fora do MVP.

## Passo a passo

1. Faça um fork e clone-o.
2. Prepare o ambiente conforme o [README](README.md#como-executar). As aulas de demonstração dispensam a chave do YouTube.
3. Crie um branch a partir de `main`: `git switch -c fix/foco-do-menu`.
4. Faça a mudança, com testes quando houver alteração de comportamento.
5. Rode as verificações:

   ```bash
   pnpm lint
   pnpm typecheck
   TEST_DATABASE_URL=postgres://ead:ead@localhost:5434/ead_test pnpm test
   pnpm test:e2e   # se a mudança afeta a interface ou a API
   ```

6. Abra o pull request para `main`, explicando o problema e a solução. Em mudanças visuais, inclua capturas de tela.

O CI roda as mesmas verificações e precisa passar antes do merge. Na primeira contribuição, ele pode aguardar a aprovação do mantenedor para iniciar.

## Padrões

- Um assunto por pull request.
- Commits em inglês, no formato [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `fix: keep keyboard focus`.
- Código e comentários em inglês; interface e documentação em português do Brasil.
- Regras de negócio ficam em `packages/core`, sem depender do Next.js.
- Alterou o esquema do banco? Gere a migração com `pnpm db:generate` e inclua-a no commit. Não edite migrações já existentes.
- A interface segue as regras de [acessibilidade](docs/arquitetura.md#10-acessibilidade-e-seo) do projeto.
- Nunca inclua no commit o `.env`, chaves ou dados obtidos da API do YouTube.

## Conteúdo

Correções manuais ficam em `data/curation.yaml`. Registre só o que a fonte afirma, com a evidência:

```yaml
banco-de-dados: { institution: UNIVESP, evidence: nome do canal }
```

Use o `slug` da disciplina que aparece em `data/curriculum.json`. Esse arquivo é gerado a partir do repositório da Universidade Brasileira Livre, então não o edite à mão: proponha mudanças na grade [no projeto original](https://github.com/Universidade-Livre/ciencia-da-computacao).

## Licença

Ao contribuir, você concorda que sua contribuição seja distribuída sob a [licença MIT](LICENSE) do projeto.
