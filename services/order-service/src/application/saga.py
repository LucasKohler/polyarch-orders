from typing import Dict, Any
from ..domain.order import Order, OrderItem, OrderStatus
from ..domain.ports import IOrderRepository, IEventPublisher

class SagaOrchestrator:
    """
    Leve orquestrador de Saga para o ciclo de vida do pedido.
    Reage a eventos de inventory e decide próximo passo (confirm / cancel).
    Publica order.v1.confirmed ou order.v1.cancelled.
    """
    def __init__(self, order_repo: IOrderRepository, publisher: IEventPublisher):
        self.order_repo = order_repo
        self.publisher = publisher

    async def handle_inventory_reserved(self, data: Dict[str, Any]):
        order_id = data.get("orderId")
        if not order_id:
            return
        order = await self.order_repo.get_by_id(order_id)
        if not order:
            return
        order.mark_inventory_reserved()
        order.confirm()  # move to confirmed for full saga demo visibility
        await self.order_repo.save(order)

        # Para demo: se todos itens "reservados" (simplificado), confirma
        await self.publisher.publish("order.v1.confirmed", {
            "orderId": order.id,
            "status": order.status.value,
            "confirmedAt": order.updated_at.isoformat()
        }, "order-service")

    async def handle_inventory_reservation_failed(self, data: Dict[str, Any]):
        order_id = data.get("orderId")
        if not order_id:
            return
        order = await self.order_repo.get_by_id(order_id)
        if not order:
            return
        order.cancel()
        await self.order_repo.save(order)
        await self.publisher.publish("order.v1.cancelled", {
            "orderId": order.id,
            "status": order.status.value,
            "reason": data.get("reason", "inventory reservation failed"),
            "cancelledAt": order.updated_at.isoformat()
        }, "order-service")
