# Notification Service

**Tecnologia:** Go 1.26 + Fiber  
**Auxiliar:** Redis 7 (idempotência de eventos processados + rate limiting/cache de templates futuro)  
**Papel:** Consumidor "universal" de eventos relevantes. Despacha notificações simuladas de forma idempotente. Opcionalmente publica `notification.v1.sent` / `failed`.

## Hexagonal (Go idioms)

- `internal/domain/` — CloudEvent, INotifier port
- `internal/application/` — NotificationProcessor (chama notifier com idempotência)
- `internal/infrastructure/` — RedisNotifier (SET NX para idempotência), KafkaConsumer (demo)
- `internal/presentation/` — Fiber server + health + manual trigger
- `cmd/server/main.go` — entrypoint + wiring + graceful shutdown

## Eventos consumidos

Todos os do EVENT-CATALOG (user.*, inventory.*, order.*).

Idempotência: chave `notif:processed:<event-id>` no Redis (24h TTL).

## Rodar

```bash
docker compose up --build notification-service redis kafka
```

Health: `GET http://localhost:8081/health`

## Decisões

- Redis como store de idempotência (rápido, simples para lab; em prod poderia ser a própria outbox do publicador ou DB).
- Consumer simplificado (go-routine + segmentio/kafka-go). Em produção: múltiplos readers ou consumer group com lista de tópicos.
- Notificação é log + simulado (pronto para integrar provedor real).

Regras Go no AGENTS.md: interfaces pequenas no domain, handlers finos, context, workers em goroutines.

## Redis Data Structures (auxiliary store)

No traditional schema (key-value). Structures used (from `internal/infrastructure/`):

- Idempotency: `SET notif:processed:{eventId} "1" EX 86400` (24h TTL). Prevents duplicate processing of the same CloudEvent.
- Notification log (for UI / demo): Redis LIST `notifications:log` (LPUSH + LTRIM to last 50). Stores serialized recent sent notifications (type, id, source, data, received time).
- Accessed via `NotificationLog` (used by the notifier after successful "send").

See code in `redis_notifier.go` and `notification_log.go` for exact key patterns and serialization.

## Decisões (atualizado)

- Redis como store de idempotência (rápido, simples para lab; em prod poderia ser a própria outbox do publicador ou DB).
- Consumer simplificado (go-routine + segmentio/kafka-go). Em produção: múltiplos readers ou consumer group com lista de tópicos.
- Notificação é log + simulado (pronto para integrar provedor real). Log exposto via `/notifications` para o frontend demo.

Regras Go no AGENTS.md: interfaces pequenas no domain, handlers finos, context, workers em goroutines.
