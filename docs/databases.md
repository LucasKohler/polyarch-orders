# Databases — PolyArch Orders

Resumo das estruturas de persistência dos microsserviços. Todas seguem o **Transactional Outbox Pattern** para publicação confiável de eventos CloudEvents.

Schemas são inicializados via scripts em `/scripts/` (montados no docker-compose) para reprodutibilidade em laboratório.

## Visão Geral

| Serviço            | Banco          | Coleção/Tabela principal | Outbox                  | Notas |
|--------------------|----------------|----------------------------|-------------------------|-------|
| User Service      | SQL Server 2025 | Users                     | Outbox                 | Perfis + eventos de registro |
| Catalog Service   | MongoDB 8      | inventory                 | outbox                 | Estoque + eventos de reserva (seeds demo) |
| Order Service     | PostgreSQL 18  | orders                    | outbox                 | Pedidos + Saga state (core) |
| Notification Service | Redis 7     | (keys/lists)              | (N/A - aux)            | Idempotência + log de notificações |

Ver `scripts/init-*.sql` / `.js` para DDL exato. Os modelos em `infrastructure/persistence` espelham essas estruturas (single source para runtime).

## Detalhes por Serviço

### Order Service (PostgreSQL)
- **orders**: id, user_id, items (jsonb), status, timestamps. Indexes em status (Saga), user_id.
- **outbox**: id, event_type, source, payload (jsonb), published, timestamps, error. Indexes para relay.
- Init: `scripts/init-postgres.sql`
- Usado por: SagaOrchestrator, CreateOrderUseCase.

### Catalog Service (MongoDB)
- **inventory**: productId (unique), quantity, reserved, timestamps.
- **outbox**: eventType, source, payload (object), published, timestamps, error.
- Seeds demo: prod-789 (50), prod-101 (30), prod-xyz (100) — para stock e demo flow.
- Init: `scripts/init-mongo.js`
- Usado por: HandleOrderCreatedUseCase + relay conceitual.

### User Service (SQL Server)
- **Users**: Id (uniqueidentifier), Email (unique), FullName, CreatedAt.
- **Outbox**: Id, EventType, Source, Payload (nvarchar max), CreatedAt, PublishedAt, Error.
- Init: `scripts/init-sqlserver.sql` (via one-shot container).
- Usado por: RegisterUserUseCase.

### Notification Service (Redis)
- Chaves de idempotência: `notif:processed:{eventId}` (SET NX + EX 24h).
- Log para UI/demo: lista `notifications:log` (últimos ~50 itens serializados).
- Expõe `GET /notifications`.
- Estruturas gerenciadas em código (`internal/infrastructure/notification_log.go` etc.).
- Sem "init script" tradicional (Redis é aux e efêmero por padrão).

## Boas Práticas no Lab
- Sempre use `docker compose down -v` + `up --build` para testar init limpo.
- Outbox rows são escritas na mesma "transação" que a mudança de domínio (ver use cases).
- Para debug: use os scripts em `/scripts/` (tail events, reset topics) + UIs (Kafka UI, Jaeger).

Consulte os READMEs individuais de cada serviço para queries de exemplo e mais detalhes.

---
*Alinhado com ARCHITECTURE.md, EVENT-CATALOG.md e o padrão de documentação Siena (tabelas, decisões claras).*
