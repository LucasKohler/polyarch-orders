# PolyArch Orders - Especificação de Arquitetura

**Nome do Projeto:** polyarch-orders  
**Objetivo:** Laboratório de estudo de arquitetura de software distribuída.

## 1. Visão Geral

Sistema simplificado de processamento de pedidos para um marketplace digital, projetado como laboratório para estudo de:

- Microsserviços poliglotas
- Arquitetura Orientada a Eventos (EDA)
- Persistência poliglota
- Padrões de mercado (Saga, Outbox, Hexagonal Architecture, etc.)
- DevOps e Infrastructure as Code

**Princípios Arquiteturais Obrigatórios:**
- Arquitetura Hexagonal / Clean Architecture em todos os serviços
- Event-Driven Architecture com Kafka como único broker
- Transactional Outbox Pattern
- Saga Pattern (coreografada + leve orquestração)
- Versionamento de eventos
- CloudEvents como padrão de envelope

## 2. Stack Tecnológica (Fixada)

| Componente               | Tecnologia                     | Versão              |
|--------------------------|--------------------------------|---------------------|
| Message Broker           | Apache Kafka                   | 4.2 (KRaft)         |
| User Service             | .NET + ASP.NET Core            | .NET 10 LTS         |
| Catalog Service          | Node.js + NestJS               | Node 26 + NestJS 11 |
| Order Service            | Python + FastAPI               | Python 3.14         |
| Notification Service     | Go + Fiber                     | Go 1.26             |
| Frontend                 | SvelteKit                      | Svelte 5 + SvelteKit 2 |
| User DB                  | SQL Server                     | 2025-latest         |
| Catalog DB               | MongoDB                        | 8                   |
| Order DB                 | PostgreSQL                     | 18                  |
| Notification DB (aux)    | Redis                          | 7                   |

## 3. Microsserviços e Responsabilidades

### 3.1 User Service (.NET 10)
- **Banco:** SQL Server 2025
- **Responsabilidades:** Registro, autenticação (JWT), perfis e preferências.
- **Eventos Publicados:** `user.v1.registered`, `user.v1.updated`

### 3.2 Catalog Service (Node.js + NestJS 11)
- **Banco:** MongoDB 8
- **Responsabilidades:** Catálogo de produtos e gerenciamento de estoque.
- **Eventos Publicados:** `inventory.v1.reserved`, `inventory.v1.released`
- **Eventos Consumidos:** `order.v1.created`

### 3.3 Order Service (Python + FastAPI)
- **Banco:** PostgreSQL 18
- **Responsabilidades:** Ciclo de vida do pedido + **Saga Orchestrator**
- **Eventos Publicados:** `order.v1.created`, `order.v1.confirmed`, `order.v1.cancelled`
- **Eventos Consumidos:** `inventory.v1.reserved`, `inventory.v1.reservation-failed`

### 3.4 Notification Service (Go 1.26)
- **Banco Auxiliar:** Redis 7
- **Responsabilidades:** Consumo de eventos e despacho de notificações (simuladas)
- **Papel do Redis:** Idempotência, rate limiting e cache de templates
- **Eventos Consumidos:** Todos os eventos relevantes

## 4. Event-Driven Architecture

- Kafka 4.2 é o **único** message broker.
- Todos os eventos devem usar o padrão **CloudEvents**.
- Tópicos versionados: `<bounded-context>.v1.<event-name>`
- Cada serviço deve implementar **Transactional Outbox Pattern**.
- O Order Service atua como Saga Orchestrator leve.

## 5. Frontend (SvelteKit)

Interface simples com as seguintes funcionalidades:
- Criar novo pedido
- Listar pedidos e status
- Visualizar estoque
- Log de notificações
- Disparo manual de eventos (para testes)

## 6. Infraestrutura

- Ambiente local via `docker-compose.yml`
- Futuramente: Kubernetes + Terraform + GitOps

## 7. Padrões Técnicos Exigidos

- Hexagonal Architecture em todos os serviços
- Resilience patterns (Circuit Breaker, Retry, Timeout)
- OpenTelemetry instrumentation
- Idempotent Consumer (especialmente no Notification Service)
- Boa separação de responsabilidades

---

**Instrução para o Grok Build:**

Gere o projeto completo seguindo rigorosamente esta especificação. Comece pela estrutura de pastas, docker-compose.yml e esqueletos dos serviços com Hexagonal Architecture.
