# Order Service

**Tecnologia:** Python 3.14 + FastAPI  
**Banco:** PostgreSQL 18  
**Papel no laboratório:** Ciclo de vida do pedido + **Saga Orchestrator leve**. Publica `order.v1.created` / `.confirmed` / `.cancelled`. Consome eventos de inventory para decidir o próximo passo da saga.

## Hexagonal + Saga

- `src/domain/` — Order aggregate, status, ports (IOrderRepository, IEventPublisher)
- `src/application/` — CreateOrderUseCase + SagaOrchestrator (reage a inventory.reserved/failed → publish confirmed/cancelled)
- `src/infrastructure/persistence/` — SQLAlchemy async models (orders + outbox) + SqlOrderRepository
- `src/infrastructure/messaging/` — KafkaEventPublisher (grava Outbox), outbox_relay, inventory_consumer (chama saga)
- `src/presentation/` — orders_router + main wiring

**Lifespan** em `main.py` é o composition root: engine, producer, tasks para relay + consumer, injeção dos use cases/saga via app.state.

## Eventos chave (EVENT-CATALOG)

- Publica: order.v1.created (no create), order.v1.confirmed, order.v1.cancelled
- Consome: inventory.v1.reserved, inventory.v1.reservation-failed

## Database Schema (PostgreSQL 18)

Schemas initialized via `scripts/init-postgres.sql` (mounted in docker-compose).

**orders** (domain aggregate + Saga state)
- id (varchar PK)
- user_id (varchar)
- items (jsonb) — array of {productId, quantity}
- status (varchar) — created | inventory_reserved | confirmed | cancelled
- created_at / updated_at (timestamptz)

Indexes: user_id, status, created_at.

**outbox** (Transactional Outbox Pattern)
- id (varchar PK)
- event_type (varchar) e.g. order.v1.created
- source (varchar)
- payload (jsonb) — full CloudEvent
- published (bool)
- created_at, published_at (timestamptz), error (text)

Indexes: (published, created_at), event_type.

See `scripts/init-postgres.sql` for exact DDL. The app (SQLAlchemy models) mirrors this structure.

## Executar

```bash
docker compose up --build order-service postgres kafka kafka-init
```

Criar pedido (exemplo):
```bash
curl -X POST http://localhost:8001/orders -H 'content-type: application/json' -d '{
  "userId": "u-123",
  "items": [{"productId": "prod-789", "quantity": 2}]
}'
```

Health: `/health`

## Notas didáticas

- Saga simplificada (assumimos 1 item ou "todos reservados" para confirmar; real teria contagem de respostas).
- Outbox polling relay + consumer tasks iniciados no lifespan com graceful shutdown.
- Idempotência e compensação demonstradas via eventos de falha.

Ver AGENTS.md (regras Python: Protocol/ABC para ports, Pydantic, lifespan, SQLAlchemy async) e docs/ARCHITECTURE.md.
