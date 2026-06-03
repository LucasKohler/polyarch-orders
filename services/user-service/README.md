# User Service

**Tecnologia:** .NET 10 + ASP.NET Core  
**Banco:** SQL Server 2025  
**Papel no laboratório:** Fonte de verdade de usuários + primeiro publicador de eventos (`user.v1.registered`, `user.v1.updated`).

## Responsabilidades (conforme ARCHITECTURE.md)

- Registro e perfil básico de usuários.
- Publicação confiável de eventos de domínio via **Transactional Outbox Pattern**.
- Idempotência de registro por e-mail.

## Arquitetura (Hexagonal)

```
Domain/
  Entities/User.cs
  Ports/IUserRepository.cs, IEventPublisher.cs
  Events/CloudEventEnvelope.cs
Application/
  UseCases/RegisterUserUseCase.cs
Infrastructure/
  Persistence/          (EF Core + SqlUserRepository + OutboxEntry + UserDbContext)
  Messaging/            (KafkaEventPublisher (enqueue no Outbox) + OutboxRelay (publica de verdade))
Presentation/
  Controllers/UsersController.cs
```

**Composition root** está em `Program.cs` (toda a fiação de dependências + DbContext + HostedService do relay).

## Eventos

| Evento                | Tópico                 | Quando                          | Consumidores esperados |
|-----------------------|------------------------|---------------------------------|------------------------|
| User Registered       | `user.v1.registered`   | Após criação bem-sucedida       | Notification Service   |
| User Updated          | `user.v1.updated`      | (futuro)                        | Notification Service   |

Ver [docs/EVENT-CATALOG.md](../../docs/EVENT-CATALOG.md) para o envelope CloudEvents completo.

## Database Schema (SQL Server 2025)

Schemas initialized via `scripts/init-sqlserver.sql` (executed by one-shot `sqlserver-init` container in docker-compose after sqlserver healthy).

**Users** table
- Id (uniqueidentifier PK)
- Email (nvarchar(256), unique index)
- FullName (nvarchar(200))
- CreatedAt (datetime2)

**Outbox** table (Transactional Outbox Pattern)
- Id (uniqueidentifier PK)
- EventType (nvarchar(100))
- Source (nvarchar(100))
- Payload (nvarchar(max)) — JSON CloudEvent
- CreatedAt (datetime2)
- PublishedAt (datetime2 nullable)
- Error (nvarchar(max) nullable)

Index on (PublishedAt, CreatedAt) for the relay.

Matches the EF Core configuration in `Infrastructure/Persistence/UserDbContext.cs` + entities.

## Como rodar (local)

O serviço **só deve ser executado via Docker Compose** (ambiente canônico do laboratório).

```bash
docker compose up --build user-service sqlserver kafka kafka-init
```

Endpoints úteis:
- `POST http://localhost:5001/users` (body: `{ "email": "...", "fullName": "..." }`)
- `GET  http://localhost:5001/health`

## Variáveis de ambiente importantes

- `ConnectionStrings__DefaultConnection` (ou `ConnectionStrings:DefaultConnection`)
- `Kafka:BootstrapServers`

## Decisões importantes (ADR-like para o serviço)

- **Outbox na mesma tabela do contexto** (simplicidade didática). Em sistemas maiores, tabela dedicada + transação explícita ou interceptor.
- **Relay polling simples** (a cada 2s). Produção real usaria change feed, Debezium, ou transações exactly-once.
- Registro por e-mail como chave de idempotência (suficiente para o laboratório).

## Próximos passos / TODOs do serviço

- Adicionar endpoint de atualização de perfil + evento `user.v1.updated`.
- Migrations reais (em vez de EnsureCreated). Schemas agora também inicializados via scripts/init-sqlserver.* no compose.
- Testes de integração com WebApplicationFactory + SQLite ou Testcontainers.
- Autenticação JWT básica (conforme responsabilidades originais).

Consulte sempre [AGENTS.md](../../AGENTS.md) (especialmente as regras específicas para .NET) e os documentos de arquitetura raiz.
