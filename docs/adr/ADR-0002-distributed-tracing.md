# ADR 0002: Adoção de OpenTelemetry para Tracing Distribuído

## Status

**Accepted**

## Date

2026-06-03

## Context

Como laboratório de arquitetura distribuída e orientada a eventos, é essencial que os alunos possam visualizar o fluxo de uma operação através de múltiplos serviços (ex: criação de pedido atravessando Order -> Catalog -> Order -> Notification).

Sem tracing, fica difícil entender latência, causalidade e onde falhas ocorrem em sistemas assíncronos.

## Decision

Adotar **OpenTelemetry** (OTel) como padrão de instrumentação e exportação de traces em todos os serviços.

- Exporter: OTLP gRPC para Jaeger (all-in-one para simplicidade no lab)
- Serviços instrumentados: HTTP/gRPC handlers, DB calls, mensageria onde possível
- UI: Jaeger em http://localhost:16686

Não usamos vendor-specific SDKs (ex: Datadog, NewRelic) para manter neutralidade e foco educacional.

## Consequences

**Positive:**
- Visualização clara da Saga e fluxo de eventos (spans parent/child)
- Correlação entre request síncrona e eventos assíncronos (com trace context propagation futura)
- Padrão de mercado amplamente adotado
- Fácil extensão para métricas e logs no futuro

**Negative:**
- Overhead de instrumentação em cada linguagem (packages + setup)
- Em produção real, precisaríamos de collector mais robusto + sampling strategy

## Validation Plan

- Subir ambiente com `docker compose up --build`
- Criar pedido via frontend
- Ver traces no Jaeger UI (buscar por service "order-service" etc)
- Confirmar spans para "POST /orders", DB operations, publish/consume Kafka

## Rollback Plan

Remover instrumentação e exporter se causar problemas de performance ou complexidade excessiva no lab (reverter para logs estruturados com correlation-id).

## Related

Ver também ADR-0001 (escolha de Kafka clients) e seção de observabilidade no AGENTS.md.
