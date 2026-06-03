from dataclasses import dataclass
from typing import List
from ..domain.order import Order, OrderItem
from ..domain.ports import IOrderRepository, IEventPublisher

@dataclass
class CreateOrderInput:
    user_id: str
    items: List[dict]  # [{"productId": "...", "quantity": 2}, ...]

@dataclass
class CreateOrderOutput:
    order_id: str
    status: str

class CreateOrderUseCase:
    def __init__(self, repo: IOrderRepository, publisher: IEventPublisher):
        self.repo = repo
        self.publisher = publisher

    async def execute(self, inp: CreateOrderInput) -> CreateOrderOutput:
        items = [OrderItem(product_id=i["productId"], quantity=i["quantity"]) for i in inp.items]
        order = Order.create(user_id=inp.user_id, items=items)
        await self.repo.save(order)

        # Publica via Outbox (a implementação do publisher grava na outbox table)
        event_data = {
            "orderId": order.id,
            "userId": order.user_id,
            "items": [{"productId": it.product_id, "quantity": it.quantity} for it in order.items],
            "status": order.status.value,
            "createdAt": order.created_at.isoformat(),
        }
        await self.publisher.publish("order.v1.created", event_data, "order-service")

        return CreateOrderOutput(order_id=order.id, status=order.status.value)
