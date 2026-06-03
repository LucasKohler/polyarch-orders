from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from ...domain.order import Order, OrderItem, OrderStatus
from ...domain.ports import IOrderRepository
from .models import OrderModel

class SqlOrderRepository(IOrderRepository):
    def __init__(self, session: AsyncSession):
        self.session = session

    async def save(self, order: Order) -> None:
        # Simple upsert by id for skeleton
        existing = await self.session.get(OrderModel, order.id)
        if existing:
            existing.user_id = order.user_id
            existing.items = [{"productId": i.product_id, "quantity": i.quantity} for i in order.items]
            existing.status = order.status.value
        else:
            model = OrderModel(
                id=order.id,
                user_id=order.user_id,
                items=[{"productId": i.product_id, "quantity": i.quantity} for i in order.items],
                status=order.status.value,
            )
            self.session.add(model)
        await self.session.commit()

    async def get_by_id(self, order_id: str) -> Optional[Order]:
        model = await self.session.get(OrderModel, order_id)
        if not model:
            return None
        items = [OrderItem(product_id=i["productId"], quantity=i["quantity"]) for i in (model.items or [])]
        ord = Order(
            id=model.id,
            user_id=model.user_id,
            items=items,
            status=OrderStatus(model.status),
            created_at=model.created_at,
            updated_at=model.updated_at,
        )
        return ord
