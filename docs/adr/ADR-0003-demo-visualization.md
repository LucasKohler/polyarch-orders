# ADR 0003: Abordagem para Visualização e Demonstração do Fluxo

## Status

**Accepted**

## Date

2026-06-03

## Context

Para um laboratório de arquitetura, é crítico que os usuários (estudantes) possam facilmente observar e interagir com o fluxo completo de eventos e Saga sem precisar de ferramentas externas complexas no início.

O frontend deve servir como "painel de controle" didático, mostrando o progresso da Saga, notificações e estoque.

## Decision

- Usar polling simples no frontend (1.5s) para status do pedido (em vez de WebSockets/SSE por simplicidade inicial).
- Expor endpoint leve no Notification Service para histórico de notificações (armazenado em Redis).
- Incluir Kafka UI e Jaeger como ferramentas complementares obrigatórias no compose.
- Scripts em /scripts para experimentos (tail, reset).

Evitar over-engineering no frontend (manter foco na arquitetura backend).

## Consequences

**Positive:**
- Fluxo demo "one click" no frontend mostra o sistema vivo.
- Fácil de explicar causalidade (pedido -> evento -> inventory -> notificação).
- Baixa barreira para começar a usar o lab.

**Negative:**
- Polling não é escalável/real-time (mas suficiente para lab com poucos usuários).
- Duplicação de lógica de "log" no Notification (armazenamento extra).

## Validation Plan

- Executar demo no frontend e confirmar que status muda e notificações aparecem.
- Ver traces no Jaeger e mensagens no Kafka UI durante o mesmo fluxo.

## Rollback Plan

Se polling se mostrar problemático, avaliar SSE ou um simples WebSocket no futuro, via novo ADR.
