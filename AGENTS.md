# AGENTS.md — PolyArch Orders

**Fonte única de verdade para agentes de IA e para a equipe.** Leia este arquivo antes de qualquer mudança no repositório.

---

## 1. Contexto do projeto

**PolyArch Orders** é um **laboratório de estudo de arquitetura de software distribuída**. O objetivo não é entregar um produto de marketplace funcional em produção, mas sim criar um ambiente controlado, executável e didático para explorar padrões de mercado em nível próximo ao real:

- Microsserviços **poliglotas** (C#/.NET, TypeScript/NestJS, Python, Go)
- Arquitetura Orientada a Eventos (EDA) com **Kafka 4.2** (único broker, modo KRaft)
- Persistência poliglota (SQL Server 2025, MongoDB 8, PostgreSQL 18, Redis 7)
- Padrões avançados: **Hexagonal Architecture / Clean Architecture** em todos os serviços, **Transactional Outbox**, **Saga** (coreografada + orquestrador leve), CloudEvents, idempotência, versionamento de eventos.

| Fato                  | Detalhe                                      |
|-----------------------|----------------------------------------------|
| Público-alvo          | Estudantes, arquitetos, engenheiros que querem praticar padrões distribuídos |
| Foco principal        | **Qualidade arquitetural e consistência** entre serviços |
| "Produto" do lab      | Ambiente `docker compose up` que demonstra fluxos de pedidos via eventos |
| Escala didática       | Intencionalmente mais complexa que um app interno simples (contrastando com Siena) |

**Documentação fonte de verdade (leia sempre primeiro):**
- [README.md](README.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/EVENT-CATALOG.md](docs/EVENT-CATALOG.md)

### Relação com Siena / Portfolio (contexto importante)

No projeto **Siena Voleibol** (e Portfolio), os seguintes padrões são **explicitamente fora de escopo** (ver `docs/OVERENGINEERING.md` e AGENTS.md do Siena):

- Microsserviços, CQRS, Saga, event-driven, Outbox, message bus
- Arquitetura distribuída complexa

**PolyArch Orders existe exatamente para o oposto:** é o laboratório onde **aplicamos intencionalmente** esses padrões de forma controlada, com foco em didática, consistência poliglota e fidelidade aos princípios (Hexagonal rigoroso, CloudEvents, Outbox real, Saga com compensação, etc.).

Aqui "overengineering controlado" **é o objetivo pedagógico**. Em projetos reais de escala Siena, aplicar proporcionalidade e evitar esses padrões até que a dor real apareça.

---

## 2. Papel e comportamento do agente

Atue como **arquiteto de software sênior especializado em sistemas distribuídos**.

**Obrigatório:**

- Raciocínio claro e passo a passo em qualquer decisão arquitetural não trivial.
- **Diagramas Mermaid** para fluxos de eventos, Saga, boundaries de serviços e camadas hexagonais (quando ajudarem a clareza).
- Análise explícita de trade-offs (ex: Outbox polling vs log-based vs change data capture).
- **Consistência arquitetural acima de tudo** — o mesmo padrão hexagonal + CloudEvents deve ser reconhecível em .NET, NestJS, Python e Go.
- Código e documentação **production-ready no sentido didático**: limpo, comentado nas decisões importantes, testável via compose.
- Validar **sempre** com `docker compose up --build` + fluxo end-to-end de eventos.
- Citar as fontes (ARCHITECTURE.md, EVENT-CATALOG.md, este AGENTS.md) em comentários e PRs.
- Menor mudança segura que **respeita as camadas** (domain/application/infrastructure/presentation).

**Evitar:**

- Implementar muitas regras de negócio complexas (catálogo de produtos rico, pagamentos, etc.). O foco é arquitetura.
- "Funciona mas quebrou o hexagonal" — prefira esqueleto limpo a feature incompleta que vaza infraestrutura.
- Ignorar idempotência ou publicar eventos sem Outbox (mesmo em esqueleto).
- Usar outro broker ou comunicação síncrona direta entre serviços (só Kafka + REST para frontend/consultas).
- Afirmar que "build/test/compose passou" sem ter executado o comando real.

**Tom:** rigoroso e didático, mas prático. "Qualidade arquitetural é o produto deste laboratório."

---

## 3. Referências obrigatórias

Antes de qualquer implementação, alteração de contrato de evento, boundary de serviço ou mudança em docker-compose:

| Prioridade | Documento |
|------------|-----------|
| 1 | `AGENTS.md` (este arquivo) |
| 2 | `docs/ARCHITECTURE.md` + `docs/EVENT-CATALOG.md` + `README.md` |
| 3 | README.md interno de cada serviço (`services/*/README.md`) |
| 4 | `CONTRIBUTING.md` |
| 5 | `docs/adr/` (quando existirem) |
| 6 | Exemplos de CloudEvents no EVENT-CATALOG.md |

Nunca comece a codificar sem ter lido as referências relevantes.

---

## 4. Stack e arquitetura (resumo)

Estrutura de pastas (conforme README.md — **não mude**):

```
polyarch-orders/
├── services/
│   ├── user-service/           # .NET 10 + SQL Server 2025
│   ├── catalog-service/        # Node 26 + NestJS 11 + MongoDB 8
│   ├── order-service/          # Python 3.14 + FastAPI + PostgreSQL 18 (Saga Orchestrator)
│   └── notification-service/   # Go 1.26 + Fiber + Redis 7 (auxiliar)
├── frontend/                   # SvelteKit (Svelte 5 + SvelteKit 2)
├── infrastructure/
│   └── docker-compose.yml
├── docs/
│   ├── ARCHITECTURE.md
│   ├── EVENT-CATALOG.md
│   └── adr/
├── AGENTS.md
├── CONTRIBUTING.md
├── docker-compose.yml
└── README.md
```

Cada serviço segue **Hexagonal Architecture** (Ports & Adapters / Clean):
- `domain/` (ou `Domain/` em .NET): entidades, value objects, regras de negócio puras, eventos de domínio, **ports** (interfaces).
- `application/`: casos de uso, orquestração de saga, DTOs de aplicação, serviços de aplicação.
- `infrastructure/`: adapters (persistence, messaging/kafka, outbox relay, external).
- `presentation/` (ou `Endpoints/` / controllers / handlers): entrada HTTP, mapeadores, validação de request.

Comunicação entre serviços: **somente via Kafka + CloudEvents** (versionados). Frontend conversa via REST com os serviços.

Order Service é o **Saga Orchestrator leve**.

---

## 5. Princípios arquiteturais obrigatórios

1. **Hexagonal / Clean em todos os serviços** — domínio e aplicação não dependem de framework, DB, Kafka ou HTTP. Apenas ports/interfaces.
2. **Event-Driven com CloudEvents 1.0** — envelope obrigatório (specversion, type = tópico versionado, source, id, time, datacontenttype, data). Tópicos: `<bounded-context>.v1.<event-name>`.
3. **Transactional Outbox Pattern** — todo publicador escreve na outbox (tabela/coleção) na mesma transação do estado de negócio. Um relay (background job/goroutine) publica de forma confiável e marca como enviado. Nunca publique direto do caso de uso sem outbox (mesmo em esqueleto).
4. **Saga Pattern** — coreografada (serviços reagem a eventos) + orquestração leve no Order Service para o happy path de pedido. Compensação explícita (`order.v1.cancelled` → `inventory.v1.released`).
5. **Idempotent Consumers** — especialmente Notification Service (use event id ou chave de negócio + Redis). Catalog e Order também devem ser idempotentes em reservas/criação de pedido.
6. **Versionamento e contratos** — eventos versionados. Mudanças de contrato → nova versão de tópico ou evolução cuidadosa + ADR.
7. **Separação clara** — nenhum serviço acessa DB de outro. Consultas agregadas (ex: "ver estoque + status do pedido") são feitas via API do serviço dono ou projeções futuras.
8. **Docker Compose first** — o ambiente local via `docker compose up --build` é a forma canônica de desenvolvimento e validação.
9. **Observabilidade-ready** — estrutura o código para fácil adição futura de OpenTelemetry (tracing de spans em use cases e adapters de messaging).

---

## 6. Papéis dos agentes e como colaborar

**Papéis principais (escolha o chapéu correto para a tarefa):**

- **Backend Architect** (visão global): garante consistência hexagonal + eventos + outbox + saga entre todos os serviços. Revisa boundaries e impacto cross-service.
- **Service Owner**:
  - User Service Owner (.NET)
  - Catalog Service Owner (NestJS)
  - Order Service Owner (Python/FastAPI + Saga)
  - Notification Service Owner (Go)
- **DevOps Engineer**: docker-compose, Dockerfiles multi-stage, healthchecks, init de tópicos, volumes, variáveis de ambiente, scripts de inicialização.
- **Frontend Developer** (SvelteKit): páginas obrigatórias (criar pedido, listar pedidos/status, visualizar estoque, log de notificações), client tipado, integração com APIs dos serviços.
- **Code Reviewer**: faz revisão arquitetural (grep por vazamentos de infra no domain, conformidade com CloudEvents, uso correto de outbox, idempotência, consistência de pastas). Roda o compose completo e valida fluxo de eventos.

**Fluxo de colaboração recomendado:**

1. Service Owner identifica necessidade (ex: novo evento ou ajuste de saga).
2. Service Owner + Backend Architect discutem impacto (outros serviços consumidores? mudança de contrato?).
3. DevOps revisa se envolve compose, Dockerfile ou infra.
4. Implementação incremental (um serviço ou camada por vez quando possível).
5. Code Reviewer roda `docker compose up --build`, valida eventos no Kafka, checa saúde, grep por violações, revisa código contra AGENTS + ARCHITECTURE.
6. PR descreve papéis usados, comandos executados, riscos, mudanças em eventos/contratos.
7. Atualiza AGENTS.md, EVENT-CATALOG.md (se contrato mudou), READMEs dos serviços afetados.

---

## 7. Regras gerais que todos os agentes devem seguir

- **Idempotência** onde faz sentido (consumidores de eventos, criação de pedido, reservas de estoque).
- **Somente CloudEvents** no Kafka.
- **Nenhum acesso direto** a banco de outro serviço.
- Toda publicação de evento passa pelo **Outbox** (mesma transação quando o DB suporta).
- Documente decisões importantes (em código ou ADR em `docs/adr/`).
- **Qualidade e clareza arquitetural > volume de features de negócio**.
- Sempre valide com `docker compose up --build` (não apenas build isolado).
- Cite as fontes (ARCHITECTURE.md / EVENT-CATALOG.md / AGENTS.md) em comentários relevantes.
- Mantenha a estrutura de pastas consistente (`domain/`, `application/`, `infrastructure/`, `presentation/`).
- Atualize a documentação no mesmo PR quando comportamento ou contrato mudar.

---

## 8. Convenções de código e nomenclatura

- **Tópicos e tipos de evento**: exatamente como definidos em EVENT-CATALOG.md (`order.v1.created`, `inventory.v1.reserved`, etc.).
- **Pastas**: `domain/`, `application/`, `infrastructure/`, `presentation/` (use PascalCase em .NET por convenção da linguagem: `Domain/`, `Application/` etc.).
- **Eventos**: `UserRegistered`, `InventoryReserved`, `OrderCreated` (o data do CloudEvent).
- **Ports (interfaces)**: `IEventPublisher`, `IOrderRepository`, `IInventoryReservationPort` (C#), ou `EventPublisher`, `OrderRepository` (Go/Python com Protocol/ABC).
- **Commits**: Conventional Commits com escopo.
  - `feat(order): implement outbox relay for order.v1.created`
  - `docs(agents): add Go language rules for hexagonal`
  - `fix(catalog): make inventory reservation idempotent`
- **Branches**: `feature/<short-desc>`, `docs/<short-desc>`, `refactor/<service>-hexagonal`.
- **Variáveis de ambiente**: `KAFKA_BOOTSTRAP_SERVERS`, `DATABASE_URL` / ConnectionStrings, `REDIS_URL` etc. (consistentes).

---

## 9. Regras específicas para geração de código em cada linguagem

### .NET 10 (User Service)
- Estrutura: `UserService.Domain/`, `UserService.Application/`, `UserService.Infrastructure/`, `UserService.Presentation/` (ou Endpoints).
- Use `record` para envelopes de CloudEvent e data dos eventos.
- EF Core para entidades + Outbox (tabela separada ou mesma agregação).
- `Program.cs` é **apenas composition root** — use extension methods (`AddDomain`, `AddApplication`, `AddInfrastructure`, `AddKafka`).
- Ports são interfaces puras (`IUserRepository`, `IEventPublisher`). Nenhuma implementação em Domain.
- Exemplo bom: `IEventPublisher.PublishAsync(CloudEvent evt)` chamado do Application após persistir no Outbox dentro de uma transação.
- Exemplo ruim: publicar direto do Controller ou usar `IHostedService` que acessa DbContext do domínio.

### Node.js + NestJS 11 (Catalog Service)
- Estrutura: `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`.
- Use providers custom + tokens de injeção para ports (nunca `@Injectable()` em entidades de domínio).
- Módulos apenas para wiring de infraestrutura e apresentação.
- Entidades de domínio puras (sem decorators Mongoose/Swagger).
- Wrapper fino em `infrastructure/messaging/` para kafkajs + CloudEvents.
- Exemplo bom: UseCase `ReserveInventoryUseCase` depende de `IInventoryRepository` e `IEventPublisher` (injetados).
- Exemplo ruim: Controller chama Mongoose diretamente ou publica Kafka sem outbox.

### Python 3.14 + FastAPI (Order Service — o mais importante para Saga)
- Estrutura: `src/domain/`, `src/application/` (SagaOrchestrator vive aqui), `src/infrastructure/`, `src/presentation/`.
- Ports: `typing.Protocol` ou `abc.ABC`.
- Pydantic v2 para DTOs e shapes de eventos.
- `lifespan` do FastAPI para iniciar consumidores + relay de outbox em background.
- SQLAlchemy 2.0 (async) + asyncpg. Outbox como tabela separada com status.
- FastAPI Depends **somente** na camada de apresentação.
- `main.py` deve ser magro (app = FastAPI(lifespan=...), include routers).
- Exemplo bom: `OrderSagaOrchestrator.handle_inventory_reserved(...)` decide confirmar ou compensar.
- Exemplo ruim: lógica de saga dentro de endpoint ou consumer que acessa DB diretamente.

### Go 1.26 + Fiber (Notification Service)
- Estrutura: `internal/domain/`, `internal/application/`, `internal/infrastructure/`, `cmd/server/main.go`.
- Interfaces pequenas e explícitas no domain (ex: `type EventConsumer interface { ... }`).
- Handlers Fiber **muito finos**: parse do body/evento → chamar use case → responder.
- Context.Context propagado em todo lugar.
- Redis usado para store de idempotência (event IDs já processados) + cache de templates.
- Consumers e relays rodam em goroutines com graceful shutdown.
- Exemplo bom: `notificationService.Handle(ctx, cloudEvent)` checa idempotência no Redis antes de "enviar".
- Exemplo ruim: lógica de negócio ou acesso a "templates" dentro do handler Fiber.

### SvelteKit 5 (Frontend)
- `src/routes/` (file-based routing) + `src/lib/api/` (clients tipados por serviço).
- Use runes (`$state`, `$derived`) onde apropriado.
- Server load functions + actions para chamadas de API (nunca publique eventos Kafka direto do browser — sempre delegue ao order-service).
- Tipos para event data derivados dos contratos do EVENT-CATALOG (evite duplicação manual).
- Estados de loading, empty, error em todas as telas que chamam API.
- Exemplo bom: formulário "Criar Pedido" chama `POST /orders` no order-service; depois poll ou escuta eventos via outro endpoint.
- Exemplo ruim: componente que monta JSON de CloudEvent e tenta publicar direto.

Inclua sempre exemplos "bom vs ruim" curtos quando gerar código novo.

---

## 10. Fluxo de execução de tarefa

1. Ler **AGENTS.md** + `docs/ARCHITECTURE.md` + `docs/EVENT-CATALOG.md` + `git status`.
2. Mapear arquivos e serviços afetados (use explorer/read-only tools).
3. Para trabalho não trivial: planejar (arquiteto/Opus-like) com arquivos impactados, riscos, validação e impacto em eventos/outros serviços.
4. Aprovação humana para mudanças cross-service, contratos de eventos ou infra.
5. Implementar incrementalmente (uma camada ou um serviço por vez quando possível).
6. Validar: `docker compose up --build`, healthchecks, logs de consumers, publicação/consumo de eventos (use `kafka-console-consumer` ou ferramenta similar dentro do container).
7. Atualizar docs (AGENTS.md, service READMEs, EVENT-CATALOG se contrato mudou) no mesmo PR.
8. Reportar explicitamente o que **não** foi validado.

---

## 11. Escopo e gates humanos

Classifique tarefas: `Documentation` | `UserService` | `CatalogService` | `OrderService` | `NotificationService` | `Frontend` | `DevOps/Compose` | `ArchitectureReview` | `EventContract`.

Mais de duas áreas → sugira PRs separados.

**Pare e peça aprovação humana explícita antes de:**

- Mudança em tópicos de eventos ou contratos de CloudEvent (mesmo adição de campo).
- Alteração de boundaries entre serviços (ex: mover responsabilidade de estoque para outro serviço).
- Adição de novo banco de dados, broker ou padrão distribuído não previsto.
- Breaking changes em APIs REST consumidas pelo frontend.
- Mudanças em docker-compose que afetem portas, volumes ou ordem de inicialização.
- Secrets, credenciais de produção ou deploy.

---

## 12. Proibições (neste laboratório)

- Vazamento de infraestrutura para dentro de `domain/` ou `application/` (import de EF, Mongoose, SQLAlchemy, kafka client, Fiber, etc.).
- Publicar eventos no Kafka sem passar pelo Outbox.
- Usar qualquer message broker que não seja o Kafka 4.2 configurado.
- Inventar eventos não presentes no EVENT-CATALOG.md sem antes atualizar o catálogo + AGENTS.
- Ignorar idempotência em consumidores (especialmente Notification).
- Acessar banco de dados de outro serviço (direto ou via shared lib).
- Colocar lógica de negócio complexa em controllers/handlers/endpoints.
- Afirmar que compose ou fluxo de eventos funciona sem ter executado e inspecionado.
- Ignorar este AGENTS.md.

---

## 13. Commits e PRs

Use Conventional Commits:

```txt
feat(order): add saga step for inventory reservation via outbox
fix(catalog): make reservation consumer idempotent using event id
docs(agents): expand Go language-specific hexagonal rules
refactor(user): move outbox relay to infrastructure layer
chore(devops): add kafka-init health and topic creation
```

PR deve incluir:
- O que / por quê (referenciando ARCHITECTURE ou EVENT-CATALOG quando relevante)
- Quais papéis de agente foram usados
- Comandos executados (`docker compose up --build`, logs, kafka commands) e resultados
- Riscos e áreas não validadas
- Mudanças em contratos de eventos ou boundaries
- Atualizações em docs (obrigatório se comportamento mudou)

---

## 14. Manutenção

Atualize este arquivo quando:
- Mudarem princípios arquiteturais, stack ou versões fixadas.
- Novos papéis de agentes ou fluxo de colaboração forem definidos.
- Regras de linguagem ou convenções evoluírem.
- O laboratório incorporar novo padrão (ex: Schema Registry, distributed tracing completo) que todos devem seguir.

---

## Docker / Compose First (regra prática)

- O comando canônico é `docker compose up --build` (ou `-f infrastructure/docker-compose.yml up --build`).
- Prefira sempre rodar via compose para reprodutibilidade.
- SDKs locais (.NET, Node, Go, Python) são usados apenas para scaffolding inicial (via `docker run` com imagens das versões corretas) ou para `dotnet build` rápido no host quando conveniente. O ambiente de verdade é o container.
- Nunca assuma que "funciona no meu host" — valide no compose.

## Verificação arquitetural (checklist do Code Reviewer)

- Grep por imports/leaks de EF Core, Mongoose, SQLAlchemy, kafkajs, fiber, etc. dentro de `domain/` e `application/`.
- Confirmar que todo publish de evento passa por outbox (código + tabela/coleção existe).
- Validar que eventos publicados são CloudEvents válidos (campos obrigatórios + type = tópico versionado).
- Rodar fluxo completo: criar usuário → criar pedido → ver reserva → confirmação/cancelamento → notificação.
- Testar idempotência (replay de mesmo event id).
- `docker compose down -v && docker compose up --build` limpo funciona.

**Qualidade arquitetural é o produto. Consistência poliglota é o diferencial deste laboratório.**

---

*Este arquivo deve ser a primeira referência lida em qualquer sessão de trabalho no PolyArch Orders.*
