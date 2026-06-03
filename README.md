# PolyArch Orders

Laboratório de Arquitetura de Software com Microsserviços Poliglotas e Arquitetura Orientada a Eventos.

## Objetivo

Este projeto foi criado como um **laboratório de estudo** para explorar conceitos avançados de arquitetura de software em nível próximo ao de mercado, incluindo:

- Microsserviços poliglotas (C#, TypeScript/Node.js, Python, Go)
- Arquitetura Orientada a Eventos (EDA) com Kafka
- Persistência poliglota
- Padrões de resiliência e transações distribuídas (Saga)
- Infrastructure as Code e DevOps
- Observabilidade distribuída

## Stack Tecnológica

| Camada                    | Tecnologia                          | Versão          |
|---------------------------|-------------------------------------|-----------------|
| Message Broker            | Apache Kafka                        | 4.2             |
| User Service              | .NET + ASP.NET Core                 | .NET 10 LTS     |
| Catalog Service           | Node.js + NestJS                    | Node 26 + NestJS 11 |
| Order Service             | Python + FastAPI                    | Python 3.14     |
| Notification Service      | Go + Fiber                          | Go 1.26         |
| Frontend                  | SvelteKit                           | Svelte 5 + SvelteKit 2 |
| Bancos de Dados           | SQL Server, MongoDB, PostgreSQL, Redis | Respectivas versões estáveis |
| Containerização           | Docker + Docker Compose             | Latest          |

## Estrutura do Projeto

```
/polyarch-orders
├── services/
│   ├── user-service/           # .NET 10
│   ├── catalog-service/        # NestJS
│   ├── order-service/          # FastAPI
│   └── notification-service/   # Go
├── frontend/                   # SvelteKit
├── infrastructure/
│   └── docker-compose.yml
├── docs/
│   ├── ARCHITECTURE.md
│   └── EVENT-CATALOG.md
└── README.md
```

## Como Começar (Ambiente Local)

```bash
# 1. Clone o repositório
git clone <url>
cd polyarch-orders

# 2. (Opcional) Copie o arquivo de exemplo
cp .env.example .env

# 3. Suba todo o ambiente (recomendado)
docker compose up --build

# Ou apenas os serviços essenciais + UI:
# docker compose up --build kafka kafka-init kafka-ui user-service catalog-service order-service notification-service frontend
```

**Portas principais:**
- Frontend (SvelteKit): http://localhost:5173
- Kafka UI (observação de eventos - **muito útil para o laboratório**): http://localhost:8080
- User Service: http://localhost:5001
- Catalog Service: http://localhost:3001
- Order Service: http://localhost:8001
- Notification Service: http://localhost:8081

**Importante:** Antes de qualquer mudança, leia **[AGENTS.md](./AGENTS.md)** (fonte única de verdade).

### Fluxo de Demonstração Rápido (após subir tudo)

1. Acesse o frontend: http://localhost:5173
2. Clique em **"🚀 Disparar Fluxo Demo Completo"** (ou crie manualmente)
3. Observe o status do pedido atualizando em tempo real (polling da Saga)
4. Veja as notificações reais chegando do Notification Service
5. Abra o **Kafka UI** (http://localhost:8080) para inspecionar os eventos CloudEvents
6. Abra o **Jaeger** (http://localhost:16686) para ver o tracing distribuído da operação

Consulte o README de cada serviço (`services/*/README.md`) para detalhes de endpoints e eventos.

### Experimente Isso (cenários didáticos)

- **Falha de inventory**: Modifique o código do Catalog para sempre falhar a reserva em um produto específico → observe a compensação (order.cancelled).
- **Idempotência**: Envie o mesmo evento de order.created duas vezes (via kafka console ou reset) → Notification Service não deve duplicar.
- **Reset de tópicos**: Use `./scripts/reset-topics.sh` e recrie o fluxo.
- **Tail de eventos**: `./scripts/tail-events.sh` no terminal.
- **Observe traces**: No Jaeger, filtre por `order-service` e veja os spans da Saga.

Para cenários de falha, use o script de reset e re-execute o demo.



## Documentação

- [AGENTS.md](./AGENTS.md) — **Fonte única de verdade** para agentes e equipe (leia primeiro)
- [Arquitetura Completa](./docs/ARCHITECTURE.md)
- [Catálogo de Eventos](./docs/EVENT-CATALOG.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)

## Status

**Concluído (modo um-por-um seguindo escolha do usuário + estilo Siena para AGENTS.md e docs):**

- Estrutura monorepo + .gitignore + docker-compose (Kafka 4.2 KRaft + todos DBs + init tópicos + healths)
- AGENTS.md (Siena style exato: "Fonte única de verdade", seções numeradas, tabelas, papéis, regras por lang com bom/ruim, etc.)
- CONTRIBUTING.md (Siena style)
- **User Service** (.NET 10 hexagonal completo + EF + Outbox + Confluent.Kafka + relay)
- **Catalog Service** (NestJS 11 hexagonal + Mongoose + kafkajs consumer/publisher + Outbox)
- **Order Service** (Python 3.14 FastAPI + Saga Orchestrator leve + SQLAlchemy async + aiokafka + relay + consumers)
- **Notification Service** (Go 1.26 + Fiber + Redis idempotência + kafka consumer de todos eventos)
- **Frontend** (SvelteKit 5 básico com as 4 views: criar pedido, listar, estoque, log notificações + clients fetch)

Todos com Dockerfiles multi-stage, health endpoints, READMEs internos e alinhamento à ARCHITECTURE + EVENT-CATALOG + AGENTS.md.

`docker compose up --build` deve subir o ambiente (serviços prontos para fluxos de eventos demo).

Consulte [AGENTS.md](./AGENTS.md) (obrigatório antes de qualquer mudança).
