# Frontend (SvelteKit)

Funcionalidades mínimas conforme ARCHITECTURE:
- Criar pedido (chama order-service)
- Listar pedidos/status (local + demo)
- Visualizar estoque (chama catalog-service)
- Log de notificações (simulado + demo)

Rode via compose (porta 5173). Usa as PUBLIC_*_URL do compose para os serviços.

Edite `src/lib/api.ts` para ajustar bases quando rodando fora do Docker.
