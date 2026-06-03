# ADR 0001: Escolha de Kafka Clients por Linguagem

## Status

**Accepted** — implementado nos esqueletos iniciais (2026-06)

## Date

2026-06-03

## Context

O projeto PolyArch Orders é um laboratório poliglota. Precisamos de bibliotecas de cliente Kafka em .NET, TypeScript (NestJS), Python e Go que permitam:

- Controle fino para implementação de Outbox Pattern
- Bom suporte a CloudEvents
- Facilidade de uso em arquitetura hexagonal (adapters claros)
- Boa maturidade e manutenção

## Decision

Adotamos as seguintes bibliotecas principais:

| Linguagem | Biblioteca                  | Motivo principal |
|-----------|-----------------------------|------------------|
| .NET      | Confluent.Kafka             | Mais madura, suporte oficial, boa integração com .NET |
| NestJS    | kafkajs                     | Leve, explícita, permite adapters puros sem abstração do framework |
| Python    | aiokafka                    | Async-first, compatível com FastAPI lifespan |
| Go        | segmentio/kafka-go          | Idiomática Go, simples e performática |

Usamos clientes "crus" (raw) nos adapters de infraestrutura em vez de abstrações pesadas do framework (ex: @nestjs/microservices transport) para manter o domínio e a aplicação independentes da tecnologia de mensageria.

## Consequences

**Positive:**
- Maior controle sobre o fluxo de eventos e Outbox.
- Consistência arquitetural entre serviços (o adapter vive claramente em `infrastructure/messaging`).
- Bom para fins didáticos (estudantes veem o que realmente está acontecendo).

**Negative / Trade-offs:**
- Mais código boilerplate nos adapters comparado a usar transportes de alto nível do framework.
- Precisamos manter a lógica de serialização de CloudEvents em cada linguagem.

## Validation Plan

- Cada serviço deve conseguir publicar e consumir via os adapters implementados.
- Fluxo completo de Saga deve funcionar end-to-end via `docker compose`.
- AGENTS.md documenta as escolhas e "bom vs ruim" para cada linguagem.

## Rollback Plan

Se uma biblioteca se mostrar problemática (bugs graves, falta de manutenção), avaliar substituição e registrar novo ADR.
