from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import List, Optional
import uuid

class OrderStatus(str, Enum):
    CREATED = "created"
    INVENTORY_RESERVED = "inventory_reserved"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"

@dataclass
class OrderItem:
    product_id: str
    quantity: int

@dataclass
class Order:
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = ""
    items: List[OrderItem] = field(default_factory=list)
    status: OrderStatus = OrderStatus.CREATED
    created_at: datetime = field(default_factory=datetime.utcnow)
    updated_at: datetime = field(default_factory=datetime.utcnow)

    def mark_inventory_reserved(self):
        self.status = OrderStatus.INVENTORY_RESERVED
        self.updated_at = datetime.utcnow()

    def confirm(self):
        self.status = OrderStatus.CONFIRMED
        self.updated_at = datetime.utcnow()

    def cancel(self):
        self.status = OrderStatus.CANCELLED
        self.updated_at = datetime.utcnow()

    @staticmethod
    def create(user_id: str, items: List[OrderItem]) -> "Order":
        return Order(user_id=user_id, items=items)
