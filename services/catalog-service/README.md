# Catalog Service

**Tecnologia:** Node.js 26 + NestJS 11  
**Banco:** MongoDB 8  
**Papel no laboratório:** Catálogo de produtos + gerenciamento de estoque. Consome `order.v1.created`, publica `inventory.v1.reserved` / `inventory.v1.reservation-failed` (e low-stock futuro).

## Hexagonal Architecture

- `src/domain/` — entidades puras (Inventory), ports (interfaces IInventoryRepository, IEventPublisher), CloudEvent helper.
- `src/application/` — use cases (HandleOrderCreatedUseCase que faz reserva e publica via port).
- `src/infrastructure/` 
  - `persistence/` — Mongoose schemas + MongoInventoryRepository (impl do port).
  - `messaging/` — KafkaEventPublisherAdapter (escreve Outbox no Mongo + tenta publish), KafkaConsumerService (escuta order.v1.created e chama use case).
- `src/presentation/http/` — InventoryController (health + stock para frontend).

Wiring todo no `AppModule` (Mongoose + providers para ports + use cases + consumer).

Outbox é implementado via coleção Mongo + flag `published` (o relay conceitual é demonstrado; consumer + publisher mostram o fluxo).

## Eventos (ver EVENT-CATALOG.md)

- Consome: `order.v1.created`
- Publica: `inventory.v1.reserved`, `inventory.v1.reservation-failed` (para Saga do Order Service)

## Database Schema (MongoDB 8)

Schemas initialized via `scripts/init-mongo.js` (mounted in docker-compose, runs on fresh volume).

**inventory** collection
- productId (string, unique index)
- quantity (number)
- reserved (number)
- timestamps (createdAt, updatedAt via Mongoose)

**outbox** collection (Transactional Outbox)
- eventType, source (string)
- payload (object) — CloudEvent JSON
- published (bool)
- timestamps + publishedAt, error

Indexes: unique productId; (published, createdAt) for relay; eventType.

Demo seeds for prod-789/101/xyz are included in the init script (visible immediately for stock queries and demo flows).

Matches `src/infrastructure/persistence/*.schema.ts`.

## Como executar

Via compose (recomendado):

```bash
docker compose up --build catalog-service mongodb kafka kafka-init
```

Testes manuais:

- Crie um pedido via order-service (quando implementado) ou envie manualmente um evento `order.v1.created` para o tópico.
- Consulte estoque: `GET http://localhost:3001/inventory/stock/prod-123`
- Health: `/inventory/health`

## Variáveis de ambiente

- `MONGODB_URI`
- `KAFKA_BOOTSTRAP_SERVERS`
- `PORT` (default 3000)

## Decisões / Notas didáticas

- Usamos kafkajs diretamente nos adapters para controle total no hexagonal (em vez de @nestjs/microservices transport, que pode esconder os ports).
- Estoque "seed" automático em demo (100 unidades) quando produto não existe.
- Falha na reserva publica evento de compensação (suporte à Saga coreografada).

Consulte [AGENTS.md](../../AGENTS.md) para regras específicas de NestJS/hexagonal e [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

Próximos: low-stock event, releases em cancelamentos, testes e2e.
