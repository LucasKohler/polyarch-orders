# Catálogo de Eventos - PolyArch Orders

Este documento define os eventos do sistema, seus produtores, consumidores e regras de versionamento.

## Regras Gerais

- Todos os eventos **devem** seguir o padrão **CloudEvents** (spec 1.0).
- Tópicos devem ser versionados no formato: `<bounded-context>.v1.<event-name>`
- Cada serviço é responsável por publicar eventos de forma confiável (Transactional Outbox Pattern).
- Consumidores devem ser **idempotentes**.

## Eventos Definidos

### User Service
| Evento                    | Tópico                        | Quando é publicado              | Consumidores esperados      |
|---------------------------|-------------------------------|---------------------------------|-----------------------------|
| User Registered           | `user.v1.registered`          | Após criação bem-sucedida       | Notification Service        |
| User Updated              | `user.v1.updated`             | Após atualização de perfil      | Notification Service        |

### Catalog Service
| Evento                    | Tópico                           | Quando é publicado                     | Consumidores esperados     |
|---------------------------|----------------------------------|----------------------------------------|----------------------------|
| Inventory Reserved        | `inventory.v1.reserved`          | Estoque reservado com sucesso        | Order Service              |
| Inventory Released        | `inventory.v1.released`          | Estoque liberado (cancelamento)      | Order Service              |
| Inventory Reservation Failed | `inventory.v1.reservation-failed` | Falha ao reservar estoque (sem stock ou erro) | Order Service (Saga compensation) |
| Inventory Low Stock       | `inventory.v1.low-stock`         | Estoque abaixo do threshold          | Notification Service       |

### Order Service
| Evento                    | Tópico                        | Quando é publicado                     | Consumidores esperados          |
|---------------------------|-------------------------------|----------------------------------------|---------------------------------|
| Order Created             | `order.v1.created`            | Pedido criado com sucesso              | Catalog, Notification           |
| Order Confirmed           | `order.v1.confirmed`          | Saga completada com sucesso            | Notification Service            |
| Order Cancelled           | `order.v1.cancelled`          | Pedido cancelado (compensação)         | Catalog, Notification           |

### Notification Service
| Evento                    | Tópico                           | Quando é publicado          | Observação                     |
|---------------------------|----------------------------------|-----------------------------|--------------------------------|
| Notification Sent         | `notification.v1.sent`           | Notificação enviada         | Opcional (para auditoria)      |
| Notification Failed       | `notification.v1.failed`         | Falha no envio              | Opcional                       |

## Exemplo de Evento (CloudEvents)

```json
{
  "specversion": "1.0",
  "type": "inventory.v1.reserved",
  "source": "catalog-service",
  "id": "evt-123e4567-e89b-12d3-a456-426614174000",
  "time": "2026-06-03T12:00:00Z",
  "datacontenttype": "application/json",
  "data": {
    "orderId": "ord-abc123",
    "productId": "prod-789",
    "quantity": 2,
    "reservedAt": "2026-06-03T12:00:00Z"
  }
}
```

## Próximos Passos

- Adicionar Schema Registry (Avro ou JSON Schema) futuramente.
- Definir contratos de eventos em `/shared/events`.
