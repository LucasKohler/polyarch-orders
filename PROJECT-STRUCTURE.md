# Project Structure — PolyArch Orders

Este documento descreve a organização do monorepo do laboratório de arquitetura distribuída.

## Visão Geral

```
polyarch-orders/
├── services/                   # Microsserviços (um por bounded context)
│   ├── user-service/           # .NET 10 + SQL Server
│   ├── catalog-service/        # NestJS 11 + MongoDB
│   ├── order-service/          # FastAPI + PostgreSQL (Saga Orchestrator)
│   └── notification-service/   # Go + Fiber + Redis (idempotente)
├── frontend/                   # SvelteKit 5 (visualização e interação)
├── infrastructure/
│   └── docker-compose.yml      # (cópia para referência)
├── docs/
│   ├── ARCHITECTURE.md         # Visão arquitetural (fonte de verdade)
│   ├── EVENT-CATALOG.md        # Contratos de eventos CloudEvents
│   └── adr/                    # Architecture Decision Records
├── scripts/                    # Utilitários (tail events, reset topics, etc.)
├── AGENTS.md                   # Fonte única de verdade (estilo Siena)
├── CONTRIBUTING.md
├── PROJECT-STRUCTURE.md        # Este arquivo
├── docker-compose.yml          # Ambiente local principal
├── .env.example
└── README.md
```

## Princípios de Organização

- Cada serviço é **independente** (pode ser desenvolvido, buildado e deployado separadamente).
- Toda comunicação entre serviços acontece **exclusivamente via Kafka + CloudEvents**.
- Cada serviço segue **Hexagonal Architecture** de forma consistente (ver AGENTS.md para regras por linguagem).
- `docker compose up --build` é o comando canônico para desenvolvimento e validação.

## Serviços

Cada pasta `services/<nome>/` contém:
- Código seguindo hexagonal (`domain/`, `application/`, `infrastructure/`, `presentation/`)
- `Dockerfile` multi-stage
- `README.md` interno explicando responsabilidades, eventos e como rodar
- Dependências mínimas necessárias para o padrão arquitetural

## Frontend

- SvelteKit 5 (runes)
- Chama os serviços diretamente via REST (para consultas e comandos)
- Não publica eventos diretamente (sempre delega ao Order Service)

## Observabilidade no Lab

- **Kafka UI** (porta 8080) — essencial para visualizar tópicos, mensagens e grupos de consumidores.
- Scripts em `scripts/` para tail de eventos e reset de tópicos (útil durante experimentos).

## Documentação

- Sempre atualize a documentação relevante no mesmo PR quando mudar contratos de eventos, boundaries ou arquitetura.
- Novos padrões ou decisões importantes devem gerar um ADR em `docs/adr/`.

## Como Adicionar um Novo Serviço (futuro)

1. Seguir estritamente o template hexagonal + CloudEvents + Outbox.
2. Atualizar `docker-compose.yml`, `AGENTS.md` e `EVENT-CATALOG.md`.
3. Adicionar seção no `PROJECT-STRUCTURE.md` e no `README.md` raiz.
4. Criar ADR se a decisão for relevante.

---

**Lembrete:** Antes de qualquer trabalho, leia `AGENTS.md`.
