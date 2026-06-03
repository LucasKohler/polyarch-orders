from abc import ABC, abstractmethod
from typing import Optional
from .order import Order

class IOrderRepository(ABC):
    @abstractmethod
    async def save(self, order: Order) -> None: ...

    @abstractmethod
    async def get_by_id(self, order_id: str) -> Optional[Order]: ...

class IEventPublisher(ABC):
    @abstractmethod
    async def publish(self, event_type: str, data: dict, source: str = "order-service") -> None: ...
