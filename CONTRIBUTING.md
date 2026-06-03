# Contributing — PolyArch Orders

Laboratório de arquitetura de software com microsserviços poliglotas e arquitetura orientada a eventos.

## Princípios de trabalho

- PRs pequenos, focados e revisáveis.
- **Leia `AGENTS.md` antes de qualquer edição.**
- Qualidade arquitetural (Hexagonal, Outbox, CloudEvents, consistência poliglota) > features de negócio.
- Sempre valide com `docker compose up --build`.
- Documentação atualizada no mesmo PR quando comportamento, contratos de eventos ou estrutura mudarem.
- "Menor mudança segura" que preserva as camadas e os padrões do laboratório.

## Antes de começar

1. Leia as referências obrigatórias (ver seção 3 do `AGENTS.md`).
2. `git status --short --branch`
3. Entenda o impacto cross-service (eventos, Saga, outros serviços).
4. Para mudanças não triviais: planeje primeiro (arquiteto + papéis de Service Owner).

## Nomenclatura de branches

```txt
feature/add-outbox-relay-order
fix/make-catalog-consumer-idempotent
docs/update-event-catalog
refactor/hexagonal-consistency-user
devops/improve-kafka-health
```

## Mensagens de commit

Conventional Commits com escopo de serviço/evento quando possível:

```txt
feat(order): publish order.v1.created through transactional outbox
fix(catalog): handle duplicate inventory.v1.reserved events idempotently
docs(agents): add examples of good vs bad in Go rules
chore(compose): add kafka-init restart policy and health
```

## Validação (obrigatória)

**Ambiente principal:**

```bash
docker compose config          # valida sintaxe
docker compose up --build -d
docker compose ps
docker compose logs -f <service>
```

**Tópicos Kafka:**

```bash
docker compose exec kafka kafka-topics.sh --bootstrap-server localhost:9092 --list
```

**Fluxo de eventos (exemplo manual):**

Use `curl` contra os serviços ou o frontend. Depois:

```bash
docker compose exec kafka kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 \
  --topic order.v1.created \
  --from-beginning
```

**Testes de arquitetura (Code Reviewer):**

- Grep por vazamentos de infraestrutura no `domain/` e `application/`.
- Confirme que publicadores usam Outbox.
- Valide shape de CloudEvents.
- Rode `docker compose down -v && docker compose up --build` e refaça o fluxo.

## Pull Request

Inclua sempre:

- O que mudou e por quê (referencie `docs/ARCHITECTURE.md` ou `EVENT-CATALOG.md` quando relevante).
- Quais papéis de agente foram usados (ex: "Service Owner (Order) + Backend Architect + Code Reviewer").
- Comandos executados e resultados (especialmente compose e validação de eventos).
- Riscos e o que **não** foi validado.
- Mudanças em contratos de eventos, boundaries de serviços ou docker-compose.
- Atualizações em docs (AGENTS.md, service READMEs, EVENT-CATALOG se aplicável).

## Gates humanos (pare e pergunte)

Peça aprovação explícita antes de:

- Alterar tópicos de eventos ou contratos CloudEvent.
- Mudar boundaries de responsabilidade entre serviços.
- Adicionar novo banco, broker ou padrão distribuído.
- Breaking changes em APIs REST do frontend.
- Mudanças grandes em docker-compose (portas, ordem de startup, volumes).
- Secrets ou configurações de produção.

## Dicas práticas

- Prefira sempre o ambiente Docker Compose (mesmo para desenvolvimento local).
- Use `docker compose exec <service> ...` para rodar comandos dentro dos containers.
- Para scaffolding inicial de projetos (dotnet new, nest new etc.) use imagens Docker das versões corretas (`docker run --rm -v $(pwd):/work ...`).
- Mantenha os exemplos de "bom vs ruim" atualizados no `AGENTS.md` quando evoluir as regras de uma linguagem.

Boas contribuições! O objetivo é aprender arquitetura de verdade através da prática consistente.
